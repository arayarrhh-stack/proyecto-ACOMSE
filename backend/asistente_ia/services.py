"""Orquestador del asistente controlado, bitácora anonimizada y derivaciones (M6)."""
import hashlib
import re
import time

from catalogo.models import Producto
from .models import Conversacion, Regla, SolicitudAsesoria
from .motor_deterministico import AVISO_PRELIMINAR, evaluar_antecedentes
from .orientador_normativo import generar_orientacion


def anonimizar_sesion(identificador_raw):
    """Genera un hash irreversible para registrar la sesión sin datos personales."""
    base = str(identificador_raw or "anonimo").encode("utf-8")
    return hashlib.sha256(base).hexdigest()[:32]


ORDEN_CLASES = ["00", "0", "1", "2", "3", "4"]


def _producto_cubre_clase(clase_producto, clase_objetivo):
    """Interpreta clases exactas ('2'), listas ('00, 0') y rangos ('00 a 4')."""
    if not clase_producto:
        return False
    texto = str(clase_producto).strip().lower().replace("clase", "").strip()
    if texto == clase_objetivo:
        return True
    if " a " in texto:
        partes = [x.strip() for x in texto.split(" a ", 1)]
        if partes[0] in ORDEN_CLASES and partes[1] in ORDEN_CLASES and clase_objetivo in ORDEN_CLASES:
            i0, i1 = ORDEN_CLASES.index(partes[0]), ORDEN_CLASES.index(partes[1])
            idx = ORDEN_CLASES.index(clase_objetivo)
            return min(i0, i1) <= idx <= max(i0, i1)
    elementos = [x.strip() for x in re.split(r"[,;/]+", texto) if x.strip()]
    return clase_objetivo in elementos


def buscar_productos_validados(clase_recomendada):
    """Selecciona productos activos del catálogo compatibles con la clase recomendada."""
    clase_limpia = clase_recomendada.replace("Clase", "").strip()
    es_baja_tension = clase_limpia in ("00", "0")

    productos = (
        Producto.objects.select_related("categoria")
        .prefetch_related("variantes")
        .filter(activo=True)
    )
    compatibles = []
    for prod in productos:
        cat_nombre = (prod.categoria.nombre if prod.categoria else "").lower()
        if "herramienta" in cat_nombre and not es_baja_tension:
            continue
        if _producto_cubre_clase(prod.clase_dielectrica, clase_limpia):
            vars_activas = [v for v in prod.variantes.all() if v.activo]
            colores = sorted({v.color.strip() for v in vars_activas if v.color and v.color.strip()})
            tallas = sorted({v.talla.strip() for v in vars_activas if v.talla and v.talla.strip()})
            compatibles.append({
                "id": prod.id,
                "codigo": prod.codigo,
                "nombre": prod.nombre,
                "descripcion": prod.descripcion,
                "colores": colores,
                "tallas": tallas,
                "categoria": prod.categoria.nombre if prod.categoria else "",
            })
            if len(compatibles) >= 5:
                break

    return compatibles


def buscar_productos_por_consulta(consulta_usuario):
    """Busca productos activos mencionados por nombre o código en una pregunta de seguimiento."""
    if not consulta_usuario:
        return []
    palabras = [w for w in re.findall(r"[a-zA-Z0-9áéíóúñ]+", consulta_usuario.lower()) if len(w) >= 4]
    if not palabras:
        return []
    productos = (
        Producto.objects.select_related("categoria")
        .prefetch_related("variantes")
        .filter(activo=True)
    )
    encontrados = []
    for prod in productos:
        texto_prod = f"{prod.codigo} {prod.nombre}".lower()
        if any(p in texto_prod for p in palabras):
            vars_activas = [v for v in prod.variantes.all() if v.activo]
            colores = sorted({v.color.strip() for v in vars_activas if v.color and v.color.strip()})
            tallas = sorted({v.talla.strip() for v in vars_activas if v.talla and v.talla.strip()})
            encontrados.append({
                "id": prod.id,
                "codigo": prod.codigo,
                "nombre": prod.nombre,
                "clase_dielectrica": prod.clase_dielectrica,
                "colores": colores,
                "tallas": tallas,
                "categoria": prod.categoria.nombre if prod.categoria else "",
            })
            if len(encontrados) >= 3:
                break
    return encontrados


PALABRAS_DOMINIO = (
    "epp", "guante", "casco", "zapato", "botin", "calzado", "ropa", "ignifug",
    "volt", "tensi", "corriente", "arco", "electric", "eléctric", "dielectric",
    "dieléctric", "aisla", "tablero", "subestacion", "subestación", "linea",
    "línea", "norma", "iec", "astm", "nfpa", "clase", "protecci", "seguridad",
    "riesgo", "prevencion", "prevención", "trabajo", "mantenci", "altura",
    "producto", "catalogo", "catálogo", "precio", "cuesta", "stock", "talla",
    "cotiz", "despacho", "asesor", "equipo", "sirve", "recomiend",
)
SIGLAS_DOMINIO = re.compile(r"\b(kv|ca|cc|ac|dc|v)\b", re.IGNORECASE)


def _es_fuera_de_dominio_seguimiento(consulta_usuario, historial):
    if not historial or not consulta_usuario:
        return False
    texto = consulta_usuario.lower()
    if SIGLAS_DOMINIO.search(texto):
        return False
    return not any(p in texto for p in PALABRAS_DOMINIO)


def procesar_consulta_normativa(
    consulta_usuario,
    antecedentes,
    identificador_sesion="anonimo",
    historial=None,
):
    """Ejecuta el flujo del asistente controlado con soporte de memoria de sesión (RF 033)."""
    inicio = time.monotonic()
    antecedentes_eval = dict(antecedentes or {})
    # En seguimiento dejamos conversar libremente; el l?mite de dominio ACOMSE lo controla el prompt.
    resultado_motor = evaluar_antecedentes(antecedentes_eval)

    productos_sugeridos = []
    if resultado_motor.get("es_valido"):
        clase = resultado_motor["clase_recomendada"]
        productos_sugeridos = buscar_productos_validados(clase)

    productos_consulta = buscar_productos_por_consulta(consulta_usuario) if historial else []

    orientacion = generar_orientacion(
        consulta_usuario=consulta_usuario,
        resultado_motor=resultado_motor,
        productos_sugeridos=productos_sugeridos,
        historial=historial,
        productos_consulta=productos_consulta,
    )

    tiempo_ms = int((time.monotonic() - inicio) * 1000)
    codigo_regla = resultado_motor.get("regla_aplicada", "")
    regla_bd = Regla.objects.filter(codigo=codigo_regla).first()

    conversacion = Conversacion.objects.create(
        sesion_anonima=anonimizar_sesion(identificador_sesion),
        antecedentes=antecedentes,
        regla=regla_bd,
        regla_codigo=codigo_regla,
        decision=resultado_motor.get("accion", "abstener"),
        productos_sugeridos=[p["codigo"] for p in productos_sugeridos],
        derivacion=bool(resultado_motor.get("derivar", False)),
        tiempo_respuesta_ms=tiempo_ms,
    )

    solicitud_asesoria_id = None
    if resultado_motor.get("derivar") and not historial:
        motivo = resultado_motor.get(
            "motivo_derivacion",
            resultado_motor.get("mensaje", "Derivación automática por regla de seguridad."),
        )
        asesoria = SolicitudAsesoria.objects.create(
            conversacion=conversacion,
            motivo=motivo,
        )
        solicitud_asesoria_id = asesoria.id

    return {
        "aviso_preliminar": AVISO_PRELIMINAR,
        "validacion_tecnica": resultado_motor,
        "orientacion": orientacion,
        "productos_sugeridos": productos_sugeridos,
        "derivada_a_asesora": bool(resultado_motor.get("derivar", False)),
        "solicitud_asesoria_id": solicitud_asesoria_id,
        "antecedentes": antecedentes,
    }
