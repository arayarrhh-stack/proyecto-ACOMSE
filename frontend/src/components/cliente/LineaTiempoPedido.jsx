const PASOS = [
  { codigo: "aceptado", etiqueta: "Aceptado" },
  { codigo: "comprado_proveedor", etiqueta: "En proceso", etiquetaAdmin: "Comprado prov." },
  { codigo: "despachado", etiqueta: "Despachado" },
  { codigo: "entregado", etiqueta: "Entregado" },
];

// Si el backend entrega un estado posterior a la entrega, se muestra como entregado.
const ESTADOS_FINALES = ["pagado", "cerrado"];

function indiceActual(estado) {
  if (ESTADOS_FINALES.includes(estado)) return PASOS.length - 1;
  return Math.max(
    0,
    PASOS.findIndex((p) => p.codigo === estado)
  );
}

export default function LineaTiempoPedido({ estado, admin = false }) {
  const actual = indiceActual(estado);

  return (
    <ol className="flex items-start justify-between gap-0.5 text-xs w-full py-1" aria-label="Línea de tiempo del pedido">
      {PASOS.map((p, i) => {
        const esFinal = actual === PASOS.length - 1;
        const hecho = i < actual || (esFinal && i === actual);
        const esActual = i === actual && !esFinal;
        const tramoIzquierdoListo = i <= actual;
        const tramoDerechoListo = i < actual;
        const etiqueta = admin && p.etiquetaAdmin ? p.etiquetaAdmin : p.etiqueta;
        return (
          <li key={p.codigo} className="flex-1 flex flex-col items-center relative min-w-0">
            <div className="w-full flex items-center">
              <div
                className={`h-0.5 flex-1 transition ${
                  i === 0 ? "invisible" : tramoIzquierdoListo ? "bg-emerald-500" : "bg-slate-200"
                }`}
              />
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 transition ${
                  esActual
                    ? "bg-[#0b192c] text-[#facc15] ring-2 ring-[#facc15]/60"
                    : hecho
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                {hecho ? "✓" : i + 1}
              </span>
              <div
                className={`h-0.5 flex-1 transition ${
                  i === PASOS.length - 1
                    ? "invisible"
                    : tramoDerechoListo
                    ? "bg-emerald-500"
                    : "bg-slate-200"
                }`}
              />
            </div>
            <span
              className={`mt-1.5 text-[10px] sm:text-[11px] text-center leading-tight px-0.5 truncate max-w-full ${
                esActual
                  ? "font-bold text-[#0b192c]"
                  : hecho
                  ? "font-medium text-slate-700"
                  : "text-slate-400"
              }`}
              title={admin && p.codigo === "comprado_proveedor" ? "Comprado al proveedor" : etiqueta}
            >
              {etiqueta}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export const etiquetaPedido = (codigo, admin = false) => {
  if (ESTADOS_FINALES.includes(codigo)) return "Entregado";
  const paso = PASOS.find((p) => p.codigo === codigo);
  if (!paso) return codigo;
  return admin && paso.etiquetaAdmin ? paso.etiquetaAdmin : paso.etiqueta;
};
