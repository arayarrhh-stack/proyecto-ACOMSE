import json
import re
from .models import HistorialCambio, RolUsuario

METODO_A_ACCION = {
    "POST": "CREAR",
    "PUT": "EDITAR",
    "PATCH": "EDITAR",
    "DELETE": "ELIMINAR",
}

VERBO_ACCION = {
    "CREAR": "cre\u00f3",
    "EDITAR": "edit\u00f3",
    "ELIMINAR": "elimin\u00f3",
}

RUTAS_EXCLUIDAS = (
    "/api/usuarios/login",
    "/api/usuarios/token",
    "/api/usuarios/logout",
    "/api/usuarios/registro",
    "/api/asistente/consultar",
)


def _detectar_modulo(ruta: str) -> str:
    ruta_l = ruta.lower()
    if "/proveedores" in ruta_l:
        return "Proveedores"
    if "/usuarios/admin" in ruta_l:
        return "Usuarios y Roles"
    if "/productos" in ruta_l:
        return "Productos"
    if "/categorias" in ruta_l:
        return "Categor\u00edas"
    if "/pedidos" in ruta_l:
        return "Gestión de Pedidos"
    if "/solicitudes" in ruta_l or "/cotizaciones" in ruta_l or "/ofertas" in ruta_l:
        return "Cotizaciones"
    if "/clientes" in ruta_l:
        return "Clientes"
    if "/mensajes" in ruta_l:
        return "Mensajes / Consultas"
    if "/asistente" in ruta_l:
        return "Asistente IA"
    partes = [p for p in ruta.strip("/").split("/") if p]
    if len(partes) >= 2 and partes[0] == "api":
        return partes[1].capitalize()
    return "General"


def _parsear_json(raw: bytes) -> dict:
    if not raw:
        return {}
    try:
        data = json.loads(raw.decode("utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _extraer_id(ruta: str):
    m = re.search(r"/(\d+)(?:/[a-zA-Z0-9_-]+)?/?$", ruta)
    return int(m.group(1)) if m else None


def _buscar_nombre_en_bd(ruta: str, obj_id: int) -> str:
    if not obj_id:
        return ""
    ruta_l = ruta.lower()
    try:
        if "/productos" in ruta_l:
            from catalogo.models import Producto
            p = Producto.objects.filter(pk=obj_id).first()
            if p:
                cod = f" ({p.codigo})" if getattr(p, "codigo", "") else ""
                return f'"{{p.nombre}}"{{cod}}'.format(p=p, cod=cod)
        elif "/categorias" in ruta_l:
            from catalogo.models import Categoria
            c = Categoria.objects.filter(pk=obj_id).first()
            if c:
                return f'"{c.nombre}"'
        elif "/proveedores" in ruta_l:
            from catalogo.models import Proveedor
            pr = Proveedor.objects.filter(pk=obj_id).first()
            if pr:
                return f'"{pr.razon_social}" ({pr.rut})'
        elif "/clientes" in ruta_l or "/usuarios/admin" in ruta_l:
            from .models import Usuario
            u = Usuario.objects.filter(pk=obj_id).first()
            if u:
                nom = u.get_full_name().strip() or u.username or u.email
                return f'"{nom}"'
    except Exception:
        pass
    return ""


def _es_borrado_logico_producto(ruta: str, body: dict, resp: dict) -> bool:
    if "/productos" not in ruta.lower():
        return False
    cod = str(body.get("codigo") or resp.get("codigo") or "").strip().upper()
    if cod.startswith("DEL-"):
        return True
    if body.get("eliminado") is True:
        return True
    return False


def _construir_accion_y_detalle(accion: str, ruta: str, modulo: str, body: dict, resp: dict, nombre_previo: str = ""):
    verbo = VERBO_ACCION.get(accion, "modific\u00f3")
    obj_id = _extraer_id(ruta) or resp.get("id")
    nombre = body.get("nombre") or resp.get("nombre") or ""
    codigo = body.get("codigo") or resp.get("codigo") or ""

    etiqueta = ""
    if nombre:
        etiqueta = f'"{nombre}"' + (f" ({codigo})" if codigo else "")
    elif nombre_previo:
        etiqueta = nombre_previo
    elif obj_id:
        etiqueta = _buscar_nombre_en_bd(ruta, obj_id) or f"#{obj_id}"

    ruta_l = ruta.lower()

    # 0. Eliminaci\u00f3n de usuario con motivo
    if "/usuarios/admin" in ruta_l and "/eliminar" in ruta_l:
        motivo = str(body.get("motivo") or resp.get("motivo") or "").strip()
        detalle_elim = f"Elimin\u00f3 al usuario {etiqueta}".strip()
        if motivo:
            detalle_elim += f" | Motivo: {motivo}"
        return "ELIMINAR", detalle_elim

    # 0b. Suspensi\u00f3n o reactivaci\u00f3n de cuenta
    if "/usuarios/admin" in ruta_l and "/estado" in ruta_l:
        activo = resp.get("activo") if "activo" in resp else body.get("activo")
        if activo:
            return "EDITAR", f"Reactiv\u00f3 la cuenta del usuario {etiqueta}".strip()
        return "EDITAR", f"Suspendi\u00f3 la cuenta del usuario {etiqueta}".strip()

    # 1. Cambio de rol de usuario (Hacer Admin / Quitar Admin)
    if "/usuarios/admin" in ruta_l and "/rol" in ruta_l:
        rol_etiqueta = resp.get("rol_etiqueta") or (
            "Administrador(a)" if body.get("rol") == "administradora" else "Cliente"
        )
        return "EDITAR", f"Cambi\u00f3 el rol de usuario {etiqueta} a {rol_etiqueta}".strip()

    # 2. Creaci\u00f3n directa de administrador
    if "/usuarios/admin" in ruta_l and accion == "CREAR":
        return "CREAR", f"Cre\u00f3 la cuenta de Administrador(a) {etiqueta}".strip()

    # 3. Proveedores
    if "/proveedores" in ruta_l:
        razon = body.get("razon_social") or resp.get("razon_social") or ""
        rut = body.get("rut") or resp.get("rut") or ""
        etiq_prov = f'"{razon}" ({rut})' if razon else etiqueta
        if accion == "CREAR":
            return "CREAR", f"Registr\u00f3 el proveedor {etiq_prov}".strip()
        return accion, f"Se {verbo} el proveedor {etiq_prov}".strip()

    # 4. Productos
    if "/productos" in ruta_l:
        if accion == "ELIMINAR":
            return "ELIMINAR", f"Elimin\u00f3 el producto {etiqueta}".strip()
        if accion == "EDITAR" and set(body.keys()) == {"activo"}:
            if body.get("activo"):
                return "EDITAR", f"Activ\u00f3 el producto {etiqueta}".strip()
            return "EDITAR", f"Desactiv\u00f3 el producto {etiqueta}".strip()
        return accion, f"Se {verbo} el producto {etiqueta}".strip()

    # 5. Categor\u00edas
    if "/categorias" in ruta_l:
        return accion, f"Se {verbo} la categor\u00eda {etiqueta}".strip()

    # 6. Solicitudes, Cotizaciones de proveedor y Ofertas al cliente
    if "/solicitudes" in ruta_l or "/cotizaciones" in ruta_l or "/ofertas" in ruta_l:
        folio = resp.get("folio") or resp.get("codigo") or (f"#{obj_id}" if obj_id else "")
        estado_val = body.get("estado") or resp.get("estado") or ""
        estados_legibles = {
            "recibida": "Recibida",
            "en_cotizacion": "En cotización con proveedor",
            "cotizacion_proveedor": "En cotización con proveedor",
            "cotizacion_enviada": "Cotización enviada",
            "enviada": "Cotización enviada",
            "aceptada": "Aceptada",
            "rechazada": "Rechazada",
            "vencida": "Vencida",
        }
        estado_txt = estados_legibles.get(str(estado_val).lower(), str(estado_val).replace("_", " ").capitalize())

        if "/ofertas" in ruta_l:
            if accion == "CREAR":
                return "CREAR", f"Emitió la oferta al cliente {folio}".strip()
            if "estado" in body or estado_val:
                return "EDITAR", f"Actualizó la oferta {folio} a {estado_txt}".strip()
            return accion, f"Se {verbo} la oferta {folio}".strip()

        if "proveedor" in ruta_l or "/cotizaciones" in ruta_l:
            if accion == "CREAR":
                return "CREAR", f"Registró cotización de proveedor {folio}".strip()
            if "estado" in body:
                return "EDITAR", f"Cambió el estado de la cotización {folio} a {estado_txt}".strip()
            return accion, f"Se {verbo} la cotización {folio}".strip()

        if "estado" in body:
            return "EDITAR", f"Cambió el estado de la solicitud {folio} a {estado_txt}".strip()
        if accion == "CREAR":
            return "CREAR", f"Registró la solicitud de cotización {folio}".strip()
        return accion, f"Se {verbo} la solicitud {folio}".strip()

    # 7. Gestión de Pedidos (OC proveedor, comprado, despachado, entregado)
    if "/pedidos" in ruta_l:
        folio = resp.get("folio") or resp.get("codigo") or (f"#{obj_id}" if obj_id else "")
        estado_val = body.get("estado") or resp.get("estado") or ""
        estados_ped = {
            "aceptado": "Aceptado",
            "comprado": "Comprado al proveedor",
            "comprado_proveedor": "Comprado al proveedor",
            "despachado": "Despachado",
            "entregado": "Entregado",
            "cancelado": "Cancelado",
        }
        estado_txt = estados_ped.get(str(estado_val).lower(), str(estado_val).replace("_", " ").capitalize())

        if any(k in ruta_l for k in ("emitir-oc", "emitir_oc", "orden-compra", "comprar", "proveedor")):
            return "EDITAR", f"Emitió OC al proveedor para el pedido {folio}".strip()
        if "despach" in ruta_l:
            return "EDITAR", f"Marcó el pedido {folio} como Despachado".strip()
        if "entreg" in ruta_l:
            return "EDITAR", f"Marcó el pedido {folio} como Entregado".strip()
        if "estado" in body or (accion == "EDITAR" and estado_val):
            return "EDITAR", f"Cambió el estado del pedido {folio} a {estado_txt}".strip()
        return accion, f"Se {verbo} el pedido {folio}".strip()

    # 8. Mensajes
    if "/mensajes" in ruta_l:
        if accion == "EDITAR" and "leido" in body:
            est = "le\u00eddo" if body.get("leido") else "no le\u00eddo"
            return "EDITAR", f"Marc\u00f3 como {est} el mensaje #{obj_id or ''}".strip()
        return accion, f"Se {verbo} el mensaje #{obj_id or ''}".strip()

    # 9. Clientes
    if "/clientes" in ruta_l:
        return accion, f"Se {verbo} el cliente {etiqueta}".strip()

    return accion, f"Se {verbo} un registro en {modulo}" + (f" ({etiqueta})" if etiqueta else "")


class AuditoriaAdminMiddleware:
    """Registra en BD cada operaci\u00f3n de escritura exitosa ejecutada por un administrador."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        body_copia = b""
        nombre_previo = ""
        if request.method in METODO_A_ACCION and request.path.startswith("/api/"):
            try:
                body_copia = request.body
            except Exception:
                body_copia = b""
            if request.method == "DELETE" or "/productos" in request.path.lower() or "/usuarios/admin" in request.path.lower():
                nombre_previo = _buscar_nombre_en_bd(request.path, _extraer_id(request.path))

        response = self.get_response(request)

        try:
            if (
                request.method in METODO_A_ACCION
                and request.path.startswith("/api/")
                and not any(request.path.startswith(r) for r in RUTAS_EXCLUIDAS)
                and not any(s in request.path.lower() for s in ("/imagen", "/foto", "/ficha", "/archivo"))
                and 200 <= response.status_code < 300
            ):
                user = getattr(request, "user", None)
                es_admin = bool(
                    user
                    and user.is_authenticated
                    and (
                        getattr(user, "rol", "") == RolUsuario.ADMINISTRADORA
                        or user.is_staff
                        or user.is_superuser
                    )
                )
                if es_admin:
                    accion = METODO_A_ACCION[request.method]
                    modulo = _detectar_modulo(request.path)
                    body_dict = _parsear_json(body_copia)
                    resp_dict = _parsear_json(getattr(response, "content", b""))

                    if _es_borrado_logico_producto(request.path, body_dict, resp_dict):
                        accion = "ELIMINAR"
                        if nombre_previo:
                            body_dict.pop("codigo", None)
                            resp_dict.pop("codigo", None)

                    accion_final, detalle = _construir_accion_y_detalle(
                        accion, request.path, modulo, body_dict, resp_dict, nombre_previo
                    )
                    nombre = user.get_full_name().strip() or user.username or user.email

                    HistorialCambio.objects.create(
                        usuario=user,
                        usuario_nombre=nombre,
                        accion=accion_final[:30],
                        metodo=request.method,
                        modulo=modulo,
                        ruta=request.path[:255],
                        detalle=detalle,
                        codigo_estado=response.status_code,
                    )
        except Exception:
            pass

        return response
