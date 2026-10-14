import { useState } from "react";

const solicitudesDePrueba = [
  {
    id: 101,
    cliente: "Juan Pérez",
    empresa: "Eléctrica del Norte SpA",
    fecha: "02-10-2026",
    estado: "Pendiente",
    productos: [
      { nombre: "Guantes dieléctricos clase 0", cantidad: 10 },
      { nombre: "Casco con aislación", cantidad: 5 },
    ],
  },
  {
    id: 102,
    cliente: "María González",
    empresa: "Servicios Eléctricos Andes",
    fecha: "05-10-2026",
    estado: "Pendiente",
    productos: [{ nombre: "Pértiga de maniobra", cantidad: 2 }],
  },
  {
    id: 98,
    cliente: "Carlos Soto",
    empresa: "Minera Los Pinos",
    fecha: "21-09-2026",
    estado: "Respondida",
    productos: [{ nombre: "Guantes dieléctricos clase 0", cantidad: 20 }],
  },
];

const coloresEstado = {
  Pendiente: "bg-yellow-100 text-yellow-800",
  Respondida: "bg-green-100 text-green-800",
};

function AdminCotizaciones() {
  const [solicitudes, setSolicitudes] = useState(solicitudesDePrueba);
  const [filtro, setFiltro] = useState("Todas");

  function cambiarEstado(id, nuevoEstado) {
    // Cuando exista el backend, aquí se enviará el cambio al servidor
    setSolicitudes((actuales) =>
      actuales.map((s) => (s.id === id ? { ...s, estado: nuevoEstado } : s))
    );
  }

  const solicitudesFiltradas = solicitudes.filter(
    (s) => filtro === "Todas" || s.estado === filtro
  );

  return (
    <div className="p-8 max-w-4xl">
      <h1 className="text-3xl font-bold text-slate-800 mb-6">
        Solicitudes de cotización
      </h1>

      <div className="flex gap-2 mb-6">
        {["Todas", "Pendiente", "Respondida"].map((opcion) => (
          <button
            key={opcion}
            onClick={() => setFiltro(opcion)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition ${
              filtro === opcion
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-slate-600 border-slate-300 hover:bg-slate-100"
            }`}
          >
            {opcion}
          </button>
        ))}
      </div>

      {solicitudesFiltradas.length === 0 && (
        <p className="text-slate-500">No hay solicitudes en esta categoría.</p>
      )}

      <div className="space-y-4">
        {solicitudesFiltradas.map((sol) => (
          <div
            key={sol.id}
            className="bg-white border border-slate-200 rounded-lg shadow p-4"
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="font-semibold text-slate-800">
                  Cotización #{sol.id} · {sol.cliente}
                </p>
                <p className="text-sm text-slate-500">
                  {sol.empresa} · {sol.fecha}
                </p>
              </div>
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full ${
                  coloresEstado[sol.estado] || "bg-slate-100 text-slate-700"
                }`}
              >
                {sol.estado}
              </span>
            </div>

            <ul className="text-sm text-slate-600 space-y-1 border-t border-slate-200 pt-3">
              {sol.productos.map((p) => (
                <li key={p.nombre} className="flex justify-between">
                  <span>{p.nombre}</span>
                  <span className="font-medium">x{p.cantidad}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex justify-end">
              {sol.estado === "Pendiente" ? (
                <button
                  onClick={() => cambiarEstado(sol.id, "Respondida")}
                  className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-blue-700 transition"
                >
                  Marcar como respondida
                </button>
              ) : (
                <button
                  onClick={() => cambiarEstado(sol.id, "Pendiente")}
                  className="text-sm text-slate-500 hover:underline"
                >
                  Volver a pendiente
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AdminCotizaciones;