import { useEffect, useState } from "react";
import { pedir } from "../../services/api";

const ETIQUETAS_TIPO = {
  solicitud_recibida: "Solicitud",
  nueva_solicitud: "Solicitud",
  oferta_emitida: "Oferta emitida",
  mensaje_admin: "Administracion",
  cambio_estado: "Estado",
  general: "Aviso",
};

const ESTILOS_BADGE = {
  oferta_emitida: "bg-green-100 text-green-800",
  mensaje_admin: "bg-blue-100 text-blue-800",
  cambio_estado: "bg-amber-100 text-amber-800",
  general: "bg-slate-100 text-slate-700",
};

function parsearNotificacion(n) {
  const texto = String(n.mensaje || "").trim();
  let asunto = ETIQUETAS_TIPO[n.tipo] || "Notificacion";
  let cuerpo = texto;

  const idxDosPuntos = texto.indexOf(":");
  if (idxDosPuntos > 0 && idxDosPuntos < 90) {
    asunto = texto.slice(0, idxDosPuntos).replace(/\s*-\s*ACOMSE$/i, "").trim();
    cuerpo = texto.slice(idxDosPuntos + 1).trim();
  }

  let remitente = n.tipo === "mensaje_admin" ? "Administracion ACOMSE" : "Sistema ACOMSE";
  const matchRemitente = cuerpo.match(/^Enviado por:\s*([^\n]+)\n*/i);
  if (matchRemitente) {
    remitente = matchRemitente[1].trim();
    cuerpo = cuerpo.slice(matchRemitente[0].length).trim();
  }

  return { asunto, remitente, cuerpo };
}

export default function Notificaciones() {
  const [notificaciones, setNotificaciones] = useState([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [notifModal, setNotifModal] = useState(null);
  const [pagina, setPagina] = useState(1);
  const POR_PAGINA = 6;

  async function cargarNotificaciones() {
    setCargando(true);
    setError("");
    try {
      const data = await pedir("/api/analitica/notificaciones/");
      const lista = Array.isArray(data?.notificaciones) ? data.notificaciones : [];
      setNotificaciones(lista);
      setNoLeidas(Number(data?.no_leidas ?? lista.filter((n) => !n.leida).length));
    } catch {
      setError("No se pudieron cargar tus notificaciones.");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarNotificaciones();
  }, []);

  async function marcarLeida(id) {
    setOcupado(true);
    try {
      const data = await pedir("/api/analitica/notificaciones/", {
        metodo: "PATCH",
        cuerpo: { id },
      });
      const lista = Array.isArray(data?.notificaciones) ? data.notificaciones : [];
      setNotificaciones(lista);
      setNoLeidas(Number(data?.no_leidas ?? lista.filter((n) => !n.leida).length));
      setNotifModal((actual) => (actual && actual.id === id ? { ...actual, leida: true } : actual));
    } catch {
      setError("No se pudo actualizar la notificacion.");
    } finally {
      setOcupado(false);
    }
  }

  async function marcarTodasLeidas() {
    setOcupado(true);
    try {
      const data = await pedir("/api/analitica/notificaciones/", {
        metodo: "PATCH",
        cuerpo: { todas: true },
      });
      const lista = Array.isArray(data?.notificaciones) ? data.notificaciones : [];
      setNotificaciones(lista);
      setNoLeidas(0);
    } catch {
      setError("No se pudieron marcar todas como leidas.");
    } finally {
      setOcupado(false);
    }
  }

  async function eliminarNotificacion(id, e) {
    if (e) e.stopPropagation();
    setOcupado(true);
    setError("");
    try {
      const data = await pedir(`/api/analitica/notificaciones/?id=${id}`, {
        metodo: "DELETE",
      });
      const lista = Array.isArray(data?.notificaciones) ? data.notificaciones : [];
      setNotificaciones(lista);
      setNoLeidas(Number(data?.no_leidas ?? lista.filter((n) => !n.leida).length));
      setNotifModal((actual) => (actual && actual.id === id ? null : actual));
    } catch {
      setError("No se pudo eliminar la notificacion.");
    } finally {
      setOcupado(false);
    }
  }

  function abrirModal(notif) {
    setNotifModal(notif);
    if (!notif.leida) {
      marcarLeida(notif.id);
    }
  }

  const datosModal = notifModal ? parsearNotificacion(notifModal) : null;
  const totalPaginas = Math.max(1, Math.ceil(notificaciones.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * POR_PAGINA;
  const notificacionesPagina = notificaciones.slice(inicio, inicio + POR_PAGINA);

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0b192c]">Notificaciones</h1>
          <div className="h-1 w-14 bg-[#facc15] mt-1 rounded"></div>
          <p className="text-sm text-slate-600 mt-2">
            Avisos sobre tus ofertas, mensajes de administracion y cambios de estado.
          </p>
        </div>

        {noLeidas > 0 && (
          <button
            type="button"
            disabled={ocupado}
            onClick={marcarTodasLeidas}
            className="self-start sm:self-auto text-xs font-bold bg-[#0b192c] text-[#facc15] hover:bg-slate-800 px-4 py-2.5 rounded-xl transition disabled:opacity-50"
          >
            Marcar todas como leidas ({noLeidas})
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {cargando ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
          Cargando notificaciones...
        </div>
      ) : notificaciones.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
          <p className="text-sm font-semibold text-slate-700">No tienes notificaciones por ahora.</p>
          <p className="text-xs text-slate-500 mt-1">
            Cuando administracion emita una oferta o te envie un mensaje, aparecera aqui.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <p className="text-xs text-slate-500">
            Mostrando {inicio + 1}–{Math.min(inicio + POR_PAGINA, notificaciones.length)} de {notificaciones.length} notificaciones
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {notificacionesPagina.map((n) => {
            const { asunto, remitente, cuerpo } = parsearNotificacion(n);
            const estiloBadge = ESTILOS_BADGE[n.tipo] || "bg-slate-100 text-slate-700";

            return (
              <div
                key={n.id}
                onClick={() => abrirModal(n)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && abrirModal(n)}
                className={`cursor-pointer rounded-2xl border p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4 ${
                  n.leida
                    ? "bg-white border-slate-200 hover:border-slate-300"
                    : "bg-amber-50/40 border-[#facc15]"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-[#0b192c] text-base truncate" title={asunto}>
                        {asunto}
                      </h3>
                      <p className="text-xs font-semibold text-slate-700 truncate mt-0.5">
                        {remitente}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {n.creado_en} {!n.leida && "- Nueva"}
                      </p>
                    </div>
                    <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full ${estiloBadge}`}>
                      {ETIQUETAS_TIPO[n.tipo] || n.tipo || "Aviso"}
                    </span>
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-xs text-slate-600 line-clamp-2 break-words leading-relaxed">
                      {cuerpo}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      abrirModal(n);
                    }}
                    className="flex-1 text-xs font-bold text-[#0b192c] bg-white hover:bg-slate-50 border border-slate-300 py-2 rounded-xl transition"
                  >
                    Ver detalle
                  </button>
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={(e) => eliminarNotificacion(n.id, e)}
                    className="text-xs font-bold text-white bg-[#0b192c] hover:bg-red-600 px-3.5 py-2 rounded-xl transition disabled:opacity-50"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            );
          })}
          </div>

          {totalPaginas > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={paginaActual === 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-300 bg-white text-[#0b192c] hover:bg-slate-50 disabled:opacity-40 transition"
              >
                Anterior
              </button>

              {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPagina(num)}
                  className={`w-8 h-8 rounded-xl text-xs font-bold transition ${
                    num === paginaActual
                      ? "bg-[#0b192c] text-[#facc15] shadow-sm"
                      : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {num}
                </button>
              ))}

              <button
                type="button"
                disabled={paginaActual === totalPaginas}
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                className="px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-300 bg-white text-[#0b192c] hover:bg-slate-50 disabled:opacity-40 transition"
              >
                Siguiente
              </button>
            </div>
          )}
        </div>
      )}

      {notifModal && datosModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setNotifModal(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#0b192c] text-white flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#facc15] text-[#0b192c]">
                  {ETIQUETAS_TIPO[notifModal.tipo] || notifModal.tipo || "Aviso"}
                </span>
                <h3 className="font-extrabold text-base mt-1.5 break-words">{datosModal.asunto}</h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {datosModal.remitente} - {notifModal.creado_en}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotifModal(null)}
                className="text-slate-300 hover:text-white text-xl font-bold px-2"
              >
                X
              </button>
            </div>

            <div className="p-6 max-h-[65vh] overflow-y-auto">
              <p className="text-sm text-slate-800 whitespace-pre-line break-words leading-relaxed">
                {datosModal.cuerpo}
              </p>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setNotifModal(null)}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-[#0b192c] text-[#facc15] hover:bg-slate-800 transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
