import { useState } from "react";
import { ESTADOS, coloresEstado } from "../utils/estados";
import { Link } from "react-router-dom";

const solicitudesDePrueba = [
  {
    folio: "COT-2026-00105",
    cliente: "María González",
    empresa: "",
    fecha: "10-10-2026",
    canal: "Portal",
    estado: "Recibida",
    observaciones: "",
    productos: [{ nombre: "Pértiga de maniobra", talla: "", color: "", cantidad: 2 }],
  },
  {
    folio: "COT-2026-00104",
    cliente: "Carlos Soto",
    empresa: "Minera Los Pinos",
    fecha: "08-10-2026",
    canal: "Teléfono",
    estado: "En cotización con proveedor",
    observaciones: "Requiere certificación de los guantes.",
    productos: [
      { nombre: "Guantes dieléctricos clase 2", talla: "10", color: "Negro", cantidad: 20 },
    ],
  },
  {
    folio: "COT-2026-00101",
    cliente: "Juan Pérez",
    empresa: "Eléctrica del Norte SpA",
    fecha: "02-10-2026",
    canal: "Portal",
    estado: "Cotización enviada",
    observaciones: "Entrega en Antofagasta antes de fin de mes.",
    productos: [
      { nombre: "Guantes dieléctricos clase 0", talla: "9", color: "Rojo", cantidad: 10 },
      { nombre: "Casco con aislación", talla: "", color: "Blanco", cantidad: 5 },
    ],
  },
];

// Por ahora solo se puede avanzar desde "Recibida". Los demás cambios
// llegarán al registrar la cotización del proveedor y la aceptación del cliente.
const SIGUIENTE_ESTADO = {
  Recibida: "En cotización con proveedor",
};

function describirVariante(p) {
  return [p.talla && `Talla ${p.talla}`, p.color].filter(Boolean).join(" · ");
}

function AdminCotizaciones() {
  const [solicitudes, setSolicitudes] = useState(solicitudesDePrueba);
  const [filtro, setFiltro] = useState("Todas");

  function avanzarEstado(folio) {
    // Cuando exista el backend, aquí se enviará el cambio al servidor
    setSolicitudes((actuales) =>
      actuales.map((s) =>
        s.folio === folio && SIGUIENTE_ESTADO[s.estado]
          ? { ...s, estado: SIGUIENTE_ESTADO[s.estado] }
          : s
      )
    );
  }

  const solicitudesFiltradas = solicitudes.filter(
    (s) => filtro === "Todas" || s.estado === filtro
  );

  return (
    <div className="p-8 max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <h1 className="text-3xl font-bold text-slate-800">Solicitudes de cotización</h1>
            <Link
                to="/admin/solicitudes/nueva"
                className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-blue-700 transition"
            >
                Registrar solicitud
            </Link>
        </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {["Todas", ...ESTADOS].map((opcion) => (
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
            key={sol.folio}
            className="bg-white border border-slate-200 rounded-lg shadow p-4"
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <p className="font-semibold text-slate-800">
                  Folio {sol.folio} · {sol.cliente}
                </p>
                <p className="text-sm text-slate-500">
                  {sol.empresa ? `${sol.empresa} · ` : ""}
                  {sol.fecha} · Canal: {sol.canal}
                </p>
              </div>
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap ${
                  coloresEstado[sol.estado] || "bg-slate-100 text-slate-700"
                }`}
              >
                {sol.estado}
              </span>
            </div>

            <ul className="text-sm text-slate-600 space-y-2 border-t border-slate-200 pt-3">
              {sol.productos.map((p) => (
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

            {sol.observaciones && (
              <p className="mt-3 text-sm text-slate-500 border-t border-slate-200 pt-3">
                <span className="font-medium text-slate-600">Observaciones:</span>{" "}
                {sol.observaciones}
              </p>
            )}

            {SIGUIENTE_ESTADO[sol.estado] && (
              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => avanzarEstado(sol.folio)}
                  className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-blue-700 transition"
                >
                  Iniciar cotización con proveedor
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default AdminCotizaciones;