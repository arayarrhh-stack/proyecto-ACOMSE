import { Link } from "react-router-dom";
import { coloresEstado } from "../utils/estados";

const cotizacionesDePrueba = [
  {
    folio: "COT-2026-00105",
    fecha: "10-10-2026",
    estado: "Recibida",
    observaciones: "",
    documento: false,
    productos: [{ nombre: "Pértiga de maniobra", talla: "", color: "", cantidad: 2 }],
  },
  {
    folio: "COT-2026-00101",
    fecha: "02-10-2026",
    estado: "Cotización enviada",
    observaciones: "Entrega en Antofagasta antes de fin de mes.",
    documento: true,
    productos: [
      { nombre: "Guantes dieléctricos clase 0", talla: "9", color: "Rojo", cantidad: 10 },
      { nombre: "Casco con aislación", talla: "", color: "Blanco", cantidad: 5 },
    ],
  },
  {
    folio: "COT-2026-00098",
    fecha: "21-09-2026",
    estado: "Aceptada",
    observaciones: "",
    documento: true,
    productos: [
      { nombre: "Careta facial para arco eléctrico", talla: "", color: "", cantidad: 3 },
    ],
  },
];

function describirVariante(p) {
  return [p.talla && `Talla ${p.talla}`, p.color].filter(Boolean).join(" · ");
}

function descargar(cot) {
  // Cuando exista el backend, aquí se descargará el PDF emitido por el servidor
  console.log("Descargar cotización:", cot.folio);
}

function MisCotizaciones() {
  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-3xl font-bold text-slate-800 mb-6">Mis cotizaciones</h1>

      {cotizacionesDePrueba.length === 0 ? (
        <div>
          <p className="text-slate-500 mb-4">Aún no has enviado cotizaciones.</p>
          <Link to="/" className="text-blue-600 font-medium hover:underline">
            Ir al catálogo
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {cotizacionesDePrueba.map((cot) => (
            <div
              key={cot.folio}
              className="bg-white border border-slate-200 rounded-lg shadow p-4"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <p className="font-semibold text-slate-800">Folio {cot.folio}</p>
                  <p className="text-sm text-slate-500">{cot.fecha}</p>
                </div>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap ${
                    coloresEstado[cot.estado] || "bg-slate-100 text-slate-700"
                  }`}
                >
                  {cot.estado}
                </span>
              </div>

              <ul className="text-sm text-slate-600 space-y-2 border-t border-slate-200 pt-3">
                {cot.productos.map((p) => (
                  <li
                    key={`${p.nombre}-${p.talla}-${p.color}`}
                    className="flex justify-between gap-3"
                  >
                    <span>
                      {p.nombre}
                      {describirVariante(p) && (
                        <span className="block text-xs text-slate-400">
                          {describirVariante(p)}
                        </span>
                      )}
                    </span>
                    <span className="font-medium">x{p.cantidad}</span>
                  </li>
                ))}
              </ul>

              {cot.observaciones && (
                <p className="mt-3 text-sm text-slate-500 border-t border-slate-200 pt-3">
                  <span className="font-medium text-slate-600">Observaciones:</span>{" "}
                  {cot.observaciones}
                </p>
              )}

              {cot.documento && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => descargar(cot)}
                    className="text-sm font-medium text-blue-600 border border-blue-600 px-4 py-2 rounded-md hover:bg-blue-50 transition"
                  >
                    Descargar cotización (PDF)
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MisCotizaciones;