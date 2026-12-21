import { leerVistosAdmin, marcarVistoAdmin } from "../../utils/adminVistos";
import { useEffect, useState } from "react";
import { ESTADOS, coloresEstado, estadoDesdeBackend } from "../../utils/estados";
import {
  listarSolicitudes,
  listarOfertas,
  descargarPdfOferta,
  descargarPdfSolicitud,
} from "../../services/solicitudes";
import FormularioProveedor from "../../components/admin/FormularioProveedor";
import FormularioOferta from "../../components/admin/FormularioOferta";

const POR_PAGINA = 6;

const CANALES = {
  portal: "Portal",
  whatsapp: "WhatsApp",
  correo: "Correo",
  telefono: "Teléfono",
  presencial: "Presencial",
};

function pesos(n) {
  const num = Number(n);
  if (Number.isNaN(num)) return "";
  return `$${Math.round(num).toLocaleString("es-CL")}`;
}

function adaptarSolicitud(s) {
  return {
    id: s.id,
    folio: s.folio,
    cliente: s.cliente_nombre || s.cliente_correo,
    correo: s.cliente_correo,
    empresa: s.empresa_nombre,
    creadoEn: new Date(s.creado_en).getTime() || 0,
    fecha: new Date(s.creado_en).toLocaleDateString("es-CL"),
    canal: CANALES[s.canal_origen] ?? s.canal_origen,
    estado: estadoDesdeBackend[s.estado] ?? s.estado,
    observaciones: s.observaciones,
    direccion: s.direccion_despacho,
    productos: s.lineas.map((l) => ({
      id: l.id,
      nombre: l.producto_nombre,
      talla: l.talla,
      color: l.color,
      cantidad: l.cantidad,
    })),
  };
}

function describirVariante(p) {
  return [p.talla && `Talla ${p.talla}`, p.color].filter(Boolean).join(" · ");
}

function AdminCotizaciones() {
  const [vistosCot, setVistosCot] = useState(() => leerVistosAdmin().cotizaciones);
  const [docPreview, setDocPreview] = useState(null);
  const marcarCotVista = (id) => {
    const v = marcarVistoAdmin("cotizaciones", id);
    setVistosCot(v.cotizaciones);
  };
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [filtro, setFiltro] = useState("Todas");
  const [orden, setOrden] = useState("recientes");
  const [pagina, setPagina] = useState(1);
  const [modalSolicitudId, setModalSolicitudId] = useState(null);
  const [formularioActivo, setFormularioActivo] = useState(null);
  const [ofertas, setOfertas] = useState({});

  function cargar() {
    return Promise.all([listarSolicitudes(), listarOfertas()])
      .then(([datos, listaOfertas]) => {
        setSolicitudes(datos.map(adaptarSolicitud));
        const porSolicitud = {};
        listaOfertas.forEach((o) => {
          porSolicitud[o.solicitud] = o;
        });
        setOfertas(porSolicitud);
      })
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }

  useEffect(() => {
    cargar();
  }, []);

  useEffect(() => {
    if (!modalSolicitudId) return;
    function manejarEsc(e) {
      if (e.key === "Escape") {
        setModalSolicitudId(null);
        setFormularioActivo(null);
      }
    }
    window.addEventListener("keydown", manejarEsc);
    return () => window.removeEventListener("keydown", manejarEsc);
  }, [modalSolicitudId]);

  const solicitudesFiltradas = solicitudes
    .filter((s) => filtro === "Todas" || s.estado === filtro)
    .sort((a, b) =>
      orden === "recientes" ? b.creadoEn - a.creadoEn : a.creadoEn - b.creadoEn
    );

  const totalPaginas = Math.max(1, Math.ceil(solicitudesFiltradas.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * POR_PAGINA;
  const solicitudesPagina = solicitudesFiltradas.slice(inicio, inicio + POR_PAGINA);

  const solActiva = solicitudes.find((s) => s.id === modalSolicitudId) || null;
  const ofertaActiva = solActiva ? ofertas[solActiva.id] || null : null;

  function abrirModal(sol, modoForm = null) {
    setModalSolicitudId(sol.id);
    setFormularioActivo(modoForm);
  }

  function cerrarModal() {
    setModalSolicitudId(null);
    setFormularioActivo(null);
  }

  function cambiarPagina(nueva) {
    setPagina(nueva);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0b192c]">
            Solicitudes de cotización
          </h1>
          {!cargando && !error && solicitudesFiltradas.length > 0 && (
            <p className="text-xs text-slate-500 mt-1">
              Mostrando {inicio + 1}–{Math.min(inicio + POR_PAGINA, solicitudesFiltradas.length)} de{" "}
              {solicitudesFiltradas.length} solicitudes
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="orden-solicitudes" className="text-xs font-semibold text-slate-600">
            Ordenar:
          </label>
          <select
            id="orden-solicitudes"
            value={orden}
            onChange={(e) => {
              setOrden(e.target.value);
              setPagina(1);
            }}
            className="border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-semibold bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#facc15]"
          >
            <option value="recientes">Más recientes primero</option>
            <option value="antiguas">Más antiguas primero</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {["Todas", ...ESTADOS].map((opcion) => {
          const cantidad =
            opcion === "Todas"
              ? solicitudes.length
              : solicitudes.filter((s) => s.estado === opcion).length;
          return (
            <button
              key={opcion}
              type="button"
              onClick={() => {
                setFiltro(opcion);
                setPagina(1);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                filtro === opcion
                  ? "bg-[#0b192c] text-[#facc15] border-[#0b192c]"
                  : "bg-white text-slate-600 border-slate-300 hover:bg-slate-100"
              }`}
            >
              {`${opcion} (${cantidad})`}
            </button>
          );
        })}
      </div>

      {cargando && <p className="text-slate-500">Cargando solicitudes...</p>}
      {error && (
        <p className="text-red-700 bg-red-50 border border-red-200 rounded-xl p-3 text-sm mb-4">
          {error}
        </p>
      )}
      {!cargando && !error && solicitudesFiltradas.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <p className="text-slate-500 text-sm">No hay solicitudes en esta categoría.</p>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {solicitudesPagina.map((sol) => {
          const totalUnidades = sol.productos.reduce(
            (acc, item) => acc + (item.cantidad || 1),
            0
          );
          const ofertaSol = ofertas[sol.id] || null;
          const esNueva = String(sol.estado || "").toLowerCase() === "recibida" && !vistosCot.includes(String(sol.id));
          return (
            <div
              key={sol.id}
              onClick={() => { marcarCotVista(sol.id); abrirModal(sol, null); }}
              className={`rounded-2xl shadow-sm hover:shadow-md p-4 flex flex-col justify-between gap-4 cursor-pointer transition ${esNueva ? "bg-amber-50/40 border-2 border-[#facc15] hover:border-amber-500" : "bg-white border border-slate-200 hover:border-[#0b192c]"}`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-extrabold text-sm text-[#0b192c] truncate flex items-center gap-1.5">
                      <span className="truncate">Folio {sol.folio}</span>
                      {esNueva && (
                        <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#facc15] text-[#0b192c] shrink-0">
                          Nueva
                        </span>
                      )}
                    </p>
                    <p className="text-xs font-semibold text-slate-700 truncate">
                      {sol.cliente}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {sol.empresa ? `${sol.empresa} · ` : ""}
                      {sol.fecha} · {sol.canal}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${
                      coloresEstado[sol.estado] || "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {sol.estado}
                  </span>
                </div>

                <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-2.5">
                  <p>
                    <span className="font-semibold text-slate-700">
                      {sol.productos.length}
                    </span>{" "}
                    {sol.productos.length === 1 ? "producto" : "productos"} (
                    {totalUnidades} {totalUnidades === 1 ? "unidad" : "unidades"})
                  </p>
                  {sol.productos[0] && (
                    <p className="text-slate-500 truncate">
                      {sol.productos[0].nombre}
                      {sol.productos.length > 1
                        ? ` +${sol.productos.length - 1} más`
                        : ""}
                    </p>
                  )}
                </div>

                {ofertaSol && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-[11px] text-amber-900 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold truncate">Oferta {ofertaSol.folio}</p>
                      {ofertaSol.total != null && (
                        <p className="text-amber-800">Total: {pesos(ofertaSol.total)}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        descargarPdfOferta(ofertaSol.id, ofertaSol.folio).catch((err) =>
                          setError(err.message)
                        );
                      }}
                      className="bg-[#0b192c] text-[#facc15] font-bold px-2.5 py-1 rounded-lg hover:bg-slate-800 transition shrink-0"
                    >
                      PDF Oferta
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    marcarCotVista(sol.id); abrirModal(sol, null);
                  }}
                  className="flex-1 border border-slate-300 hover:border-[#0b192c] hover:bg-[#0b192c] hover:text-[#facc15] text-[#0b192c] text-xs font-bold py-2 rounded-xl transition"
                >
                  Ver detalle
                </button>
                {sol.estado === "Recibida" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      marcarCotVista(sol.id); abrirModal(sol, "proveedor");
                    }}
                    className="bg-[#0b192c] hover:bg-slate-800 text-[#facc15] text-xs font-bold px-3 py-2 rounded-xl transition whitespace-nowrap"
                  >
                    Cotizar
                  </button>
                )}
                {sol.estado === "En cotización con proveedor" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      abrirModal(sol, "oferta");
                    }}
                    className="bg-[#facc15] hover:bg-yellow-300 text-[#0b192c] text-xs font-bold px-3 py-2 rounded-xl transition whitespace-nowrap"
                  >
                    Ofertar
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {!cargando && !error && totalPaginas > 1 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={() => cambiarPagina(paginaActual - 1)}
            disabled={paginaActual === 1}
            className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-[#0b192c] hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Anterior
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => cambiarPagina(num)}
                className={`w-9 h-9 text-xs font-bold rounded-xl border transition ${
                  num === paginaActual
                    ? "bg-[#0b192c] text-[#facc15] border-[#0b192c]"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                }`}
              >
                {num}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => cambiarPagina(paginaActual + 1)}
            disabled={paginaActual === totalPaginas}
            className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 bg-white text-[#0b192c] hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Siguiente
          </button>
        </div>
      )}

      {solActiva && (
        <div
          className="fixed inset-0 z-50 bg-[#0b192c]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={cerrarModal}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-3xl mx-auto w-full max-h-[90vh] overflow-y-auto p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-xl font-extrabold text-[#0b192c]">
                  Folio {solActiva.folio} · {solActiva.cliente}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {solActiva.empresa ? `${solActiva.empresa} · ` : ""}
                  {solActiva.fecha} · Canal: {solActiva.canal}
                </p>
                {solActiva.correo && (
                  <p className="text-xs text-slate-400">{solActiva.correo}</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap ${
                    coloresEstado[solActiva.estado] || "bg-slate-100 text-slate-700"
                  }`}
                >
                  {solActiva.estado}
                </span>
                <button
                  type="button"
                  onClick={cerrarModal}
                  className="text-slate-400 hover:text-slate-700 text-sm font-bold px-2.5 py-1 rounded-lg hover:bg-slate-100 transition"
                  aria-label="Cerrar detalle"
                >
                  ✕
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
                Productos solicitados
              </h3>
              <ul className="text-sm text-slate-700 divide-y divide-slate-100 border border-slate-200 rounded-xl px-4">
                {solActiva.productos.map((prod) => (
                  <li key={prod.id} className="py-2.5 flex justify-between gap-3">
                    <span>
                      <span className="font-medium text-slate-800">{prod.nombre}</span>
                      {describirVariante(prod) && (
                        <span className="block text-xs text-slate-400">
                          {describirVariante(prod)}
                        </span>
                      )}
                    </span>
                    <span className="font-bold text-[#0b192c] whitespace-nowrap">
                      x{prod.cantidad}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {solActiva.direccion && (
              <div className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <span className="font-bold text-slate-700">
                  Dirección de despacho:
                </span>{" "}
                {solActiva.direccion}
              </div>
            )}

            {solActiva.observaciones && (
              <div className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <span className="font-bold text-slate-700">Observaciones:</span>{" "}
                {solActiva.observaciones}
              </div>
            )}

            {ofertaActiva && (
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-2 text-xs text-slate-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-sm text-[#0b192c]">
                    Oferta emitida: {ofertaActiva.folio}
                  </span>
                  {ofertaActiva.validez_hasta && (
                    <span className="text-slate-600">
                      Válida hasta: <strong>{ofertaActiva.validez_hasta}</strong>
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-4">
                  {ofertaActiva.neto != null && <span>Neto: {pesos(ofertaActiva.neto)}</span>}
                  {ofertaActiva.iva != null && <span>IVA: {pesos(ofertaActiva.iva)}</span>}
                  {ofertaActiva.total != null && (
                    <span className="font-bold text-[#0b192c]">
                      Total: {pesos(ofertaActiva.total)}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    descargarPdfSolicitud(solActiva.id, solActiva.folio).catch((e) =>
                      setError(e.message)
                    )
                  }
                  className="border border-slate-300 text-[#0b192c] text-xs font-bold px-4 py-2 rounded-xl hover:bg-slate-50 transition"
                >
                  Descargar solicitud en PDF
                </button>
                {ofertaActiva && (
                  <button
                    type="button"
                    onClick={() =>
                      descargarPdfOferta(ofertaActiva.id, ofertaActiva.folio).catch((e) =>
                        setError(e.message)
                      )
                    }
                    className="bg-[#0b192c] text-[#facc15] text-xs font-bold px-4 py-2 rounded-xl hover:bg-slate-800 transition"
                  >
                    Descargar PDF de la oferta {ofertaActiva.folio}
                  </button>
                )}
                {ofertaActiva?.comprobante_tributario_url && (() => {
                  const urlDoc = ofertaActiva.comprobante_tributario_url.startsWith("http")
                    ? ofertaActiva.comprobante_tributario_url
                    : `http://127.0.0.1:8000${ofertaActiva.comprobante_tributario_url}`;
                  const nombreDoc = decodeURIComponent(
                    urlDoc.split("/").pop()?.split("?")[0] || `comprobante-${ofertaActiva.folio}`
                  );
                  const esPdf = nombreDoc.toLowerCase().endsWith(".pdf");
                  return (
                    <button
                      type="button"
                      onClick={() => setDocPreview({ url: urlDoc, nombre: nombreDoc, esPdf })}
                      className="border border-emerald-600 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold px-4 py-2 rounded-xl transition"
                    >
                      Ver documento tributario adjunto
                    </button>
                  );
                })()}
                {docPreview && (
                  <div
                    className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4"
                    onClick={() => setDocPreview(null)}
                  >
                    <div
                      className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-slate-200">
                        <p className="text-sm font-bold text-[#0b192c] truncate">
                          {docPreview.nombre}
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const resp = await fetch(docPreview.url);
                                if (!resp.ok) throw new Error("No se pudo descargar");
                                const blob = await resp.blob();
                                const blobUrl = URL.createObjectURL(blob);
                                const a = document.createElement("a");
                                a.href = blobUrl;
                                a.download = docPreview.nombre;
                                document.body.appendChild(a);
                                a.click();
                                a.remove();
                                URL.revokeObjectURL(blobUrl);
                              } catch {
                                window.open(docPreview.url, "_blank", "noopener,noreferrer");
                              }
                            }}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
                          >
                            Descargar
                          </button>
                          <button
                            type="button"
                            onClick={() => setDocPreview(null)}
                            className="border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold px-3 py-2 rounded-xl transition"
                          >
                            Cerrar
                          </button>
                        </div>
                      </div>
                      <div className="p-4 bg-slate-100 overflow-auto flex-1 flex items-center justify-center">
                        {docPreview.esPdf ? (
                          <iframe
                            src={docPreview.url}
                            title={docPreview.nombre}
                            className="w-full h-[75vh] rounded-lg border border-slate-200 bg-white"
                          />
                        ) : (
                          <img
                            src={docPreview.url}
                            alt={docPreview.nombre}
                            className="max-h-[75vh] max-w-full rounded-lg shadow object-contain"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {solActiva.estado === "Recibida" && formularioActivo !== "proveedor" && (
                  <button
                    type="button"
                    onClick={() => setFormularioActivo("proveedor")}
                    className="bg-[#0b192c] text-[#facc15] text-xs font-bold px-4 py-2 rounded-xl hover:bg-slate-800 transition"
                  >
                    Registrar cotización del proveedor
                  </button>
                )}
                {solActiva.estado === "En cotización con proveedor" &&
                  formularioActivo !== "oferta" && (
                    <button
                      type="button"
                      onClick={() => setFormularioActivo("oferta")}
                      className="bg-[#facc15] hover:bg-yellow-300 text-[#0b192c] text-xs font-bold px-4 py-2 rounded-xl transition"
                    >
                      Emitir oferta al cliente
                    </button>
                  )}
              </div>
            </div>

            {formularioActivo === "proveedor" && solActiva.estado === "Recibida" && (
              <div className="border-t border-slate-200 pt-4">
                <FormularioProveedor
                  solicitud={solActiva}
                  onCancelar={() => setFormularioActivo(null)}
                  onRegistrado={() => {
                    setFormularioActivo(null);
                    cargar();
                  }}
                />
              </div>
            )}

            {formularioActivo === "oferta" &&
              solActiva.estado === "En cotización con proveedor" && (
                <div className="border-t border-slate-200 pt-4">
                  <FormularioOferta
                    solicitud={solActiva}
                    onCancelar={() => setFormularioActivo(null)}
                    onEmitida={() => {
                      setFormularioActivo(null);
                      cargar();
                    }}
                  />
                </div>
              )}

            <div className="flex justify-end border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={cerrarModal}
                className="bg-slate-100 hover:bg-slate-200 text-[#0b192c] text-xs font-bold px-5 py-2 rounded-xl transition"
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

export default AdminCotizaciones;
