import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarSolicitudes, listarPedidos } from "../../services/solicitudes";
import { listarProductos, leerProductosLocales } from "../../services/catalogo";
import { listarMensajes } from "../../services/mensajes";
import { estadoDesdeBackend, coloresEstado } from "../../utils/estados";

function TarjetaKpi({ titulo, valor, detalle, onClick, destacado = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left w-full cursor-pointer bg-white border rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-[#facc15] transition flex flex-col justify-between ${
        destacado ? "border-[#facc15] ring-1 ring-[#facc15]/40" : "border-slate-200"
      }`}
    >
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
        {titulo}
      </p>
      <p className="text-3xl font-black text-[#0b192c] my-2">{valor}</p>
      <p className="text-xs text-slate-500">{detalle}</p>
    </button>
  );
}

function SelectorPeriodo({ valor, onChange }) {
  return (
    <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200">
      <button
        type="button"
        onClick={() => onChange("semanal")}
        className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
          valor === "semanal"
            ? "bg-[#0b192c] text-[#facc15] shadow-sm"
            : "text-slate-600 hover:text-[#0b192c]"
        }`}
      >
        Semanal
      </button>
      <button
        type="button"
        onClick={() => onChange("mensual")}
        className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
          valor === "mensual"
            ? "bg-[#0b192c] text-[#facc15] shadow-sm"
            : "text-slate-600 hover:text-[#0b192c]"
        }`}
      >
        Mensual
      </button>
    </div>
  );
}

function obtenerGananciaPedido(p) {
  const margen = Number(p.margen_real_neto);
  if (Number.isFinite(margen) && margen > 0) return margen;
  const venta = Number(p.venta_total_neta ?? p.total ?? 0);
  const costo = Number(p.costo_total_neto ?? 0);
  if (venta > 0) return Math.max(0, venta - costo);
  return 0;
}

function obtenerFechaPedido(p) {
  return new Date(p.creado_en || p.fecha_creacion || p.actualizado_en);
}

function formatoCLP(valor) {
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(Math.round(valor || 0));
}

function formatoCortoCLP(valor) {
  if (valor >= 1000000) return `$${(valor / 1000000).toFixed(1)}M`;
  if (valor >= 1000) return `$${Math.round(valor / 1000)}k`;
  return `$${Math.round(valor)}`;
}

export default function DashboardAdmin() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [totalProductos, setTotalProductos] = useState(() => leerProductosLocales().length);
  const [productosLista, setProductosLista] = useState(() => leerProductosLocales());
  const [mensajesLista, setMensajesLista] = useState([]);
  const [mensajesNoLeidos, setMensajesNoLeidos] = useState(0);
  const [modalActivo, setModalActivo] = useState(null);

  const [periodoProductos, setPeriodoProductos] = useState("semanal");
  const [fechaProductos, setFechaProductos] = useState(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  });
  const [periodoGanancias, setPeriodoGanancias] = useState("semanal");
  const [fechaGanancias, setFechaGanancias] = useState(() => new Date().toISOString().slice(0, 10));
  const [paginaSolicitudes, setPaginaSolicitudes] = useState(1);
  const [segmentoHover, setSegmentoHover] = useState(null);

  useEffect(() => {
    listarSolicitudes()
      .then((sols) => setSolicitudes(Array.isArray(sols) ? sols : []))
      .catch(() => {});

    listarPedidos()
      .then((peds) => setPedidos(Array.isArray(peds) ? peds : []))
      .catch(() => {});

    listarProductos({ pagina: 1 })
      .then((prods) => {
        const lista = prods.productos || prods.results || (Array.isArray(prods) ? prods : leerProductosLocales());
        setProductosLista(lista);
        setTotalProductos(prods.total ?? lista.length);
      })
      .catch(() => {});

    listarMensajes()
      .then((ms) => {
        const arr = Array.isArray(ms) ? ms : [];
        setMensajesLista(arr);
        setMensajesNoLeidos(arr.filter((m) => !m.leido).length);
      })
      .catch(() => {});
  }, []);

  const pendientes = solicitudes.filter(
    (s) => s.estado === "recibida" || s.estado === "Recibida"
  ).length;

  const POR_PAGINA_SOL = 5;
  const totalPaginasSol = Math.max(1, Math.ceil(solicitudes.length / POR_PAGINA_SOL));
  const paginaActualSol = Math.min(paginaSolicitudes, totalPaginasSol);
  const ultimasSolicitudes = solicitudes.slice(
    (paginaActualSol - 1) * POR_PAGINA_SOL,
    paginaActualSol * POR_PAGINA_SOL
  );

  // RF 006: cotizaciones solicitadas en los últimos 30 días, por día
  const DIAS = 30;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const porDia = Array.from({ length: DIAS }, (_, i) => {
    const fecha = new Date(hoy);
    fecha.setDate(hoy.getDate() - (DIAS - 1 - i));
    return { fecha, cantidad: 0 };
  });
  solicitudes.forEach((s) => {
    const creada = new Date(s.creado_en);
    if (Number.isNaN(creada.getTime())) return;
    creada.setHours(0, 0, 0, 0);
    const indice = DIAS - 1 - Math.round((hoy - creada) / 86400000);
    if (indice >= 0 && indice < DIAS) porDia[indice].cantidad += 1;
  });
  const total30 = porDia.reduce((suma, d) => suma + d.cantidad, 0);
  const maximo30 = Math.max(1, ...porDia.map((d) => d.cantidad));
  const formatoDia = (f) => f.toLocaleDateString("es-CL", { day: "2-digit", month: "short" });

  // Cotizaciones aceptadas (base para ventas y ganancias)
  const aceptadas = solicitudes.filter(
    (s) => s.estado === "aceptada" || s.estado === "Aceptada"
  );

  // 1. Productos más vendidos (Top 4, día pico y participación en torta)
  const COLORES_TOP4 = ["#facc15", "#0b192c", "#2563eb", "#10b981"];
  const conteoProductos = {};
  const fechaPorSolicitud = new Map();
  pedidos.forEach((ped) => {
    const sid = ped.solicitud_id ?? ped.solicitud?.id ?? ped.solicitud;
    const fPed = obtenerFechaPedido(ped);
    if (sid != null && !Number.isNaN(fPed.getTime())) {
      fechaPorSolicitud.set(String(sid), fPed);
    }
  });

  aceptadas.forEach((s) => {
    const creada =
      fechaPorSolicitud.get(String(s.id)) ||
      new Date(s.fecha_aceptacion || s.actualizado_en || s.creado_en);
    const fechaValida = !Number.isNaN(creada.getTime());
    const claveDia = fechaValida ? creada.toISOString().slice(0, 10) : "sin-fecha";
    const etiquetaDia = fechaValida ? formatoDia(creada) : "Sin fecha";
    const items = s.items || s.lineas || s.detalles || [];
    items.forEach((it) => {
      const nombre = it.producto_nombre || it.producto?.nombre || it.nombre || "Producto sin nombre";
      const codigo = it.producto_codigo || it.producto?.codigo || it.codigo || "";
      const clave = codigo || nombre;
      const cant = Number(it.cantidad) || 1;
      if (!conteoProductos[clave]) {
        conteoProductos[clave] = { nombre, codigo, vendidas: 0, ultimaFecha: null, porDia: {} };
      }
      conteoProductos[clave].vendidas += cant;
      if (!conteoProductos[clave].porDia[claveDia]) {
        conteoProductos[clave].porDia[claveDia] = { etiqueta: etiquetaDia, unidades: 0 };
      }
      conteoProductos[clave].porDia[claveDia].unidades += cant;
      if (fechaValida) {
        if (!conteoProductos[clave].ultimaFecha || creada > conteoProductos[clave].ultimaFecha) {
          conteoProductos[clave].ultimaFecha = creada;
        }
      }
    });
  });

  const todosProductos = Object.values(conteoProductos)
    .filter((x) => x.vendidas > 0)
    .sort((a, b) => b.vendidas - a.vendidas);

  const totalGlobalUnidades = Math.max(1, todosProductos.reduce((acc, x) => acc + x.vendidas, 0));

  const topVendidos = todosProductos.slice(0, 4).map((prod, idx) => {
    const dias = Object.values(prod.porDia);
    const pico = dias.sort((a, b) => b.unidades - a.unidades)[0] || { etiqueta: "-", unidades: 0 };
    return {
      ...prod,
      color: COLORES_TOP4[idx % COLORES_TOP4.length],
      diaPico: pico.etiqueta,
      unidadesPico: pico.unidades,
      porcentaje: Math.round((prod.vendidas / totalGlobalUnidades) * 100),
    };
  });

  const maxVendidos = Math.max(1, ...topVendidos.map((x) => x.vendidas));
  const maxPicoDia = Math.max(1, ...topVendidos.map((x) => x.unidadesPico));

  const sumaTop4 = topVendidos.reduce((acc, x) => acc + x.vendidas, 0);
  const otrosUnidades = Math.max(0, totalGlobalUnidades - sumaTop4);
  const pctTop4Total = Math.round((sumaTop4 / totalGlobalUnidades) * 100);

  let acumuladoGrados = 0;
  const segmentosTorta = [
    ...topVendidos.map((p) => ({
      etiqueta: p.codigo || p.nombre,
      nombre: p.nombre,
      valor: p.vendidas,
      pct: p.porcentaje,
      color: p.color,
    })),
    ...(otrosUnidades > 0
      ? [{ etiqueta: "Otros", nombre: "Otros productos", valor: otrosUnidades, pct: Math.max(0, 100 - pctTop4Total), color: "#cbd5e1" }]
      : []),
  ];
  const paradasGradiente = segmentosTorta.map((seg) => {
    const inicio = acumuladoGrados;
    const grados = (seg.valor / totalGlobalUnidades) * 360;
    acumuladoGrados += grados;
    return `${seg.color} ${inicio.toFixed(1)}deg ${acumuladoGrados.toFixed(1)}deg`;
  });
  const estiloTorta = paradasGradiente.length
    ? { background: `conic-gradient(${paradasGradiente.join(", ")})` }
    : { background: "#e2e8f0" };

  // 2. Gráfico de ganancias (Diario / Semanal / Mensual según fechaGanancias)
  const [anioGan, mesGan, diaGan] = fechaGanancias.split("-").map(Number);
  const fechaRefGan = new Date(anioGan, (mesGan || 1) - 1, diaGan || 1);
  fechaRefGan.setHours(0, 0, 0, 0);

  let textoRangoGan = "";
  let barrasGanancias = [];
  if (periodoGanancias === "diario") {
    textoRangoGan = `Ingresos del ${formatoDia(fechaRefGan)}`;
    barrasGanancias = [
      {
        clave: fechaGanancias,
        etiqueta: formatoDia(fechaRefGan),
        detalle: formatoDia(fechaRefGan),
        monto: 0,
      },
    ];
    pedidos.forEach((ped) => {
      const creada = obtenerFechaPedido(ped);
      if (Number.isNaN(creada.getTime())) return;
      creada.setHours(0, 0, 0, 0);
      if (creada.getTime() === fechaRefGan.getTime()) {
        barrasGanancias[0].monto += obtenerGananciaPedido(ped);
      }
    });
  } else if (periodoGanancias === "semanal") {
    const iniSem = new Date(fechaRefGan);
    iniSem.setDate(fechaRefGan.getDate() - 6);
    textoRangoGan = `Ingresos del ${formatoDia(iniSem)} al ${formatoDia(fechaRefGan)} (7 días)`;
    barrasGanancias = Array.from({ length: 7 }, (_, i) => {
      const fecha = new Date(fechaRefGan);
      fecha.setDate(fechaRefGan.getDate() - (6 - i));
      const etiqueta = fecha.toLocaleDateString("es-CL", { weekday: "short" }).replace(".", "");
      return {
        clave: fecha.toISOString().slice(0, 10),
        etiqueta: etiqueta.charAt(0).toUpperCase() + etiqueta.slice(1),
        detalle: formatoDia(fecha),
        monto: 0,
      };
    });
    pedidos.forEach((ped) => {
      const creada = obtenerFechaPedido(ped);
      if (Number.isNaN(creada.getTime())) return;
      creada.setHours(0, 0, 0, 0);
      const indice = 6 - Math.round((fechaRefGan - creada) / 86400000);
      if (indice >= 0 && indice < 7) {
        barrasGanancias[indice].monto += obtenerGananciaPedido(ped);
      }
    });
  } else {
    const mesNombreGan = fechaRefGan.toLocaleDateString("es-CL", { month: "short", year: "numeric" }).replace(".", "");
    textoRangoGan = `Últimos 6 meses (${mesNombreGan})`;
    barrasGanancias = Array.from({ length: 6 }, (_, i) => {
      const fecha = new Date(fechaRefGan.getFullYear(), fechaRefGan.getMonth() - (5 - i), 1);
      const etiqueta = fecha.toLocaleDateString("es-CL", { month: "short" }).replace(".", "");
      return {
        anio: fecha.getFullYear(),
        mes: fecha.getMonth(),
        clave: `${fecha.getFullYear()}-${fecha.getMonth()}`,
        etiqueta: etiqueta.charAt(0).toUpperCase() + etiqueta.slice(1),
        detalle: fecha.toLocaleDateString("es-CL", { month: "long", year: "numeric" }),
        monto: 0,
      };
    });
    pedidos.forEach((ped) => {
      const creada = obtenerFechaPedido(ped);
      if (Number.isNaN(creada.getTime())) return;
      const barra = barrasGanancias.find(
        (b) => b.anio === creada.getFullYear() && b.mes === creada.getMonth()
      );
      if (barra) barra.monto += obtenerGananciaPedido(ped);
    });
  }
  const totalGanancias = barrasGanancias.reduce((acc, b) => acc + b.monto, 0);
  const clavesPeriodoGan = new Set(barrasGanancias.map((b) => b.clave));
  const pedidosEnPeriodo = pedidos.filter((ped) => {
    const creada = obtenerFechaPedido(ped);
    if (Number.isNaN(creada.getTime())) return false;
    if (periodoGanancias === "mensual") {
      return clavesPeriodoGan.has(`${creada.getFullYear()}-${creada.getMonth()}`);
    }
    const c = new Date(creada);
    c.setHours(0, 0, 0, 0);
    return clavesPeriodoGan.has(c.toISOString().slice(0, 10));
  });

  const clientePorSolicitud = new Map();
  solicitudes.forEach((s) => {
    const nom =
      s.empresa_nombre ||
      s.cliente?.empresa?.razon_social ||
      s.cliente?.razon_social ||
      s.razon_social ||
      s.cliente_nombre ||
      s.cliente?.first_name ||
      s.cliente?.contacto ||
      s.contacto ||
      s.cliente_correo;
    if (s.id != null && nom) clientePorSolicitud.set(String(s.id), String(nom).trim());
  });

  const ingresosPorCliente = {};
  pedidosEnPeriodo.forEach((ped) => {
    const sid =
      ped.solicitud_id ??
      ped.solicitud?.id ??
      ped.solicitud ??
      ped.cotizacion?.solicitud_id ??
      ped.cotizacion?.solicitud?.id ??
      ped.cotizacion?.solicitud;
    const solMatch = sid != null ? solicitudes.find((s) => String(s.id) === String(sid)) : null;
    const nombreCli = String(
      ped.empresa_nombre ||
      ped.cotizacion?.solicitud?.cliente?.empresa?.razon_social ||
      ped.cliente?.empresa?.razon_social ||
      ped.cliente?.razon_social ||
      solMatch?.empresa_nombre ||
      (sid != null ? clientePorSolicitud.get(String(sid)) : null) ||
      ped.cliente_nombre ||
      ped.cotizacion?.solicitud?.cliente?.first_name ||
      ped.cliente?.first_name ||
      ped.cliente?.contacto ||
      ped.solicitud?.cliente_nombre ||
      ped.cliente_correo ||
      ped.cotizacion?.solicitud?.cliente?.email ||
      "Empresa no registrada"
    ).trim();
    const monto = obtenerGananciaPedido(ped);
    if (!ingresosPorCliente[nombreCli]) {
      ingresosPorCliente[nombreCli] = { nombre: nombreCli, monto: 0, pedidos: 0 };
    }
    ingresosPorCliente[nombreCli].monto += monto;
    ingresosPorCliente[nombreCli].pedidos += 1;
  });

  const topClientesGanancia = Object.values(ingresosPorCliente)
    .filter((c) => c.monto > 0)
    .sort((a, b) => b.monto - a.monto)
    .slice(0, 4);
  const maxClienteGanancia = Math.max(1, ...topClientesGanancia.map((c) => c.monto));
  const ventasCerradasPeriodo = pedidosEnPeriodo.length;
  const ticketPromedio =
    ventasCerradasPeriodo > 0 ? Math.round(totalGanancias / ventasCerradasPeriodo) : 0;
  const mejorBarra = barrasGanancias.reduce(
    (best, b) => (b.monto > (best?.monto || 0) ? b : best),
    null
  );
  const maxGanancia = Math.max(1, ...barrasGanancias.map((b) => b.monto));

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b192c]">
          Resumen de Administración
        </h1>
        <div className="h-1 w-14 bg-[#facc15] mt-1 rounded"></div>
      </div>

      {/* 6 Tarjetas de métricas instantáneas */}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
        <TarjetaKpi
          titulo="Solicitudes Totales"
          valor={solicitudes.length}
          detalle="Ver resumen"
          onClick={() => setModalActivo("solicitudes")}
        />
        <TarjetaKpi
          titulo="Pendientes"
          valor={pendientes}
          detalle="En estado Recibida"
          onClick={() => setModalActivo("pendientes")}
        />
        <TarjetaKpi
          titulo="Últimos 30 días"
          valor={total30}
          detalle="Cotizaciones solicitadas"
          onClick={() => setModalActivo("ultimos30")}
        />
        <TarjetaKpi
          titulo="Pedidos Activos"
          valor={pedidos.length}
          detalle="Órdenes aceptadas"
          onClick={() => setModalActivo("pedidos")}
        />
        <TarjetaKpi
          titulo="Productos"
          valor={totalProductos}
          detalle="Ver resumen"
          onClick={() => setModalActivo("productos")}
        />
        <TarjetaKpi
          titulo="Consultas"
          valor={mensajesNoLeidos}
          detalle="Mensajes sin leer"
          onClick={() => setModalActivo("consultas")}
          destacado={mensajesNoLeidos > 0}
        />
      </div>

      {/* RF 006: resumen visual de los últimos 30 días */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="font-extrabold text-[#0b192c] text-base">
            Cotizaciones solicitadas en los últimos 30 días
          </h2>
          <p className="text-xs text-slate-500">
            <span className="font-black text-[#0b192c] text-lg">{total30}</span> en total
          </p>
        </div>
        {total30 === 0 ? (
          <p className="text-sm text-slate-500">
            Aún no hay solicitudes en este período.
          </p>
        ) : (
          <>
            <div className="flex items-end gap-1 h-36 pt-5">
              {porDia.map((d, i) => (
                <div
                  key={i}
                  className="flex-1 flex flex-col items-center justify-end h-full"
                  title={`${formatoDia(d.fecha)}: ${d.cantidad}`}
                >
                  {d.cantidad > 0 && (
                    <span className="text-[11px] font-bold text-[#0b192c] leading-none mb-1">
                      {d.cantidad}
                    </span>
                  )}
                  <div
                    className={`w-full rounded-t ${
                      d.cantidad > 0 ? "bg-[#facc15]" : "bg-slate-100"
                    }`}
                    style={{ height: `${d.cantidad > 0 ? Math.max(10, (d.cantidad / maximo30) * 100) : 4}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[11px] text-slate-400 mt-2">
              <span>{formatoDia(porDia[0].fecha)}</span>
              <span>Hoy</span>
            </div>
          </>
        )}
      </section>

      {/* Productos más vendidos + Gráfico de ganancias (2 columnas) */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Productos más vendidos */}
        <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-extrabold text-[#0b192c] text-base">
                Productos más vendidos
              </h2>
              <p className="text-xs text-slate-500">
                Top 4 en cotizaciones aceptadas
              </p>
            </div>
            <Link
              to="/admin/productos"
              className="inline-flex items-center gap-1 bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 text-[11px] font-semibold px-3 py-1.5 rounded-full shadow-sm transition"
            >
              Destacar →
            </Link>
          </div>

          {topVendidos.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8">
              <p className="text-sm text-slate-500 text-center">
                No hay ventas cerradas todavía.
              </p>
            </div>
          ) : (
            <>
              {/* Lista Top 4 */}
              <div className="space-y-3">
                {topVendidos.map((prod, idx) => (
                  <div key={prod.codigo || prod.nombre} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-bold text-[#0b192c] truncate flex items-center gap-1.5">
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: prod.color }}
                        />
                        <span className="text-slate-400 font-extrabold">#{idx + 1}</span>
                        <span className="truncate">{prod.nombre}</span>
                        {prod.codigo && (
                          <span className="font-normal text-slate-400 shrink-0">
                            ({prod.codigo})
                          </span>
                        )}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-semibold text-slate-500">
                          {prod.porcentaje}%
                        </span>
                        <span className="font-extrabold text-[#0b192c]">
                          {prod.vendidas} unid.
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.max(8, (prod.vendidas / maxVendidos) * 100)}%`,
                          backgroundColor: prod.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Gráfico de barras (día que más vendió) + Gráfico de torta (%) */}
              <div className="grid gap-4 sm:grid-cols-2 pt-4 border-t border-slate-100">
                {/* Barras: Día pico por producto */}
                <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-3.5 flex flex-col justify-between">
                  <div className="mb-2">
                    <p className="text-xs font-extrabold text-[#0b192c]">
                      Día de mayor venta
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Pico diario por producto
                    </p>
                  </div>
                  <div>
                    <div className="flex items-end gap-2 h-24 pt-4">
                      {topVendidos.map((prod) => (
                        <div
                          key={prod.codigo || prod.nombre}
                          className="flex-1 flex flex-col items-center justify-end h-full"
                          title={`${prod.nombre}: ${prod.unidadesPico} unid. el ${prod.diaPico}`}
                        >
                          <span className="text-[10px] font-bold text-[#0b192c] leading-none mb-1">
                            {prod.unidadesPico}u
                          </span>
                          <div
                            className="w-full max-w-[30px] rounded-t-md transition-all"
                            style={{
                              height: `${Math.max(18, (prod.unidadesPico / maxPicoDia) * 100)}%`,
                              backgroundColor: prod.color,
                            }}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2 mt-2 pt-1.5 border-t border-slate-200/70">
                      {topVendidos.map((prod, idx) => (
                        <div key={prod.codigo || prod.nombre} className="flex-1 text-center leading-tight">
                          <div className="text-[10px] font-semibold text-slate-600 whitespace-nowrap">
                            {prod.diaPico}
                          </div>
                          <div className="text-[9px] font-bold text-slate-400">
                            #{idx + 1}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Torta: Porcentaje generado por el Top 4 */}
                <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-3.5 flex flex-col justify-between">
                  <div className="mb-2">
                    <p className="text-xs font-extrabold text-[#0b192c]">
                      Participación Top 4
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {pctTop4Total}% del total vendido
                    </p>
                  </div>
                  <div className="relative flex items-center gap-3 my-auto">
                    {segmentoHover && (
                      <div
                        className="pointer-events-none absolute -top-2 left-0 z-20 -translate-y-full bg-[#0b192c] text-white text-[11px] px-2.5 py-1.5 rounded-lg shadow-lg border border-slate-700 max-w-[230px]"
                      >
                        <p className="font-extrabold text-[#facc15] truncate">
                          {segmentoHover.nombre || segmentoHover.etiqueta}
                        </p>
                        <p className="text-slate-200 mt-0.5">
                          {segmentoHover.etiqueta} &middot; <strong className="text-white">{segmentoHover.pct}%</strong> ({segmentoHover.valor} unid.)
                        </p>
                      </div>
                    )}
                    {totalGlobalUnidades <= 0 || segmentosTorta.length === 0 ? (
                      <div className="w-24 h-24 rounded-full shrink-0 bg-slate-200 border border-white" />
                    ) : (
                      <svg
                        viewBox="0 0 100 100"
                        className="w-24 h-24 shrink-0 drop-shadow-xs overflow-visible"
                        onMouseLeave={() => setSegmentoHover(null)}
                        aria-label={`Participaci?n Top 4: ${pctTop4Total}% del total vendido`}
                      >
                        {(() => {
                          let anguloActual = -90;
                          const cx = 50, cy = 50, r = 46;
                          const rad = (deg) => (deg * Math.PI) / 180;
                          return segmentosTorta.map((seg) => {
                            const frac = seg.valor / totalGlobalUnidades;
                            const anguloFin = anguloActual + frac * 360;
                            const activo = segmentoHover?.etiqueta === seg.etiqueta;
                            const esCirculoCompleto = frac >= 0.999;

                            let d;
                            if (esCirculoCompleto) {
                              d = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
                            } else {
                              const x1 = cx + r * Math.cos(rad(anguloActual));
                              const y1 = cy + r * Math.sin(rad(anguloActual));
                              const x2 = cx + r * Math.cos(rad(anguloFin));
                              const y2 = cy + r * Math.sin(rad(anguloFin));
                              const largeArc = frac > 0.5 ? 1 : 0;
                              d = `M ${cx} ${cy} L ${x1.toFixed(3)} ${y1.toFixed(3)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(3)} ${y2.toFixed(3)} Z`;
                            }
                            anguloActual = anguloFin;

                            return (
                              <path
                                key={seg.etiqueta}
                                d={d}
                                fill={seg.color}
                                stroke="#ffffff"
                                strokeWidth="1.5"
                                className="cursor-pointer transition-transform duration-150"
                                style={{
                                  transform: activo ? "scale(1.05)" : "scale(1)",
                                  transformOrigin: "50px 50px",
                                  opacity: segmentoHover && !activo ? 0.72 : 1,
                                }}
                                onMouseEnter={() => setSegmentoHover(seg)}
                              >
                                <title>{`${seg.nombre || seg.etiqueta} (${seg.etiqueta}): ${seg.pct}% (${seg.valor} unid.)`}</title>
                              </path>
                            );
                          });
                        })()}
                      </svg>
                    )}
                    <div className="space-y-1.5 min-w-0 flex-1">
                      {segmentosTorta.map((seg) => {
                        const activo = segmentoHover?.etiqueta === seg.etiqueta;
                        return (
                          <div
                            key={seg.etiqueta}
                            onMouseEnter={() => setSegmentoHover(seg)}
                            onMouseLeave={() => setSegmentoHover(null)}
                            className={`flex items-center justify-between gap-1.5 text-[11px] rounded px-1 -mx-1 cursor-pointer transition ${
                              activo ? "bg-slate-200/70" : ""
                            }`}
                          >
                            <span className="flex items-center gap-1.5 truncate text-slate-700">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: seg.color }}
                              />
                              <span className="truncate" title={seg.nombre || seg.etiqueta}>
                                {seg.etiqueta}
                              </span>
                            </span>
                            <span className="font-bold text-[#0b192c] shrink-0">
                              {seg.pct}%
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Gráfico de ganancias */}
        <section className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="font-extrabold text-[#0b192c] text-base">
                Ganancias
              </h2>
              <p className="text-xs text-slate-500">
                {textoRangoGan}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200">
                {[
                  { id: "diario", label: "Día" },
                  { id: "semanal", label: "Semana" },
                  { id: "mensual", label: "Mes" },
                ].map((op) => (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => setPeriodoGanancias(op.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                      periodoGanancias === op.id
                        ? "bg-[#0b192c] text-[#facc15] shadow-sm"
                        : "text-slate-600 hover:text-[#0b192c]"
                    }`}
                  >
                    {op.label}
                  </button>
                ))}
              </div>
              <input
                type="date"
                value={fechaGanancias}
                onChange={(e) => e.target.value && setFechaGanancias(e.target.value)}
                className="text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-full px-2.5 py-1 focus:outline-none focus:border-[#0b192c]"
                title="Seleccionar fecha de referencia"
              />
            </div>
          </div>

          <div className="mb-2">
            <span className="text-2xl font-black text-[#0b192c]">
              {formatoCLP(totalGanancias)}
            </span>
            <span className="ml-2 text-xs text-slate-500">
              total del período
            </span>
          </div>

          {totalGanancias === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8">
              <p className="text-sm text-slate-500 text-center">
                Aún no hay ingresos registrados en este período.
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-end">
              <div className="flex items-end gap-2.5 h-28 pt-4">
                {barrasGanancias.map((b) => (
                  <div
                    key={b.clave}
                    className="flex-1 flex flex-col items-center justify-end h-full"
                    title={`${b.detalle}: ${formatoCLP(b.monto)}`}
                  >
                    {b.monto > 0 && (
                      <span className="text-[10px] font-bold text-[#0b192c] leading-none mb-1.5">
                        {formatoCortoCLP(b.monto)}
                      </span>
                    )}
                    <div
                      className={`w-full max-w-[42px] rounded-t-lg transition-all ${
                        b.monto > 0 ? "bg-[#0b192c] hover:bg-[#1e3a5f]" : "bg-slate-100"
                      }`}
                      style={{
                        height: `${b.monto > 0 ? Math.max(10, (b.monto / maxGanancia) * 100) : 4}%`,
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex gap-2.5 mt-2 pt-2 border-t border-slate-100">
                {barrasGanancias.map((b) => (
                  <span
                    key={b.clave}
                    className="flex-1 text-center text-[11px] font-medium text-slate-500 truncate"
                  >
                    {b.etiqueta}
                  </span>
                ))}
              </div>
            </div>
          )}
        
          {/* Detalle de ganancias: Top clientes + Resumen financiero */}
          <div className="grid gap-4 sm:grid-cols-2 pt-4 mt-4 border-t border-slate-100">
            <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-3.5 flex flex-col">
              <div className="mb-2.5">
                <p className="text-xs font-extrabold text-[#0b192c]">
                  Ingresos por cliente
                </p>
                <p className="text-[11px] text-slate-500">
                  Clientes con más compras
                </p>
              </div>
              {topClientesGanancia.length === 0 ? (
                <p className="text-[11px] text-slate-400 py-3">
                  Sin ventas registradas en este período.
                </p>
              ) : (
                <div className="space-y-2">
                  {topClientesGanancia.map((cli) => {
                    const pct = totalGanancias > 0 ? Math.round((cli.monto / totalGanancias) * 100) : 0;
                    return (
                      <div key={cli.nombre} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[#0b192c] truncate">
                            {cli.nombre}
                          </span>
                          <span className="font-extrabold text-[#0b192c] shrink-0">
                            {formatoCortoCLP(cli.monto)}{" "}
                            <span className="font-normal text-slate-400">({pct}%)</span>
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0b192c] rounded-full"
                            style={{ width: `${Math.max(10, (cli.monto / maxClienteGanancia) * 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-3.5 flex flex-col justify-between">
              <div className="mb-2.5">
                <p className="text-xs font-extrabold text-[#0b192c]">
                  Resumen del período
                </p>
                <p className="text-[11px] text-slate-500">
                  Indicadores de cierre
                </p>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between bg-white border border-slate-100 rounded-lg px-2.5 py-1.5">
                  <span className="text-slate-500">Ventas cerradas</span>
                  <span className="font-extrabold text-[#0b192c]">{ventasCerradasPeriodo}</span>
                </div>
                <div className="flex items-center justify-between bg-white border border-slate-100 rounded-lg px-2.5 py-1.5">
                  <span className="text-slate-500">Ticket promedio</span>
                  <span className="font-extrabold text-[#0b192c]">{formatoCLP(ticketPromedio)}</span>
                </div>
                <div className="flex items-center justify-between bg-white border border-slate-100 rounded-lg px-2.5 py-1.5">
                  <span className="text-slate-500">Mejor registro</span>
                  <span className="font-extrabold text-[#0b192c]">
                    {mejorBarra && mejorBarra.monto > 0
                      ? `${mejorBarra.etiqueta} (${formatoCortoCLP(mejorBarra.monto)})`
                      : "-"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Tabla de últimas solicitudes */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-extrabold text-[#0b192c] text-base">
            Últimas solicitudes recibidas
          </h2>
          <Link
            to="/admin/cotizaciones"
            className="text-xs font-bold text-blue-700 hover:underline"
          >
            Ver todas
          </Link>
        </div>

        {ultimasSolicitudes.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            Aún no hay solicitudes registradas en el sistema.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-3">Folio</th>
                  <th className="px-6 py-3">Cliente / Empresa</th>
                  <th className="px-6 py-3">Canal</th>
                  <th className="px-6 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ultimasSolicitudes.map((s) => {
                  const estadoLegible = estadoDesdeBackend[s.estado] ?? s.estado;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3 font-bold text-[#0b192c]">{s.folio}</td>
                      <td className="px-6 py-3 text-slate-700">
                        {s.cliente_nombre || s.cliente_correo}
                        {s.empresa_nombre && (
                          <span className="block text-xs text-slate-400">
                            {s.empresa_nombre}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3 capitalize text-slate-600">
                        {s.canal_origen || "portal"}
                      </td>
                      <td className="px-6 py-3">
                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                            coloresEstado[estadoLegible] || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {estadoLegible}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span>
                Página <strong className="text-[#0b192c]">{paginaActualSol}</strong> de{" "}
                <strong className="text-[#0b192c]">{totalPaginasSol}</strong> ({solicitudes.length} en total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={paginaActualSol <= 1}
                  onClick={() => setPaginaSolicitudes((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded-lg border border-slate-200 bg-white font-semibold hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={paginaActualSol >= totalPaginasSol}
                  onClick={() => setPaginaSolicitudes((p) => Math.min(totalPaginasSol, p + 1))}
                  className="px-3 py-1 rounded-lg border border-slate-200 bg-white font-semibold hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Siguiente
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Modal resumen modular para las 6 tarjetas KPI */}
      {modalActivo && (() => {
        const limite30 = new Date(hoy);
        limite30.setDate(hoy.getDate() - 29);

        const listasPendientes = solicitudes.filter(
          (s) => s.estado === "recibida" || s.estado === "Recibida"
        );
        const listasUltimos30 = solicitudes.filter((s) => {
          const f = new Date(s.creado_en);
          if (Number.isNaN(f.getTime())) return false;
          f.setHours(0, 0, 0, 0);
          return f >= limite30;
        });
        const mensajesSinLeer = mensajesLista.filter((m) => !m.leido);

        const configs = {
          solicitudes: {
            titulo: "Resumen de Solicitudes Totales",
            subtitulo: `${solicitudes.length} solicitud(es) registradas en el sistema`,
            ruta: "/admin/cotizaciones",
            textoLink: "Ir a Cotizaciones",
            items: solicitudes,
            vacio: "No hay solicitudes registradas.",
            renderItem: (s) => {
              const est = estadoDesdeBackend[s.estado] ?? s.estado;
              return (
                <div key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0b192c] truncate">
                      {s.folio} · {s.cliente_nombre || s.cliente_correo}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {s.empresa_nombre || "Cliente particular"} · Canal: {s.canal_origen || "portal"}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${coloresEstado[est] || "bg-slate-100 text-slate-700"}`}>
                    {est}
                  </span>
                </div>
              );
            },
          },
          pendientes: {
            titulo: "Solicitudes Pendientes (Recibida)",
            subtitulo: `${listasPendientes.length} solicitud(es) esperando cotización`,
            ruta: "/admin/cotizaciones",
            textoLink: "Gestionar en Cotizaciones",
            items: listasPendientes,
            vacio: "No hay solicitudes pendientes en estado Recibida.",
            renderItem: (s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0b192c] truncate">
                    {s.folio} · {s.cliente_nombre || s.cliente_correo}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {s.empresa_nombre || "Cliente particular"} · {s.creado_en ? new Date(s.creado_en).toLocaleDateString("es-CL") : ""}
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 shrink-0">
                  Recibida
                </span>
              </div>
            ),
          },
          ultimos30: {
            titulo: "Cotizaciones de los Últimos 30 Días",
            subtitulo: `${listasUltimos30.length} solicitud(es) en el período`,
            ruta: "/admin/cotizaciones",
            textoLink: "Ver todas las Cotizaciones",
            items: listasUltimos30,
            vacio: "No hay cotizaciones registradas en los últimos 30 días.",
            renderItem: (s) => {
              const est = estadoDesdeBackend[s.estado] ?? s.estado;
              return (
                <div key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0b192c] truncate">
                      {s.folio} · {s.cliente_nombre || s.cliente_correo}
                    </p>
                    <p className="text-xs text-slate-500">
                      {s.creado_en ? new Date(s.creado_en).toLocaleDateString("es-CL") : ""}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${coloresEstado[est] || "bg-slate-100 text-slate-700"}`}>
                    {est}
                  </span>
                </div>
              );
            },
          },
          pedidos: {
            titulo: "Resumen de Pedidos Activos",
            subtitulo: `${pedidos.length} orden(es) aceptadas`,
            ruta: "/admin/pedidos",
            textoLink: "Ir a Pedidos",
            items: pedidos,
            vacio: "Aún no hay pedidos activos.",
            renderItem: (ped) => (
              <div key={ped.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0b192c] truncate">
                    {ped.folio || `Pedido #${ped.id}`} {ped.oc_cliente_numero ? `· OC ${ped.oc_cliente_numero}` : ""}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {ped.cliente_nombre || ped.empresa_nombre || "Cliente"} · Estado: {ped.estado || "Activo"}
                  </p>
                </div>
                <span className="text-xs font-bold text-green-700 shrink-0">
                  {formatoCLP(ped.venta_total_neta ?? ped.total ?? 0)}
                </span>
              </div>
            ),
          },
          productos: {
            titulo: "Resumen del Catálogo de Productos",
            subtitulo: `${totalProductos} producto(s) registrados`,
            ruta: "/admin/productos",
            textoLink: "Ir a Productos",
            items: productosLista,
            vacio: "No hay productos registrados en el catálogo.",
            renderItem: (prod) => (
              <div key={prod.id || prod.codigo} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0b192c] truncate">
                    {prod.nombre}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    Código: {prod.codigo || "-"} · {prod.categoria_nombre || prod.categoria?.nombre || "Sin categoría"}
                  </p>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${prod.activo === false ? "bg-slate-100 text-slate-500" : "bg-emerald-100 text-emerald-700"}`}>
                  {prod.activo === false ? "Inactivo" : "Activo"}
                </span>
              </div>
            ),
          },
          consultas: {
            titulo: "Consultas y Mensajes Sin Leer",
            subtitulo: `${mensajesSinLeer.length} mensaje(s) pendientes de lectura`,
            ruta: "/admin/mensajes",
            textoLink: "Ir a Mensajes",
            items: mensajesSinLeer,
            vacio: "No tienes mensajes sin leer.",
            renderItem: (m) => (
              <div key={m.id} className="py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#0b192c] truncate">
                    {m.nombre || "Visitante"} <span className="font-normal text-slate-400">({m.correo})</span>
                  </p>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {m.creado_en ? new Date(m.creado_en).toLocaleDateString("es-CL") : ""}
                  </span>
                </div>
                <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{m.mensaje}</p>
              </div>
            ),
          },
        };

        const cfg = configs[modalActivo];
        if (!cfg) return null;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
            onClick={() => setModalActivo(null)}
          >
            <div
              className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-extrabold text-[#0b192c]">{cfg.titulo}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{cfg.subtitulo}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalActivo(null)}
                  className="text-slate-400 hover:text-slate-700 font-bold text-lg leading-none px-2 py-1 rounded-lg hover:bg-slate-100"
                  aria-label="Cerrar"
                >
                  ✕
                </button>
              </div>

              <div className="px-6 py-2 overflow-y-auto divide-y divide-slate-100 flex-1">
                {cfg.items.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">{cfg.vacio}</p>
                ) : (
                  cfg.items.slice(0, 15).map((item) => cfg.renderItem(item))
                )}
              </div>

              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setModalActivo(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition"
                >
                  Cerrar
                </button>
                <Link
                  to={cfg.ruta}
                  onClick={() => setModalActivo(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0b192c] text-[#facc15] hover:bg-[#162d4d] transition"
                >
                  {cfg.textoLink} →
                </Link>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
