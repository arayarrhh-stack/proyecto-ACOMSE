import { Link } from "react-router-dom";

const cotizacionesDePrueba = [
  {
    id: 101,
    fecha: "02-10-2026",
    estado: "Pendiente",
    productos: [
      { nombre: "Guantes dieléctricos clase 0", cantidad: 10 },
      { nombre: "Casco con aislación", cantidad: 5 },
    ],
  },
  {
    id: 98,
    fecha: "21-09-2026",
    estado: "Respondida",
    productos: [{ nombre: "Pértiga de maniobra", cantidad: 2 }],
  },
];

const coloresEstado = {
  Pendiente: "bg-yellow-100 text-yellow-800",
  Respondida: "bg-green-100 text-green-800",
};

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
              key={cot.id}
              className="bg-white border border-slate-200 rounded-lg shadow p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-semibold text-slate-800">
                    Cotización #{cot.id}
                  </p>
                  <p className="text-sm text-slate-500">{cot.fecha}</p>
                </div>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full ${
                    coloresEstado[cot.estado] || "bg-slate-100 text-slate-700"
                  }`}
                >
                  {cot.estado}
                </span>
              </div>

              <ul className="text-sm text-slate-600 space-y-1 border-t border-slate-200 pt-3">
                {cot.productos.map((p) => (
                  <li key={p.nombre} className="flex justify-between">
                    <span>{p.nombre}</span>
                    <span className="font-medium">x{p.cantidad}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MisCotizaciones;
