import { leerVistosAdmin, marcarVistoAdmin } from "../../utils/adminVistos";
import { listarTransportistas } from "../../services/catalogo";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarPedidos, emitirOrdenCompra, registrarDespacho } from "../../services/solicitudes";
import LineaTiempoPedido, { etiquetaPedido } from "../../components/cliente/LineaTiempoPedido";

const POR_PAGINA = 6;

function pesos(valor) {
  return `$${Math.round(Number(valor)).toLocaleString("es-CL")}`;
}

function fecha(iso) {
  if (!iso) return "—";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}-${m}-${a}`;
}

function Dato({ etiqueta, valor }) {
  return (
    <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
      <p className="text-[11px] text-slate-500">{etiqueta}</p>
      <p className="text-sm font-semibold text-slate-800 break-words">{valor || "—"}</p>
    </div>
  );
}

function etiquetaAccionAdmin(pedido) {
  if (pedido.estado === "aceptado") return "Emitir OC al proveedor";
  if (pedido.estado === "comprado_proveedor") return "Registrar despacho";
  if (pedido.estado === "despachado") return "Confirmar entrega";
  return null;
}

function AccionesAdmin({ pedido, onListo }) {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState({
    direccion_despacho: pedido.direccion_despacho_cliente || "",
  });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [transportistas, setTransportistas] = useState([]);

  const emitiendoOC = pedido.estado === "aceptado";
  const yaDespachado = Boolean(pedido.despacho);
  const hoy = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  useEffect(() => {
    setAbierto(false);
    setError("");
  }, [pedido.id, pedido.estado]);

  useEffect(() => {
    if (abierto && !emitiendoOC && !yaDespachado) {
      listarTransportistas({ activos: true }).then(setTransportistas).catch(() => {});
    }
  }, [abierto, emitiendoOC, yaDespachado]);

  if (!["aceptado", "comprado_proveedor", "despachado"].includes(pedido.estado)) return null;

  const campo = (n) => ({
    value: datos[n] ?? "",
    onChange: (e) => setDatos({ ...datos, [n]: e.target.value }),
  });
  const clase =
    "w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#facc15]";

  function abrir() {
    const d = pedido.despacho;
    setDatos(
      d && !emitiendoOC
        ? {
            transportista: d.transportista,
            numero_seguimiento: d.numero_seguimiento,
            fecha_estimada: d.fecha_estimada ?? "",
            fecha_entrega: d.fecha_entrega ?? "",
            nombre_receptor: d.nombre_receptor ?? "",
          }
        : { direccion_despacho: pedido.direccion_despacho_cliente || "" }
    );
    setError("");
    setAbierto(true);
  }

  async function enviar(e) {
    e.preventDefault();
    setError("");
    if (!emitiendoOC && !yaDespachado && datos.fecha_estimada && datos.fecha_estimada < hoy) {
      return setError("La fecha de entrega estimada no puede ser anterior a hoy.");
    }
    if (!emitiendoOC && yaDespachado && datos.fecha_entrega && datos.fecha_entrega < hoy) {
      return setError("La fecha de entrega no puede ser anterior a hoy.");
    }

    if (emitiendoOC) {
      if (!String(datos.proveedor_nombre ?? "").trim()) {
        return setError("Indica el nombre del proveedor.");
      }
      if (!String(datos.direccion_despacho ?? "").trim()) {
        return setError("Indica la dirección de despacho.");
      }
    } else if (!yaDespachado) {
      if (!String(datos.transportista ?? "").trim()) {
        return setError("Indica la empresa transportista.");
      }
      if (!String(datos.numero_seguimiento ?? "").trim()) {
        return setError("Indica el número de seguimiento.");
      }
    } else {
      if (!String(datos.fecha_entrega ?? "").trim()) {
        return setError("Indica la fecha real de entrega.");
      }
      if (!String(datos.nombre_receptor ?? "").trim()) {
        return setError("Indica el nombre de quién recibió el pedido.");
      }
    }

    setEnviando(true);
    try {
      if (emitiendoOC) await emitirOrdenCompra(pedido.id, datos);
      else await registrarDespacho(pedido.id, datos);
      setAbierto(false);
      onListo();
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  if (!abierto) {
    return (
      <div className="flex justify-end border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={abrir}
          className="bg-[#0b192c] text-[#facc15] text-xs font-bold px-4 py-2 rounded-xl hover:bg-slate-800 transition"
        >
          {etiquetaAccionAdmin(pedido)}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} noValidate className="border-t border-slate-200 pt-3 space-y-3">
      <p className="text-sm font-bold text-[#0b192c]">
        {emitiendoOC
          ? "Orden de compra al proveedor"
          : yaDespachado
          ? "Confirmar entrega"
          : "Registrar despacho"}
      </p>
      {emitiendoOC ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <input className={clase} placeholder="Proveedor" maxLength={20} {...campo("proveedor_nombre")} />
          <input
            className={clase}
            placeholder="Dirección de despacho"
            maxLength={120}
            {...campo("direccion_despacho")}
          />
        </div>
      ) : !yaDespachado ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <select className={clase} {...campo("transportista")}>
            <option value="">Selecciona transportista...</option>
            {transportistas.map((t) => (
              <option key={t.id} value={t.nombre}>
                {t.nombre}
              </option>
            ))}
          </select>
          <input
            type="text"
            inputMode="numeric"
            maxLength={20}
            className={clase}
            placeholder="N° de seguimiento"
            value={datos.numero_seguimiento ?? ""}
            onChange={(e) =>
              setDatos((d) => ({
                ...d,
                numero_seguimiento: e.target.value.replace(/\D/g, "").slice(0, 20),
              }))
            }
          />
          <label className="text-xs text-slate-500">
            Entrega estimada
            <input type="date" min={hoy} className={clase} {...campo("fecha_estimada")} />
          </label>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <p className="text-xs text-slate-500 sm:col-span-2">
            Despachado por{" "}
            <span className="font-semibold text-slate-700">{datos.transportista}</span> ·
            Seguimiento:{" "}
            <span className="font-semibold text-slate-700">{datos.numero_seguimiento}</span>
          </p>
          <label className="text-xs text-slate-500">
            Fecha de entrega
            <input type="date" min={hoy} className={clase} {...campo("fecha_entrega")} />
          </label>
          <input
            className={`${clase} self-end`}
            placeholder="Quién recibió"
            {...campo("nombre_receptor")}
          />
        </div>
      )}
      {error && <p className="text-xs font-semibold text-red-700">{error}</p>}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setAbierto(false)}
          className="text-xs font-bold px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={enviando}
          className="bg-[#0b192c] text-[#facc15] text-xs font-bold px-4 py-2 rounded-xl hover:bg-slate-800 disabled:opacity-50"
        >
          {enviando ? "Guardando..." : "Guardar"}
        </button>
      </div>
    </form>
  );
}

function Pedidos({ admin = false }) {
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [orden, setOrden] = useState("recientes");
  const [pagina, setPagina] = useState(1);
  const [pedidoActivoId, setPedidoActivoId] = useState(null);
  const [vistosPed, setVistosPed] = useState(() => leerVistosAdmin().pedidos);
  const abrirPedido = (id) => {
    if (admin) {
      const v = marcarVistoAdmin("pedidos", id);
      setVistosPed(v.pedidos);
    }
    setPedidoActivoId(id);
  };

  function cargar() {
    return listarPedidos()
      .then(setPedidos)
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }

  useEffect(() => {
    cargar();
    const intervalo = setInterval(() => {
      if (document.hidden) return;
      listarPedidos().then(setPedidos).catch(() => {});
    }, 5000);
    return () => clearInterval(intervalo);
  }, []);

  useEffect(() => {
    if (!pedidoActivoId) return;
    function manejarEsc(e) {
      if (e.key === "Escape") setPedidoActivoId(null);
    }
    window.addEventListener("keydown", manejarEsc);
    return () => window.removeEventListener("keydown", manejarEsc);
  }, [pedidoActivoId]);

  const pedidosOrdenados = [...pedidos].sort((a, b) => {
    const fechaA = new Date(a.creado_en).getTime() || 0;
    const fechaB = new Date(b.creado_en).getTime() || 0;
    return orden === "recientes" ? fechaB - fechaA : fechaA - fechaB;
  });

  const totalPaginas = Math.max(1, Math.ceil(pedidosOrdenados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * POR_PAGINA;
  const pedidosPagina = pedidosOrdenados.slice(inicio, inicio + POR_PAGINA);
  const pedidoActivo = pedidos.find((item) => item.id === pedidoActivoId) || null;

  function cambiarPagina(nueva) {
    setPagina(nueva);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0b192c]">
            {admin ? "Pedidos" : "Mis pedidos"}
          </h1>
          {!cargando && !error && pedidosOrdenados.length > 0 && (
            <p className="text-xs text-slate-500 mt-1">
              Mostrando {inicio + 1}–{Math.min(inicio + POR_PAGINA, pedidosOrdenados.length)} de{" "}
              {pedidosOrdenados.length} pedidos
            </p>
          )}
        </div>

        {!cargando && !error && pedidos.length > 0 && (
          <div className="flex items-center gap-2">
            <label htmlFor="orden-pedidos" className="text-xs font-semibold text-slate-600">
              Ordenar:
            </label>
            <select
              id="orden-pedidos"
              value={orden}
              onChange={(e) => {
                setOrden(e.target.value);
                setPagina(1);
              }}
              className="border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-semibold bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#facc15]"
            >
              <option value="recientes">Más recientes primero</option>
              <option value="antiguas">Más antiguos primero</option>
            </select>
          </div>
        )}
      </div>

      {cargando && <p className="text-slate-500">Cargando pedidos...</p>}
      {error && (
        <p className="text-red-700 bg-red-50 border border-red-200 rounded-xl p-3 text-sm mb-4">
          {error}
        </p>
      )}

      {!cargando && !error && pedidos.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <p className="text-slate-500 text-sm mb-4">
            {admin
              ? "Aún no hay pedidos: se crean cuando un cliente acepta una oferta."
              : "Aún no tienes pedidos. Se crean cuando aceptas una oferta."}
          </p>
          {!admin && (
            <Link
              to="/cliente/mis-cotizaciones"
              className="inline-block bg-[#0b192c] text-[#facc15] text-xs font-bold px-4 py-2 rounded-xl hover:bg-slate-800 transition"
            >
              Ver mis cotizaciones
            </Link>
          )}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {pedidosPagina.map((p) => {
          const accionLabel = admin ? etiquetaAccionAdmin(p) : null;
          const estPed = String(p.estado || "").toLowerCase();
          const esNuevoPed = admin && estPed && estPed !== "entregado" && estPed !== "cancelado" && !vistosPed.includes(String(p.id));
          return (
            <div
              key={p.id}
              onClick={() => abrirPedido(p.id)}
              className={`${esNuevoPed ? "bg-amber-50/40 border-2 border-[#facc15] hover:border-amber-500" : "bg-white border border-slate-200 hover:border-[#0b192c]"} border   rounded-2xl shadow-sm hover:shadow-md p-4 flex flex-col justify-between gap-4 cursor-pointer transition`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-extrabold text-sm text-[#0b192c] truncate">
                      Pedido {p.folio}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {fecha(p.creado_en)}
                      {p.cotizacion_folio ? ` · Oferta ${p.cotizacion_folio}` : ""}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-[#0b192c] whitespace-nowrap">
                    {esNuevoPed && <span className="mr-1.5 text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#facc15] text-[#0b192c]">Nuevo</span>}{etiquetaPedido(p.estado, admin)}
                  </span>
                </div>

                <LineaTiempoPedido estado={p.estado} admin={admin} />

                <div className="grid grid-cols-2 gap-2 text-xs border-t border-slate-100 pt-2.5">
                  <div>
                    <p className="text-slate-400 text-[11px]">Total neto</p>
                    <p className="font-bold text-[#0b192c]">{pesos(p.venta_total_neta)}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-[11px]">OC Cliente</p>
                    <p className="font-semibold text-slate-700 truncate">
                      {p.oc_cliente_numero || "—"}
                    </p>
                  </div>
                  {admin && (
                    <>
                      <div>
                        <p className="text-slate-400 text-[11px]">Costo neto</p>
                        <p className="font-semibold text-slate-700">
                          {pesos(p.costo_total_neto)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400 text-[11px]">Margen neto</p>
                        <p className="font-semibold text-emerald-700">
                          {pesos(p.margen_real_neto)}
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {p.despacho?.transportista && (
                  <p className="text-[11px] text-slate-500 truncate">
                    Transporte: <span className="font-semibold text-slate-700">{p.despacho.transportista}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    abrirPedido(p.id);
                  }}
                  className="flex-1 border border-slate-300 hover:border-[#0b192c] hover:bg-[#0b192c] hover:text-[#facc15] text-[#0b192c] text-xs font-bold py-2 rounded-xl transition"
                >
                  Ver detalle
                </button>
                {accionLabel && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      abrirPedido(p.id);
                    }}
                    className="bg-[#0b192c] hover:bg-slate-800 text-[#facc15] text-xs font-bold px-3 py-2 rounded-xl transition whitespace-nowrap"
                  >
                    Gestionar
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

      {pedidoActivo && (
        <div
          className="fixed inset-0 z-50 bg-[#0b192c]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPedidoActivoId(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-xl font-extrabold text-[#0b192c]">
                  Pedido {pedidoActivo.folio}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {fecha(pedidoActivo.creado_en)}
                  {pedidoActivo.cotizacion_folio
                    ? ` · Oferta ${pedidoActivo.cotizacion_folio}`
                    : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-[#0b192c] whitespace-nowrap">
                  {etiquetaPedido(pedidoActivo.estado, admin)}
                </span>
                <button
                  type="button"
                  onClick={() => setPedidoActivoId(null)}
                  className="text-slate-400 hover:text-slate-700 text-sm font-bold px-2.5 py-1 rounded-lg hover:bg-slate-100 transition"
                  aria-label="Cerrar detalle del pedido"
                >
                  ✕
                </button>
              </div>
            </div>

            <LineaTiempoPedido estado={pedidoActivo.estado} admin={admin} />

            <div className="grid gap-3 sm:grid-cols-3 border-t border-slate-200 pt-4">
              <Dato etiqueta="Orden de compra" valor={pedidoActivo.oc_cliente_numero} />
              <Dato etiqueta="Total neto" valor={pesos(pedidoActivo.venta_total_neta)} />
              {admin && (
                <Dato etiqueta="Costo neto" valor={pesos(pedidoActivo.costo_total_neto)} />
              )}
              {admin && (
                <Dato
                  etiqueta="Margen real (neto)"
                  valor={pesos(pedidoActivo.margen_real_neto)}
                />
              )}
            </div>

            {pedidoActivo.despacho && (
              <div className="grid gap-3 sm:grid-cols-3 border-t border-slate-200 pt-4">
                <Dato etiqueta="Transportista" valor={pedidoActivo.despacho.transportista} />
                <Dato
                  etiqueta="N° de seguimiento"
                  valor={pedidoActivo.despacho.numero_seguimiento}
                />
                <Dato
                  etiqueta="Entrega estimada"
                  valor={fecha(pedidoActivo.despacho.fecha_estimada)}
                />
                {pedidoActivo.despacho.fecha_entrega && (
                  <Dato
                    etiqueta="Entregado el"
                    valor={fecha(pedidoActivo.despacho.fecha_entrega)}
                  />
                )}
                {pedidoActivo.despacho.nombre_receptor && (
                  <Dato
                    etiqueta="Recibió"
                    valor={pedidoActivo.despacho.nombre_receptor}
                  />
                )}
              </div>
            )}

            {admin && <AccionesAdmin pedido={pedidoActivo} onListo={cargar} />}

            <div className="flex justify-end border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setPedidoActivoId(null)}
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

export default Pedidos;
