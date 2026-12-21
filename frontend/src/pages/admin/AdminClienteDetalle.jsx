import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { obtenerCliente } from "../../services/clientes";
import { descargarPdfSolicitud } from "../../services/solicitudes";

const POR_PAGINA_SOL = 6;
const POR_PAGINA_MSG = 6;

const pesos = (v) =>
  new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(Number(v));

const COLOR_ESTADO = {
  recibida: "bg-blue-100 text-blue-800",
  en_cotizacion_proveedor: "bg-amber-100 text-amber-800",
  cotizacion_enviada: "bg-indigo-100 text-indigo-800",
  aceptada: "bg-green-100 text-green-800",
  rechazada: "bg-red-100 text-red-800",
  vencida: "bg-slate-200 text-slate-700",
};

const ETIQUETA_MSG = {
  mensaje_admin: "Administracion",
  oferta_emitida: "Oferta emitida",
  cambio_estado: "Cambio de estado",
  general: "Sistema",
};

function parsearMensaje(m) {
  const texto = String(m.mensaje || "").trim();
  let asunto = ETIQUETA_MSG[m.tipo] || "Notificacion";
  let cuerpo = texto;

  const idx = texto.indexOf(":");
  if (idx > 0 && idx < 90) {
    asunto = texto.slice(0, idx).replace(/\s*-\s*ACOMSE$/i, "").trim();
    cuerpo = texto.slice(idx + 1).trim();
  }

  let remitente = m.tipo === "mensaje_admin" ? "Administracion ACOMSE" : "Sistema ACOMSE";
  const match = cuerpo.match(/^Enviado por:\s*([^\n]+)\n*/i);
  if (match) {
    remitente = match[1].trim();
    cuerpo = cuerpo.slice(match[0].length).trim();
  }

  return { asunto, remitente, cuerpo };
}

function Tarjeta({ titulo, valor, detalle }) {
  return (
    <div className="bg-white border rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-[#facc15] transition flex flex-col justify-between">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{titulo}</p>
      <p className="text-3xl font-black text-[#0b192c] my-2">{valor}</p>
      <p className="text-xs text-slate-500">{detalle}</p>
    </div>
  );
}

function Dato({ etiqueta, valor }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{etiqueta}</p>
      <p className="text-sm text-slate-800 mt-0.5 break-words">{valor || "-"}</p>
    </div>
  );
}

function Paginador({ pagina, totalPaginas, inicio, fin, total, etiqueta, onCambiar }) {
  if (total === 0) return null;
  return (
    <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
      <span>
        Mostrando <strong className="text-[#0b192c]">{inicio} - {fin}</strong> de{" "}
        <strong className="text-[#0b192c]">{total}</strong> {etiqueta}
      </span>
      {totalPaginas > 1 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pagina <= 1}
            onClick={() => onCambiar(pagina - 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition"
          >
            Anterior
          </button>
          <span className="font-bold text-[#0b192c]">
            {pagina} / {totalPaginas}
          </span>
          <button
            type="button"
            disabled={pagina >= totalPaginas}
            onClick={() => onCambiar(pagina + 1)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition"
          >
            Siguiente
          </button>
        </div>
      )}
    </div>
  );
}

export default function AdminClienteDetalle() {
  const { id } = useParams();
  const [cliente, setCliente] = useState(null);
  const [solModal, setSolModal] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [paginaSol, setPaginaSol] = useState(1);
  const [paginaMsg, setPaginaMsg] = useState(1);
  const [msgModal, setMsgModal] = useState(null);

  useEffect(() => {
    setPaginaSol(1);
    setPaginaMsg(1);
    obtenerCliente(id)
      .then(setCliente)
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }, [id]);

  if (cargando) return <p className="text-sm text-slate-500">Cargando cliente...</p>;
  if (error || !cliente) {
    return (
      <div className="max-w-6xl mx-auto space-y-3">
        <p className="text-sm text-red-700">{error || "No se encontro el cliente."}</p>
        <Link to="/admin/clientes" className="inline-flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 text-xs font-semibold px-3.5 py-1.5 rounded-full shadow-sm transition mb-3">
          Volver a clientes
        </Link>
      </div>
    );
  }

  const sol = cliente.solicitudes || [];
  const mensajes = cliente.mensajes || [];

  const aceptadas = sol.filter((s) => s.estado === "aceptada").length;
  const enCurso = sol.filter((s) =>
    ["recibida", "en_cotizacion_proveedor", "cotizacion_enviada"].includes(s.estado)
  ).length;

  const totalPagSol = Math.max(1, Math.ceil(sol.length / POR_PAGINA_SOL));
  const inicioSol = (paginaSol - 1) * POR_PAGINA_SOL;
  const solPagina = sol.slice(inicioSol, inicioSol + POR_PAGINA_SOL);

  const totalPagMsg = Math.max(1, Math.ceil(mensajes.length / POR_PAGINA_MSG));
  const inicioMsg = (paginaMsg - 1) * POR_PAGINA_MSG;
  const msgPagina = mensajes.slice(inicioMsg, inicioMsg + POR_PAGINA_MSG);

  const datosModal = msgModal ? parsearMensaje(msgModal) : null;

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <Link to="/admin/clientes" className="inline-flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 text-xs font-semibold px-3.5 py-1.5 rounded-full shadow-sm transition mb-3">
          Volver a clientes
        </Link>
        <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0b192c]">
          {cliente.razon_social || cliente.contacto}
        </h1>
        <div className="h-1 w-14 bg-[#facc15] mt-1 rounded"></div>
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-extrabold text-[#0b192c] text-base">Ficha del cliente</h2>
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              cliente.correo_verificado
                ? "bg-green-100 text-green-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {cliente.correo_verificado ? "Cuenta verificada" : "Sin verificar"}
          </span>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Dato etiqueta="RUT" valor={cliente.rut} />
          <Dato etiqueta="Contacto" valor={cliente.contacto} />
          <Dato etiqueta="Cargo" valor={cliente.cargo} />
          <Dato etiqueta="Correo" valor={cliente.correo} />
          <Dato etiqueta="Telefono" valor={cliente.telefono} />
          <Dato etiqueta="Direccion" valor={cliente.direccion} />
          <Dato etiqueta="Registrado el" valor={cliente.fecha_registro} />
        </div>
      </section>

      <div className="grid gap-5 sm:grid-cols-3">
        <Tarjeta titulo="Solicitudes" valor={sol.length} detalle="Historial completo" />
        <Tarjeta titulo="Aceptadas" valor={aceptadas} detalle="Ofertas aceptadas por el cliente" />
        <Tarjeta titulo="En curso" valor={enCurso} detalle="Pendientes de cierre" />
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-extrabold text-[#0b192c] text-base">Historial de solicitudes</h2>
          <span className="text-xs font-semibold text-slate-500">{sol.length} solicitud(es)</span>
        </div>

        {sol.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">Este cliente aun no ha hecho solicitudes.</div>
        ) : (
          <>
            <div className="p-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {solPagina.map((s) => (
                <div
                  key={s.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md hover:border-[#facc15] transition flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-extrabold text-[#0b192c] text-sm truncate">{s.folio}</p>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${
                          COLOR_ESTADO[s.estado] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {s.estado_texto}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {s.fecha} - {s.canal}
                    </p>
                    <p className="text-xs text-slate-700 font-medium">
                      {s.lineas.length} producto(s) ({s.unidades} unidad(es))
                    </p>
                    {s.lineas[0] && (
                      <p className="text-xs text-slate-500 truncate">
                        {s.lineas[0].producto}
                        {s.lineas.length > 1 ? ` +${s.lineas.length - 1} mas` : ""}
                      </p>
                    )}
                    {s.oferta && (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs">
                        <p className="font-bold text-[#0b192c]">Oferta {s.oferta.folio}</p>
                        <p className="text-slate-700">Total: {pesos(s.oferta.total)}</p>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSolModal(s)}
                    className="w-full text-xs font-bold text-[#0b192c] hover:bg-slate-50 border border-slate-300 bg-white py-2 rounded-xl transition"
                  >
                    Ver detalle
                  </button>
                </div>
              ))}
            </div>
            <Paginador
              pagina={paginaSol}
              totalPaginas={totalPagSol}
              inicio={inicioSol + 1}
              fin={Math.min(inicioSol + POR_PAGINA_SOL, sol.length)}
              total={sol.length}
              etiqueta="solicitudes"
              onCambiar={(p) => {
                setPaginaSol(p);
                setSolModal(null);
              }}
            />
          </>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-extrabold text-[#0b192c] text-base">
            Registro de mensajes enviados al cliente
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            {mensajes.length} registro(s)
          </span>
        </div>

        {mensajes.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            Aun no se han enviado mensajes o notificaciones a este cliente.
          </div>
        ) : (
          <>
            <div className="p-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {msgPagina.map((m) => {
                const { asunto, remitente, cuerpo } = parsearMensaje(m);
                return (
                  <div
                    key={m.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md hover:border-[#facc15] transition flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {ETIQUETA_MSG[m.tipo] || m.tipo || "Aviso"}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${
                            m.leida ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {m.leida ? "Leido" : "Sin leer"}
                        </span>
                      </div>
                      <p className="font-extrabold text-[#0b192c] text-sm line-clamp-1">{asunto}</p>
                      <p className="text-xs text-slate-500">
                        {remitente} - {m.creado_en}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2">{cuerpo}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setMsgModal(m)}
                      className="w-full text-xs font-bold text-[#0b192c] hover:bg-slate-50 border border-slate-300 bg-white py-2 rounded-xl transition"
                    >
                      Ver mensaje
                    </button>
                  </div>
                );
              })}
            </div>
            <Paginador
              pagina={paginaMsg}
              totalPaginas={totalPagMsg}
              inicio={inicioMsg + 1}
              fin={Math.min(inicioMsg + POR_PAGINA_MSG, mensajes.length)}
              total={mensajes.length}
              etiqueta="mensajes"
              onCambiar={setPaginaMsg}
            />
          </>
        )}
      </section>

      {solModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSolModal(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#0b192c] text-white flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span
                  className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    COLOR_ESTADO[solModal.estado] || "bg-slate-100 text-slate-700"
                  }`}
                >
                  {solModal.estado_texto}
                </span>
                <h3 className="font-extrabold text-base mt-1.5">{solModal.folio}</h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {solModal.fecha} - {solModal.canal} - {solModal.lineas.length} producto(s), {solModal.unidades} unidad(es)
                  {solModal.oferta && ` - Oferta ${solModal.oferta.folio}: ${pesos(solModal.oferta.total)}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSolModal(null)}
                className="text-slate-300 hover:text-white text-xl font-bold px-2"
              >
                X
              </button>
            </div>

            <div className="p-6 max-h-[65vh] overflow-y-auto space-y-4">
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                    <tr>
                      <th className="py-2.5 px-4">Codigo</th>
                      <th className="py-2.5 px-4">Producto</th>
                      <th className="py-2.5 px-4">Talla / Color</th>
                      <th className="py-2.5 px-4 text-right">Cant.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {solModal.lineas.map((l, i) => (
                      <tr key={i}>
                        <td className="py-2.5 px-4 font-bold text-[#0b192c]">{l.codigo}</td>
                        <td className="py-2.5 px-4 text-slate-700">{l.producto}</td>
                        <td className="py-2.5 px-4 text-slate-600">
                          {[l.talla, l.color].filter(Boolean).join(" / ") || "-"}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold">{l.cantidad}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {solModal.observaciones && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm text-slate-700">
                  <span className="font-bold text-[#0b192c]">Observaciones: </span>
                  {solModal.observaciones}
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  descargarPdfSolicitud(solModal.id, solModal.folio).catch((e) => setError(e.message))
                }
                className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-[#0b192c] hover:bg-slate-100 transition"
              >
                Descargar solicitud en PDF
              </button>
              <button
                type="button"
                onClick={() => setSolModal(null)}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-[#0b192c] text-[#facc15] hover:bg-slate-800 transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {msgModal && datosModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setMsgModal(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#0b192c] text-white flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#facc15] text-[#0b192c]">
                  {ETIQUETA_MSG[msgModal.tipo] || msgModal.tipo || "Aviso"}
                </span>
                <h3 className="font-extrabold text-base mt-1.5 break-words">{datosModal.asunto}</h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {datosModal.remitente} - {msgModal.creado_en}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMsgModal(null)}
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
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setMsgModal(null)}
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
