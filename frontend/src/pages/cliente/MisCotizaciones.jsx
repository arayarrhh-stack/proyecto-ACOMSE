import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { coloresEstado, estadoDesdeBackend } from "../../utils/estados";
import { listarSolicitudes, listarOfertas, descargarPdfOferta, descargarPdfSolicitud } from "../../services/solicitudes";
import OfertaCliente from "../../components/cliente/OfertaCliente";

const POR_PAGINA = 6;

function adaptarSolicitud(s) {
  const estado = estadoDesdeBackend[s.estado] ?? s.estado;
  return {
    id: s.id,
    folio: s.folio,
    fecha: new Date(s.creado_en).toLocaleDateString("es-CL"),
    estado,
    observaciones: s.observaciones,
    direccion: s.direccion_despacho,
    documento: !String(estado).toLowerCase().includes("proveedor"),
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
  return [p.talla && `Talla ${p.talla}`, p.color].filter(Boolean).join(" \u00b7 ");
}

async function descargar(cot) {
  try {
    await descargarPdfSolicitud(cot.id, cot.folio);
  } catch (e) {
    alert(e.message || "No se pudo descargar el PDF de la solicitud.");
  }
}

function MisCotizaciones() {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [pagina, setPagina] = useState(1);
  const [folioActivo, setFolioActivo] = useState(null);

  function cargar() {
    return Promise.all([listarSolicitudes(), listarOfertas()])
      .then(([solicitudes, ofertas]) => {
        const porFolio = {};
        for (const o of ofertas) {
          if (!porFolio[o.solicitud_folio]) porFolio[o.solicitud_folio] = o;
        }
        setCotizaciones(
          solicitudes.map((s) => ({
            ...adaptarSolicitud(s),
            oferta: porFolio[s.folio] ?? null,
          }))
        );
      })
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }

  useEffect(() => {
    cargar();
  }, []);

  useEffect(() => {
    if (!folioActivo) return;
    function manejarEsc(e) {
      if (e.key === "Escape") setFolioActivo(null);
    }
    window.addEventListener("keydown", manejarEsc);
    return () => window.removeEventListener("keydown", manejarEsc);
  }, [folioActivo]);

  const totalPaginas = Math.max(1, Math.ceil(cotizaciones.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * POR_PAGINA;
  const visibles = cotizaciones.slice(inicio, inicio + POR_PAGINA);
  const cotSeleccionada = cotizaciones.find((c) => c.folio === folioActivo) || null;

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0b192c]">Mis cotizaciones</h1>
          {!cargando && !error && cotizaciones.length > 0 && (
            <p className="text-xs text-slate-500 mt-1">
              Mostrando {inicio + 1}?{Math.min(inicio + POR_PAGINA, cotizaciones.length)} de{" "}
              {cotizaciones.length} solicitudes
            </p>
          )}
        </div>

      </div>

      {cargando ? (
        <p className="text-slate-500">Cargando...</p>
      ) : error ? (
        <p className="text-red-700">{error}</p>
      ) : cotizaciones.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <p className="text-slate-500 mb-4">A{"\u00fa"}n no has enviado cotizaciones.</p>
          <Link
            to="/catalogo"
            className="inline-block bg-[#facc15] hover:bg-yellow-300 text-[#0b192c] text-sm font-bold px-5 py-2.5 rounded-xl transition"
          >
            Ir al cat{"\u00e1"}logo
          </Link>
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibles.map((cot) => {
              const totalUnidades = cot.productos.reduce(
                (acc, p) => acc + (p.cantidad || 1),
                0
              );
              return (
                <div
                  key={cot.folio}
                  onClick={() => setFolioActivo(cot.folio)}
                  className="bg-white border border-slate-200 hover:border-[#0b192c] rounded-2xl shadow-sm hover:shadow-md p-4 flex flex-col justify-between gap-4 cursor-pointer transition"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-extrabold text-sm text-[#0b192c]">
                          Folio {cot.folio}
                        </p>
                        <p className="text-xs text-slate-500">{cot.fecha}</p>
                      </div>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${
                          coloresEstado[cot.estado] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {cot.estado}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-2.5">
                      <p>
                        <span className="font-semibold text-slate-700">
                          {cot.productos.length}
                        </span>{" "}
                        {cot.productos.length === 1 ? "producto" : "productos"} (
                        {totalUnidades} {totalUnidades === 1 ? "unidad" : "unidades"})
                      </p>
                      {cot.productos[0] && (
                        <p className="text-slate-500 truncate">
                          {cot.productos[0].nombre}
                          {cot.productos.length > 1
                            ? ` +${cot.productos.length - 1} m\u00e1s`
                            : ""}
                        </p>
                      )}
                    </div>

                    {cot.oferta && (
                      <span className="inline-block text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full">
                        Oferta disponible
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFolioActivo(cot.folio);
                      }}
                      className="flex-1 border border-slate-300 hover:border-[#0b192c] hover:bg-[#0b192c] hover:text-[#facc15] text-[#0b192c] text-xs font-bold py-2 rounded-xl transition"
                    >
                      Ver detalle
                    </button>
                    {cot.documento && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          descargar(cot);
                        }}
                        className="border border-slate-300 hover:border-[#0b192c] text-[#0b192c] text-xs font-bold px-2.5 py-2 rounded-xl transition whitespace-nowrap"
                        title="Descargar PDF de la solicitud"
                      >
                        PDF
                      </button>
                    )}
                    {cot.oferta && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          descargarPdfOferta(cot.oferta.id, cot.oferta.folio);
                        }}
                        className="bg-[#facc15] hover:bg-yellow-300 text-[#0b192c] text-xs font-bold px-2.5 py-2 rounded-xl transition whitespace-nowrap"
                        title="Descargar PDF de la oferta"
                      >
                        Oferta
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {totalPaginas > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                disabled={paginaActual === 1}
                className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 text-[#0b192c] hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Anterior
              </button>
              {Array.from({ length: totalPaginas }, (_, idx) => idx + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPagina(num)}
                  className={`w-8 h-8 text-xs font-bold rounded-lg transition ${
                    num === paginaActual
                      ? "bg-[#0b192c] text-[#facc15]"
                      : "border border-slate-300 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                disabled={paginaActual === totalPaginas}
                className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 text-[#0b192c] hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      )}

      {cotSeleccionada && (
        <div
          className="fixed inset-0 z-50 bg-[#0b192c]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setFolioActivo(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-xl font-extrabold text-[#0b192c]">
                  Folio {cotSeleccionada.folio}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enviada el {cotSeleccionada.fecha}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap ${
                    coloresEstado[cotSeleccionada.estado] ||
                    "bg-slate-100 text-slate-700"
                  }`}
                >
                  {cotSeleccionada.estado}
                </span>
                <button
                  type="button"
                  onClick={() => setFolioActivo(null)}
                  className="text-slate-400 hover:text-slate-700 text-lg font-bold px-2 py-0.5 rounded-lg hover:bg-slate-100 transition"
                  aria-label="Cerrar detalle"
                >
                  X
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
                Productos solicitados
              </h3>
              <ul className="text-sm text-slate-700 divide-y divide-slate-100 border border-slate-200 rounded-xl px-3">
                {cotSeleccionada.productos.map((p) => (
                  <li key={p.id} className="py-2.5 flex justify-between gap-3">
                    <span>
                      <span className="font-medium text-slate-800">{p.nombre}</span>
                      {describirVariante(p) && (
                        <span className="block text-xs text-slate-400">
                          {describirVariante(p)}
                        </span>
                      )}
                    </span>
                    <span className="font-bold text-[#0b192c] whitespace-nowrap">
                      x{p.cantidad}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {cotSeleccionada.direccion && (
              <div className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <span className="font-bold text-slate-700">
                  Direcci{"\u00f3"}n de despacho:
                </span>{" "}
                {cotSeleccionada.direccion}
              </div>
            )}

            {cotSeleccionada.observaciones && (
              <div className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <span className="font-bold text-slate-700">Observaciones:</span>{" "}
                {cotSeleccionada.observaciones}
              </div>
            )}

            {cotSeleccionada.oferta && (
              <OfertaCliente
                oferta={cotSeleccionada.oferta}
                estado={cotSeleccionada.estado}
                onRespondida={cargar}
              />
            )}

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
              {cotSeleccionada.documento && (
                <button
                  type="button"
                  onClick={() => descargar(cotSeleccionada)}
                  className="text-xs font-bold text-[#0b192c] border border-[#0b192c] px-4 py-2 rounded-xl hover:bg-slate-50 transition"
                >
                  Descargar solicitud (PDF)
                </button>
              )}
              <button
                type="button"
                onClick={() => setFolioActivo(null)}
                className="bg-[#0b192c] hover:bg-slate-800 text-[#facc15] text-xs font-bold px-5 py-2 rounded-xl transition"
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

export default MisCotizaciones;
