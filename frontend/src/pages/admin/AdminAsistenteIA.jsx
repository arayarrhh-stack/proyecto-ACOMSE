import { useEffect, useState } from "react";
import {
  obtenerAnaliticaAsistente,
  obtenerConfiguracionAsistente,
  guardarConfiguracionAsistente,
} from "../../services/asistente";

const BADGE_DECISION = {
  orientar: "bg-green-100 text-green-800",
  derivar: "bg-amber-100 text-amber-800",
  abstener: "bg-red-100 text-red-800",
  declinar: "bg-slate-200 text-slate-700",
};

const DESCRIPCION_REGLAS = {
  "RG-01": "Tensión no declarada o inválida",
  "RG-02": "Clase 00 (hasta 500 V AC)",
  "RG-03": "Clase 0 (hasta 1.000 V AC)",
  "RG-04": "Clase 1 (hasta 7.500 V AC)",
  "RG-05": "Clase 2 (hasta 17.000 V AC)",
  "RG-06": "Clase 3 (hasta 26.500 V AC)",
  "RG-07": "Clase 4 (hasta 36.000 V AC)",
  "RG-08": "Tensión sobre umbral Clase 4 (> 36.000 V)",
  "RG-09": "Corriente continua declarada",
  "RG-10": "Riesgo de arco eléctrico (NFPA 70E)",
  "RG-11": "Antecedentes contradictorios",
  "RG-12": "Consulta fuera de dominio EPP eléctrico",
  "RG-13": "Advertencia de ambiente húmedo o exterior",
};

function textoRegla(codigo) {
  return DESCRIPCION_REGLAS[codigo] ? `${codigo} · ${DESCRIPCION_REGLAS[codigo]}` : codigo;
}

function TarjetaKpi({ titulo, valor, detalle, onClick, activo = false }) {
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`text-left bg-white rounded-2xl p-5 shadow-sm hover:shadow-md flex flex-col justify-between transition cursor-pointer border ${
          activo
            ? "border-[#0b192c] ring-2 ring-[#facc15]"
            : "border-slate-200 hover:border-[#0b192c]"
        }`}
      >
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{titulo}</p>
        <p className="text-3xl font-black text-[#0b192c] my-2">{valor}</p>
        <p className="text-xs text-slate-500">{detalle}</p>
      </button>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{titulo}</p>
      <p className="text-3xl font-black text-[#0b192c] my-2">{valor}</p>
      <p className="text-xs text-slate-500">{detalle}</p>
    </div>
  );
}

function ModuloInstrucciones({
  instrucciones,
  setInstrucciones,
  guardando,
  mensaje,
  error,
  onGuardar,
}) {
  const plantillas = [
    {
      titulo: "Tono directo y preventivo",
      texto:
        "Mantén un tono cercano, claro y preventivo; pregunta siempre por el entorno de trabajo (altura, humedad, intemperie o tablero) antes de cerrar la orientación.",
    },
    {
      titulo: "Enfoque paso a paso",
      texto:
        "Explica primero la medida preventiva principal y luego detalla qué antecedentes faltan (voltaje máximo, tipo de corriente y riesgo de arco) si el usuario aún no los indica.",
    },
    {
      titulo: "Cierre con cotización",
      texto:
        "Cuando existan productos compatibles en el catálogo, invita brevemente a revisar disponibilidad de tallas o solicitar cotización con nuestras asesoras.",
    },
  ];

  function aplicarPlantilla(textoPlantilla) {
    const limpio = textoPlantilla.trim();
    if (!limpio) return;
    setInstrucciones((prev) => {
      const actual = (prev || "").trim();
      if (!actual) return limpio;
      if (actual.includes(limpio)) return prev;
      return `${actual}\n${limpio}`;
    });
  }

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
            RF-041 · Personalización del asistente
          </span>
          <h2 className="text-lg font-extrabold text-[#0b192c] mt-0.5">
            Instrucciones de comportamiento
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Estas pautas se aplican en las siguientes consultas sin modificar las reglas esenciales de seguridad ni divulgar precios.
          </p>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          {(instrucciones || "").length} caracteres
        </span>
      </div>

      <div>
        <p className="text-xs font-bold text-slate-600 mb-2">
          Atajos de personalización rápida
        </p>
        <div className="flex flex-wrap gap-2">
          {plantillas.map((pl) => (
            <button
              key={pl.titulo}
              type="button"
              onClick={() => aplicarPlantilla(pl.texto)}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50 hover:border-amber-300 hover:text-[#0b192c] transition cursor-pointer"
            >
              + {pl.titulo}
            </button>
          ))}
          {(instrucciones || "").trim().length > 0 && (
            <button
              type="button"
              onClick={() => setInstrucciones("")}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 transition cursor-pointer"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      <form onSubmit={onGuardar} className="space-y-4">
        <textarea
          rows={5}
          value={instrucciones}
          onChange={(e) => setInstrucciones(e.target.value)}
          placeholder="Ej.: Prioriza consultar el entorno laboral y la tensión máxima antes de orientar sobre EPP..."
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0b192c]"
        />

        {mensaje && (
          <div className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
            {mensaje}
          </div>
        )}

        {error && (
          <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={guardando}
            className="bg-[#0b192c] text-[#facc15] text-xs font-bold px-5 py-2.5 rounded-xl hover:bg-slate-800 disabled:opacity-60 transition cursor-pointer"
          >
            {guardando ? "Guardando..." : "Guardar instrucciones"}
          </button>
        </div>
      </form>
    </section>
  );
}

function _bloqueResidualNoUsado() {
  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <div>
            <h2 className="font-extrabold text-[#0b192c] text-base">
              Instrucciones de comportamiento
            </h2>
            <p className="text-xs text-slate-500">
              Se inyectan en cada consulta junto con las reglas normativas.
            </p>
          </div>
          {actualizadoEn && (
            <span className="text-[11px] text-slate-400">
              Actualizado: {new Date(actualizadoEn).toLocaleString("es-CL")}
            </span>
          )}
        </div>

        <form onSubmit={onGuardar} className="space-y-4">
          <textarea
            rows={5}
            value={instrucciones}
            onChange={(e) => setInstrucciones(e.target.value)}
            placeholder="Ej: Mantén un tono técnico y cercano. Recuerda siempre mencionar que los guantes dieléctricos requieren revisión periódica..."
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#facc15] focus:border-[#0b192c]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              {mensaje && <p className="text-xs font-semibold text-green-700">{mensaje}</p>}
              {error && <p className="text-xs font-semibold text-red-700">{error}</p>}
            </div>
            <button
              type="submit"
              disabled={guardando}
              className="bg-[#0b192c] text-[#facc15] text-xs font-bold px-5 py-2.5 rounded-xl hover:bg-slate-800 disabled:opacity-50 transition"
            >
              {guardando ? "Guardando..." : "Guardar instrucciones"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

function ModuloReglasFrecuentes({ reglas, maxRegla }) {
  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 flex flex-col justify-between">
      <div>
        <h2 className="font-extrabold text-[#0b192c] text-base mb-1">
          Requerimientos normativos más frecuentes
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Reglas del motor aplicadas con mayor frecuencia en el asistente
        </p>

        {reglas.length === 0 ? (
          <p className="text-sm text-slate-500">Aún no hay suficientes consultas registradas.</p>
        ) : (
          <div className="space-y-3">
            {reglas.map((r) => (
              <div key={r.regla_codigo} className="space-y-1">
                <button
                  type="button"
                  onClick={() => irABitacora(false, r.regla_codigo)}
                  className="w-full flex items-center justify-between text-xs gap-2 text-left hover:opacity-80 transition cursor-pointer"
                  title={`Filtrar bitácora por ${r.regla_codigo}`}
                >
                  <span className="font-bold text-[#0b192c] truncate">
                    {textoRegla(r.regla_codigo)}
                  </span>
                  <span className="font-semibold text-slate-700 whitespace-nowrap">
                    {r.frecuencia} consulta(s)
                  </span>
                </button>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#facc15] rounded-full"
                    style={{ width: `${Math.max(10, (r.frecuencia / maxRegla) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function ModuloBitacora({
  bitacora,
  bitacoraVisible,
  paginaActual,
  totalPaginas,
  inicio,
  porPagina,
  soloDerivaciones,
  reglaFiltro,
  reglasDisponibles,
  onCambiarRegla,
  onLimpiarFiltro,
  onPagina,
  onVerDetalle,
}) {
  const hayFiltro = soloDerivaciones || reglaFiltro !== "TODAS";

  return (
    <section
      id="bitacora-asistente"
      className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-extrabold text-[#0b192c] text-base">
              Bitácora anonimizada de conversaciones
            </h2>
            {soloDerivaciones && (
              <span className="text-[11px] font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                Solo derivaciones
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Últimas interacciones sin datos personales identificables
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filtrar por regla RG"
            value={reglaFiltro}
            onChange={(e) => onCambiarRegla(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold bg-white text-[#0b192c] focus:outline-none focus:ring-2 focus:ring-[#facc15]"
          >
            <option value="TODAS">Todas las RG</option>
            {reglasDisponibles.map((cod) => (
              <option key={cod} value={cod}>
                {cod}
              </option>
            ))}
          </select>

          {hayFiltro && (
            <button
              type="button"
              onClick={onLimpiarFiltro}
              className="text-xs font-bold text-[#0b192c] bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl transition"
            >
              Ver todas
            </button>
          )}

          {bitacora.length > 0 && (
            <span className="text-xs font-semibold text-slate-500">
              Página {paginaActual} de {totalPaginas}
            </span>
          )}
        </div>
      </div>

      {bitacora.length === 0 ? (
        <div className="p-6 text-sm text-slate-500">
          {hayFiltro
            ? "No hay conversaciones que coincidan con el filtro seleccionado."
            : "Aún no hay conversaciones registradas en la bitácora."}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
          {bitacoraVisible.map((b) => (
            <div
              key={b.id}
              onClick={() => onVerDetalle(b)}
              className="border border-slate-200 hover:border-[#0b192c] rounded-2xl p-4 flex flex-col justify-between gap-3 bg-slate-50/40 hover:bg-white cursor-pointer transition"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-slate-600 truncate">
                    {b.sesion}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full capitalize whitespace-nowrap ${
                      BADGE_DECISION[b.decision] || "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {b.decision}
                  </span>
                </div>

                <div>
                  <p className="font-bold text-xs text-[#0b192c]">{b.regla_codigo}</p>
                  {DESCRIPCION_REGLAS[b.regla_codigo] && (
                    <p className="text-[11px] text-slate-500 line-clamp-1">
                      {DESCRIPCION_REGLAS[b.regla_codigo]}
                    </p>
                  )}
                </div>

                <p className="text-xs text-slate-700 line-clamp-2">
                  {b.resumen || "—"}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <span>
                  {b.creado_en ? new Date(b.creado_en).toLocaleDateString("es-CL") : "—"}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onVerDetalle(b);
                  }}
                  className="font-bold text-[#0b192c] hover:underline"
                >
                  Ver detalle
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {bitacora.length > porPagina && (
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-500">
            Mostrando {inicio + 1}–{Math.min(inicio + porPagina, bitacora.length)} de{" "}
            {bitacora.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={paginaActual <= 1}
              onClick={() => onPagina(Math.max(1, paginaActual - 1))}
              className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-[#0b192c] hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              Anterior
            </button>
            {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => onPagina(num)}
                className={`w-8 h-8 rounded-xl text-xs font-bold border transition ${
                  num === paginaActual
                    ? "bg-[#0b192c] text-[#facc15] border-[#0b192c]"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                }`}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              disabled={paginaActual >= totalPaginas}
              onClick={() => onPagina(Math.min(totalPaginas, paginaActual + 1))}
              className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-[#0b192c] hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function ModalDetalleConsulta({ registro, onCerrar }) {
  if (!registro) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b192c]/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onCerrar}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-xl mx-auto w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h3 className="text-lg font-extrabold text-[#0b192c]">
              Detalle de consulta ({registro.regla_codigo})
            </h3>
            <p className="text-xs font-mono text-slate-500 mt-0.5">{registro.sesion}</p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="text-slate-400 hover:text-slate-700 text-sm font-bold px-2.5 py-1 rounded-lg hover:bg-slate-100 transition"
            aria-label="Cerrar detalle"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3.5">
          <div>
            <p className="text-slate-400">Decisión</p>
            <p className="font-bold text-slate-800 capitalize mt-0.5">
              {registro.decision || "—"}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Fecha</p>
            <p className="font-bold text-slate-800 mt-0.5">
              {registro.creado_en
                ? new Date(registro.creado_en).toLocaleString("es-CL")
                : "—"}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Regla normativa</p>
            <p className="font-semibold text-slate-800 mt-0.5">
              {textoRegla(registro.regla_codigo)}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Parámetro / Derivación</p>
            <p className="font-semibold text-slate-800 mt-0.5">
              {registro.voltaje || (registro.derivacion ? "Derivada a asesora" : "Orientación directa")}
            </p>
          </div>
        </div>

        <div>
          <p className="text-xs font-bold text-slate-600 mb-1.5">Resumen de la consulta</p>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm text-slate-800 font-medium">
            {registro.resumen || "Sin detalle adicional registrado."}
          </div>
        </div>

        {registro.detalle_completo && (
          <div>
            <p className="text-xs font-bold text-slate-600 mb-1.5">Antecedentes y evaluación</p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700 whitespace-pre-line leading-relaxed">
              {registro.detalle_completo}
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onCerrar}
            className="bg-[#0b192c] text-[#facc15] text-xs font-bold px-5 py-2 rounded-xl hover:bg-slate-800 transition"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminAsistenteIA() {
  const [analitica, setAnalitica] = useState(null);
  const [instrucciones, setInstrucciones] = useState("");
  const [actualizadoEn, setActualizadoEn] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [pagina, setPagina] = useState(1);
  const [soloDerivaciones, setSoloDerivaciones] = useState(false);
  const [reglaFiltro, setReglaFiltro] = useState("TODAS");
  const [consultaSeleccionada, setConsultaSeleccionada] = useState(null);

  useEffect(() => {
    Promise.all([
      obtenerAnaliticaAsistente().catch(() => null),
      obtenerConfiguracionAsistente().catch(() => null),
    ]).then(([ana, cfg]) => {
      if (ana) setAnalitica(ana);
      if (cfg) {
        setInstrucciones(cfg.instrucciones_adicionales || "");
        setActualizadoEn(cfg.actualizado_en || null);
      }
      setCargando(false);
    });
  }, []);

  useEffect(() => {
    if (!consultaSeleccionada) return;
    function manejarEsc(e) {
      if (e.key === "Escape") setConsultaSeleccionada(null);
    }
    window.addEventListener("keydown", manejarEsc);
    return () => window.removeEventListener("keydown", manejarEsc);
  }, [consultaSeleccionada]);

  function irABitacora(filtrarDerivaciones, codigoRegla = null) {
    setSoloDerivaciones(filtrarDerivaciones);
    if (codigoRegla !== null) setReglaFiltro(codigoRegla);
    setPagina(1);
    const el = document.getElementById("bitacora-asistente");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function manejarGuardar(e) {
    e.preventDefault();
    setGuardando(true);
    setMensaje("");
    setError("");
    try {
      const res = await guardarConfiguracionAsistente(instrucciones);
      setActualizadoEn(res.actualizado_en || null);
      setMensaje(res.mensaje || "Instrucciones actualizadas correctamente.");
    } catch (err) {
      setError(err?.message || "No se pudieron guardar las instrucciones.");
    } finally {
      setGuardando(false);
    }
  }

  const reglas = analitica?.reglas_mas_aplicadas || [];
  const maxRegla = Math.max(1, ...reglas.map((r) => r.frecuencia || 0));
  const bitacoraBase = analitica?.bitacora_reciente || [];
  const reglasDisponibles = Array.from(
    new Set([
      ...Object.keys(DESCRIPCION_REGLAS),
      ...reglas.map((r) => r.regla_codigo).filter(Boolean),
      ...bitacoraBase.map((b) => b.regla_codigo).filter(Boolean),
    ])
  );

  const bitacora = bitacoraBase.filter((item) => {
    const pasaDeriv =
      !soloDerivaciones ||
      item.derivacion === true ||
      String(item.decision || "").toLowerCase().includes("deriv");
    const pasaRegla = reglaFiltro === "TODAS" || item.regla_codigo === reglaFiltro;
    return pasaDeriv && pasaRegla;
  });
  const POR_PAGINA = 6;
  const totalPaginas = Math.max(1, Math.ceil(bitacora.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * POR_PAGINA;
  const bitacoraVisible = bitacora.slice(inicio, inicio + POR_PAGINA);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b192c]">
          Asistente IA y Analítica
        </h1>
        <div className="h-1 w-14 bg-[#facc15] mt-1 rounded"></div>
        <p className="text-sm text-slate-600 mt-2">
          Revisa la bitácora anonimizada de consultas y ajusta las instrucciones de comportamiento del asistente.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <TarjetaKpi
          titulo="Conversaciones"
          valor={cargando ? "..." : analitica?.total_conversaciones ?? 0}
          detalle="Consultas registradas en bitácora anonimizada"
          activo={!soloDerivaciones}
          onClick={() => irABitacora(false)}
        />
        <TarjetaKpi
          titulo="Derivaciones"
          valor={cargando ? "..." : analitica?.total_derivaciones ?? 0}
          detalle="Casos derivados a una asesora"
          activo={soloDerivaciones}
          onClick={() => irABitacora(true)}
        />
        <TarjetaKpi
          titulo="Tasa de derivación"
          valor={cargando ? "..." : `${analitica?.tasa_derivacion_porcentaje ?? 0}%`}
          detalle="Porcentaje de consultas complejas"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 items-stretch">
        <ModuloInstrucciones
          instrucciones={instrucciones}
          setInstrucciones={setInstrucciones}
          actualizadoEn={actualizadoEn}
          guardando={guardando}
          mensaje={mensaje}
          error={error}
          onGuardar={manejarGuardar}
        />

        <ModuloReglasFrecuentes reglas={reglas} maxRegla={maxRegla} />
      </div>

      <ModuloBitacora
        bitacora={bitacora}
        bitacoraVisible={bitacoraVisible}
        paginaActual={paginaActual}
        totalPaginas={totalPaginas}
        inicio={inicio}
        porPagina={POR_PAGINA}
        soloDerivaciones={soloDerivaciones}
        reglaFiltro={reglaFiltro}
        reglasDisponibles={reglasDisponibles}
        onCambiarRegla={(val) => {
          setReglaFiltro(val);
          setPagina(1);
        }}
        onLimpiarFiltro={() => {
          setSoloDerivaciones(false);
          setReglaFiltro("TODAS");
          setPagina(1);
        }}
        onPagina={setPagina}
        onVerDetalle={setConsultaSeleccionada}
      />

      <ModalDetalleConsulta
        registro={consultaSeleccionada}
        onCerrar={() => setConsultaSeleccionada(null)}
      />
    </div>
  );
}
