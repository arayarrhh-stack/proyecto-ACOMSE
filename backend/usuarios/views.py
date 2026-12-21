"""Vistas API para registro corporativo y gestión de cuentas (M1)."""
import re

from django.db.models import Count, Q, Value
from django.db.models.functions import Replace
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.core.exceptions import ValidationError
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie, csrf_exempt
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.throttling import SimpleRateThrottle
from .verificacion import enviar_correo_verificacion, usuario_desde_token
from .models import Usuario, RolUsuario
from django.shortcuts import get_object_or_404

from .serializers import ActualizarPerfilSerializer, LoginSerializer, PerfilUsuarioSerializer, RegistroClienteSerializer
from .services import anonimizar_cuenta_usuario, registrar_empresa_y_usuario


User = get_user_model()


class RegistroClienteView(APIView):
    """Punto de acceso público para el registro corporativo de empresas (HU-01, RF-01)."""

    permission_classes = [AllowAny]

    def post(self, request):
        """Procesa los datos de la empresa y del contacto principal."""
        serializer = RegistroClienteSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        try:
            usuario = registrar_empresa_y_usuario(serializer.validated_data)
        except (ValidationError, ValueError) as exc:
            mensaje = " ".join(getattr(exc, "messages", [str(exc)]))
            return Response({"detalle": mensaje}, status=status.HTTP_400_BAD_REQUEST)

        enviar_correo_verificacion(usuario)

        return Response(
            {
                "mensaje": "Registro exitoso. Te enviamos un correo para activar tu cuenta.",
                "correo": usuario.email,
            },
            status=status.HTTP_201_CREATED,
        )


class PerfilUsuarioView(APIView):
    """Permite consultar, actualizar y eliminar el perfil del usuario actual (HU-05, HU-06)."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Retorna los datos del perfil del usuario autenticado."""
        serializer = PerfilUsuarioSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request):
        """Actualiza los datos de contacto y facturación del cliente (RF 004)."""
        serializer = ActualizarPerfilSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        datos = serializer.validated_data
        usuario = request.user
        empresa = usuario.empresa

        campos_solo_empresa = {"razon_social", "direccion"}
        if campos_solo_empresa & datos.keys() and empresa is None:
            return Response(
                {"detalle": "Tu cuenta no tiene datos de facturación asociados."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if "nombre" in datos:
            usuario.first_name = datos["nombre"]
        if "cargo" in datos:
            usuario.cargo = datos["cargo"]
        if "telefono" in datos:
            usuario.telefono = datos["telefono"]
        usuario.save(update_fields=["first_name", "cargo", "telefono"])

        if empresa is not None:
            for campo in ("razon_social", "direccion", "telefono"):
                if campo in datos:
                    setattr(empresa, campo, datos[campo])
            empresa.save()

        return Response(PerfilUsuarioSerializer(usuario).data, status=status.HTTP_200_OK)

    def delete(self, request):
        """Ejecuta la supresión y anonimización de datos por la Ley N° 21.719 (HU-06)."""
        anonimizar_cuenta_usuario(request.user)
        return Response(
            {"mensaje": "Cuenta anonimizada y datos personales eliminados correctamente."},
            status=status.HTTP_200_OK,
        )


@method_decorator(ensure_csrf_cookie, name="dispatch")
class CsrfView(APIView):
    """Entrega la cookie CSRF que el frontend necesita antes de iniciar sesión."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({"mensaje": "ok"})


@method_decorator(csrf_protect, name="dispatch")
class LoginView(APIView):
    """Inicia sesión con correo y contraseña y devuelve el perfil con su rol."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        correo = serializer.validated_data["correo"].strip().lower()
        existente = User.objects.filter(email__iexact=correo).first()
        username = existente.username if existente else correo

        usuario = authenticate(
            request, username=username, password=serializer.validated_data["password"]
        )
        if usuario is None:
            return Response(
                {"detalle": "Correo o contraseña incorrectos."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        login(request, usuario)
        return Response(PerfilUsuarioSerializer(usuario).data, status=status.HTTP_200_OK)


class LogoutView(APIView):
    """Cierra la sesión actual."""

    permission_classes = [AllowAny]

    def post(self, request):
        logout(request)
        return Response({"mensaje": "Sesión cerrada."}, status=status.HTTP_200_OK)


class VerificarCorreoView(APIView):
    """Activa la cuenta con el enlace enviado por correo (HU-02, RF-02)."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        try:
            usuario = usuario_desde_token(request.data.get("token", ""))
        except ValueError as exc:
            return Response({"detalle": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        if usuario.correo_verificado:
            return Response(
                {"detalle": "Este enlace ya fue utilizado. Tu cuenta ya está activada."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        usuario.correo_verificado = True
        usuario.save(update_fields=["correo_verificado"])
        return Response(
            {"mensaje": "Tu cuenta fue activada. Ya puedes iniciar sesión."},
            status=status.HTTP_200_OK,
        )


class LimiteReenvioThrottle(SimpleRateThrottle):
    """Evita el abuso del reenvío del correo de activación (por IP)."""

    scope = "reenvio"
    rate = "5/hour"

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


class ReenviarVerificacionView(APIView):
    """Reenvía el enlace de activación a una cuenta sin activar (HU-02)."""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [LimiteReenvioThrottle]

    def post(self, request):
        correo = str(request.data.get("correo", "")).strip().lower()
        usuario = None
        if correo:
            usuario = User.objects.filter(
                email__iexact=correo, is_active=True, correo_verificado=False
            ).first()
        if usuario:
            enviar_correo_verificacion(usuario)
        return Response(
            {"mensaje": "Si el correo corresponde a una cuenta sin activar, te enviamos un nuevo enlace."},
            status=status.HTTP_200_OK,
        )


class ClientesAdminListView(APIView):
    """RF 035: la administradora lista los clientes y busca por empresa o RUT."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        usuario = request.user
        if not (usuario.is_staff or getattr(usuario, "rol", "") == RolUsuario.ADMINISTRADORA):
            return Response(
                {"detalle": "Solo administración puede ver el listado de clientes."},
                status=status.HTTP_403_FORBIDDEN,
            )

        clientes = (
            User.objects.filter(
                rol__in=[RolUsuario.CLIENTE, RolUsuario.CLIENTE_EMPRESA],
                eliminado_anonimizado=False,
            )
            .select_related("empresa")
            .annotate(total_solicitudes=Count("solicitudes"))
            .order_by("empresa__razon_social", "first_name")
        )

        termino = request.query_params.get("q", "").strip()
        if termino:
            # El RUT se compara sin puntos, guion ni espacios: 76.123.456-7 = 761234567.
            rut_buscado = re.sub(r"[.\-\s]", "", termino)
            clientes = clientes.annotate(
                rut_limpio=Replace(
                    Replace("empresa__rut", Value("."), Value("")), Value("-"), Value("")
                )
            ).filter(
                Q(empresa__razon_social__icontains=termino)
                | Q(first_name__icontains=termino)
                | Q(email__icontains=termino)
                | (Q(rut_limpio__icontains=rut_buscado) if rut_buscado else Q())
            )

        datos = [
            {
                "id": c.id,
                "razon_social": c.empresa.razon_social if c.empresa else "",
                "rut": c.empresa.rut if c.empresa else "",
                "telefono": c.empresa.telefono if c.empresa else "",
                "contacto": c.first_name or c.username,
                "cargo": c.cargo,
                "correo": c.email,
                "correo_verificado": c.correo_verificado,
                "fecha_registro": c.date_joined.date().isoformat(),
                "total_solicitudes": c.total_solicitudes,
            }
            for c in clientes
        ]
        return Response(datos, status=status.HTTP_200_OK)


class ClienteAdminDetalleView(APIView):
    """RF 036: ficha de un cliente con el historial completo de sus solicitudes."""

    permission_classes = [IsAuthenticated]

    def get(self, request, cliente_id):
        usuario = request.user
        if not (usuario.is_staff or getattr(usuario, "rol", "") == RolUsuario.ADMINISTRADORA):
            return Response(
                {"detalle": "Solo administración puede ver la ficha de un cliente."},
                status=status.HTTP_403_FORBIDDEN,
            )

        cliente = get_object_or_404(
            User.objects.select_related("empresa"),
            id=cliente_id,
            rol__in=[RolUsuario.CLIENTE, RolUsuario.CLIENTE_EMPRESA],
            eliminado_anonimizado=False,
        )

        solicitudes = cliente.solicitudes.prefetch_related(
            "lineas__producto", "cotizaciones_cliente"
        ).order_by("-creado_en")

        historial = []
        for s in solicitudes:
            lineas = [
                {
                    "codigo": l.producto.codigo,
                    "producto": l.producto.nombre,
                    "talla": l.talla,
                    "color": l.color,
                    "cantidad": l.cantidad,
                }
                for l in s.lineas.all()
            ]
            ofertas = list(s.cotizaciones_cliente.all())
            oferta = max(ofertas, key=lambda o: o.id) if ofertas else None
            historial.append(
                {
                    "id": s.id,
                    "folio": s.folio,
                    "fecha": s.creado_en.date().isoformat(),
                    "estado": s.estado,
                    "estado_texto": s.get_estado_display(),
                    "canal": s.get_canal_origen_display(),
                    "observaciones": s.observaciones,
                    "unidades": sum(l["cantidad"] for l in lineas),
                    "lineas": lineas,
                    "oferta": (
                        {"folio": oferta.folio, "total": str(oferta.total)} if oferta else None
                    ),
                }
            )

        from django.utils import timezone
        from utils.models import Notificacion

        notifs = Notificacion.objects.filter(destinatario=cliente).order_by("-creado_en", "-id")
        mensajes = [
            {
                "id": n.id,
                "tipo": n.tipo,
                "mensaje": n.mensaje,
                "leida": n.leida,
                "creado_en": timezone.localtime(n.creado_en).strftime("%d-%m-%Y %H:%M") if n.creado_en else "",
            }
            for n in notifs
        ]

        empresa = cliente.empresa
        return Response(
            {
                "id": cliente.id,
                "razon_social": empresa.razon_social if empresa else "",
                "rut": empresa.rut if empresa else "",
                "direccion": empresa.direccion if empresa else "",
                "telefono": empresa.telefono if empresa else "",
                "contacto": cliente.first_name or cliente.username,
                "cargo": cliente.cargo,
                "correo": cliente.email,
                "correo_verificado": cliente.correo_verificado,
                "fecha_registro": cliente.date_joined.date().isoformat(),
                "solicitudes": historial,
                "mensajes": mensajes,
            },
            status=status.HTTP_200_OK,
        )

class HistorialCambioListView(APIView):
    """Lista el historial de cambios realizados por administradores."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        es_admin = (
            getattr(user, "rol", "") == RolUsuario.ADMINISTRADORA
            or user.is_staff
            or user.is_superuser
        )
        if not es_admin:
            return Response(
                {"detail": "No tienes permisos para ver el historial de cambios."},
                status=status.HTTP_403_FORBIDDEN,
            )

        from .models import HistorialCambio

        qs = HistorialCambio.objects.all()
        accion = request.query_params.get("accion", "").strip().upper()
        modulo = request.query_params.get("modulo", "").strip()
        q = request.query_params.get("q", "").strip()

        if accion:
            qs = qs.filter(accion=accion)
        if modulo:
            qs = qs.filter(modulo__iexact=modulo)
        if q:
            from django.db.models import Q
            qs = qs.filter(
                Q(usuario_nombre__icontains=q)
                | Q(ruta__icontains=q)
                | Q(detalle__icontains=q)
                | Q(modulo__icontains=q)
            )

        registros = [
            {
                "id": r.id,
                "usuario_nombre": r.usuario_nombre or "Administrador",
                "accion": r.accion,
                "metodo": r.metodo,
                "modulo": r.modulo,
                "ruta": r.ruta,
                "detalle": r.detalle,
                "codigo_estado": r.codigo_estado,
                "fecha": r.fecha.isoformat(),
            }
            for r in qs[:200]
        ]
        return Response(registros, status=status.HTTP_200_OK)


class UsuariosAdminListCreateView(APIView):
    """Lista todos los usuarios con sus roles y permite crear nuevos administradores."""

    permission_classes = [IsAuthenticated]

    def _es_admin(self, user):
        return bool(
            user
            and user.is_authenticated
            and (
                getattr(user, "rol", "") == RolUsuario.ADMINISTRADORA
                or user.is_staff
                or user.is_superuser
            )
        )

    def _etiqueta_rol(self, u):
        if u.rol == RolUsuario.ADMINISTRADORA:
            return "Administrador(a)"
        if u.rol == RolUsuario.CLIENTE_EMPRESA:
            return "Cliente empresa"
        if u.rol == RolUsuario.CLIENTE:
            return "Cliente"
        return u.get_rol_display()

    def _serializar(self, u):
        nombre = f"{u.first_name} {u.last_name}".strip() or u.username
        return {
            "id": u.id,
            "username": u.username,
            "nombre": nombre,
            "email": u.email,
            "rol": u.rol,
            "rol_etiqueta": self._etiqueta_rol(u),
            "empresa_nombre": u.empresa.razon_social if u.empresa_id else "",
            "empresa_rut": u.empresa.rut if u.empresa_id else "",
            "activo": u.is_active,
            "fecha_registro": u.date_joined.isoformat() if u.date_joined else None,
        }

    def get(self, request):
        if not self._es_admin(request.user):
            return Response(status=status.HTTP_403_FORBIDDEN)
        from django.db.models import Q
        usuarios = (
            Usuario.objects.select_related("empresa")
            .filter(eliminado_anonimizado=False)
            .exclude(
                Q(rol__in=[RolUsuario.CLIENTE, RolUsuario.CLIENTE_EMPRESA], correo_verificado=False)
            )
            .order_by("-date_joined")
        )
        return Response([self._serializar(u) for u in usuarios], status=status.HTTP_200_OK)

    def post(self, request):
        if not self._es_admin(request.user):
            return Response(status=status.HTTP_403_FORBIDDEN)

        first_name = str(request.data.get("first_name", "")).strip()
        last_name = str(request.data.get("last_name", "")).strip()
        email = str(request.data.get("email", "")).strip().lower()
        password = str(request.data.get("password", ""))

        if not first_name:
            return Response({"detail": "Indica el nombre del administrador."}, status=status.HTTP_400_BAD_REQUEST)
        if not email or "@" not in email:
            return Response({"detail": "Indica un correo electr?nico v?lido."}, status=status.HTTP_400_BAD_REQUEST)
        if len(password) < 8:
            return Response({"detail": "La contrase?a debe tener al menos 8 caracteres."}, status=status.HTTP_400_BAD_REQUEST)

        if Usuario.objects.filter(email__iexact=email).exists() or Usuario.objects.filter(username__iexact=email).exists():
            return Response({"detail": "Ya existe un usuario registrado con ese correo."}, status=status.HTTP_400_BAD_REQUEST)

        nuevo = Usuario(
            username=email,
            email=email,
            first_name=first_name,
            last_name=last_name,
            rol=RolUsuario.ADMINISTRADORA,
            is_staff=True,
            is_active=True,
            correo_verificado=True,
        )
        nuevo.set_password(password)
        nuevo.save()

        return Response(self._serializar(nuevo), status=status.HTTP_201_CREATED)


class UsuarioAdminRolView(APIView):
    """Permite promover a un usuario registrado a Administrador(a) o devolverlo a Cliente."""

    permission_classes = [IsAuthenticated]

    def patch(self, request, usuario_id):
        user = request.user
        es_admin = bool(
            user
            and user.is_authenticated
            and (
                getattr(user, "rol", "") == RolUsuario.ADMINISTRADORA
                or user.is_staff
                or user.is_superuser
            )
        )
        if not es_admin:
            return Response(status=status.HTTP_403_FORBIDDEN)

        objetivo = Usuario.objects.select_related("empresa").filter(pk=usuario_id, eliminado_anonimizado=False).first()
        if not objetivo:
            return Response({"detail": "Usuario no encontrado."}, status=status.HTTP_404_NOT_FOUND)

        nuevo_rol = str(request.data.get("rol", "")).strip().lower()
        if nuevo_rol not in (RolUsuario.ADMINISTRADORA, RolUsuario.CLIENTE, RolUsuario.CLIENTE_EMPRESA):
            return Response({"detail": "Rol no válido."}, status=status.HTTP_400_BAD_REQUEST)

        if objetivo.id == user.id and nuevo_rol != RolUsuario.ADMINISTRADORA:
            return Response(
                {"detail": "No puedes quitarte el rol de administrador a tu propia cuenta."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if nuevo_rol == RolUsuario.CLIENTE and objetivo.empresa_id:
            nuevo_rol = RolUsuario.CLIENTE_EMPRESA
        objetivo.rol = nuevo_rol
        es_admin_nuevo = (nuevo_rol == RolUsuario.ADMINISTRADORA)
        objetivo.is_staff = es_admin_nuevo
        if not es_admin_nuevo:
            objetivo.is_superuser = False
        objetivo.save(update_fields=["rol", "is_staff", "is_superuser"])

        return Response(UsuariosAdminListCreateView()._serializar(objetivo), status=status.HTTP_200_OK)


class UsuarioAdminEliminarView(APIView):
    """Elimina (anonimiza) a un usuario desde el panel admin registrando el motivo."""

    permission_classes = [IsAuthenticated]

    def post(self, request, usuario_id):
        user = request.user
        es_admin = bool(
            user
            and user.is_authenticated
            and (
                getattr(user, "rol", "") == RolUsuario.ADMINISTRADORA
                or user.is_staff
                or user.is_superuser
            )
        )
        if not es_admin:
            return Response(status=status.HTTP_403_FORBIDDEN)

        objetivo = Usuario.objects.filter(pk=usuario_id, eliminado_anonimizado=False).first()
        if not objetivo:
            return Response({"detail": "Usuario no encontrado."}, status=status.HTTP_404_NOT_FOUND)

        if objetivo.id == user.id:
            return Response(
                {"detail": "No puedes eliminar tu propia cuenta."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if objetivo.is_superuser:
            return Response(
                {"detail": "No se puede eliminar a un superusuario del sistema."},
                status=status.HTTP_403_FORBIDDEN,
            )

        objetivo_es_admin = bool(
            getattr(objetivo, "rol", "") == RolUsuario.ADMINISTRADORA or objetivo.is_staff
        )
        if objetivo_es_admin and not user.is_superuser:
            return Response(
                {"detail": "Solo un superusuario puede eliminar a otro administrador."},
                status=status.HTTP_403_FORBIDDEN,
            )

        motivo = str(request.data.get("motivo", "")).strip()
        if len(motivo) < 10:
            return Response(
                {"detail": "Debes indicar un motivo detallado de la eliminación (mín. 10 caracteres)."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        anonimizar_cuenta_usuario(objetivo)
        return Response(
            {"mensaje": "Usuario eliminado correctamente.", "motivo": motivo},
            status=status.HTTP_200_OK,
        )


class UsuarioAdminEstadoView(APIView):
    """Suspende o reactiva una cuenta de usuario (is_active) de forma reversible."""

    permission_classes = [IsAuthenticated]

    def patch(self, request, usuario_id):
        user = request.user
        es_admin = bool(
            user
            and user.is_authenticated
            and (
                getattr(user, "rol", "") == RolUsuario.ADMINISTRADORA
                or user.is_staff
                or user.is_superuser
            )
        )
        if not es_admin:
            return Response(status=status.HTTP_403_FORBIDDEN)

        objetivo = Usuario.objects.filter(pk=usuario_id, eliminado_anonimizado=False).first()
        if not objetivo:
            return Response({"detail": "Usuario no encontrado."}, status=status.HTTP_404_NOT_FOUND)

        if objetivo.id == user.id:
            return Response(
                {"detail": "No puedes suspender tu propia cuenta."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if objetivo.is_superuser:
            return Response(
                {"detail": "No se puede suspender a un superusuario del sistema."},
                status=status.HTTP_403_FORBIDDEN,
            )

        objetivo_es_admin = bool(
            getattr(objetivo, "rol", "") == RolUsuario.ADMINISTRADORA or objetivo.is_staff
        )
        if objetivo_es_admin and not user.is_superuser:
            return Response(
                {"detail": "Solo un superusuario puede suspender a otro administrador."},
                status=status.HTTP_403_FORBIDDEN,
            )

        nuevo_estado = bool(request.data.get("activo"))
        objetivo.is_active = nuevo_estado
        objetivo.save(update_fields=["is_active"])

        return Response(
            {"id": objetivo.id, "activo": objetivo.is_active},
            status=status.HTTP_200_OK,
        )


class ClienteAdminMensajeView(APIView):
    """Permite a administracion enviar un mensaje directo al perfil (notificacion) y correo del cliente."""

    permission_classes = [IsAuthenticated]

    def post(self, request, cliente_id):
        usuario = request.user
        if not (usuario.is_staff or getattr(usuario, "rol", "") == RolUsuario.ADMINISTRADORA):
            return Response(
                {"detalle": "Solo administracion puede enviar mensajes a clientes."},
                status=status.HTTP_403_FORBIDDEN,
            )

        cliente = get_object_or_404(
            User.objects.select_related("empresa"),
            id=cliente_id,
            rol__in=[RolUsuario.CLIENTE, RolUsuario.CLIENTE_EMPRESA],
            eliminado_anonimizado=False,
        )

        asunto = str(request.data.get("asunto", "")).strip()
        mensaje = str(request.data.get("mensaje", "")).strip()

        if not asunto or not mensaje:
            return Response(
                {"detalle": "Debe indicar asunto y mensaje."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        nombre_admin = (
            f"{getattr(usuario, 'first_name', '')} {getattr(usuario, 'last_name', '')}".strip()
            or getattr(usuario, "username", "")
            or getattr(usuario, "email", "")
            or "Administracion"
        )
        cuerpo_con_remitente = f"Enviado por: {nombre_admin} (Administracion ACOMSE)\n\n{mensaje}"

        correo_cliente = (getattr(cliente, "email", "") or "").strip()
        resultado_correo = {"enviado": False, "modo": "sin_correo"}

        if correo_cliente:
            from utils.email_service import enviar_correo_transaccional

            resultado_correo = enviar_correo_transaccional(
                destinatario_email=correo_cliente,
                asunto=f"{asunto} - ACOMSE",
                contenido_texto=cuerpo_con_remitente,
                usuario_destinatario=cliente,
                tipo_notificacion="mensaje_admin",
            )
        else:
            from utils.models import Notificacion

            Notificacion.objects.create(
                destinatario=cliente,
                tipo="mensaje_admin",
                mensaje=f"{asunto}: {cuerpo_con_remitente}",
            )

        return Response(
            {
                "detalle": "Mensaje enviado al perfil y correo del cliente.",
                "correo_enviado": bool(resultado_correo.get("enviado")),
                "modo_correo": resultado_correo.get("modo", ""),
            },
            status=status.HTTP_200_OK,
        )
