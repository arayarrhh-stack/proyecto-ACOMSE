import { Link } from "react-router-dom";
import { useCotizacion } from "../context/CotizacionContext";

function Cotizacion() {
  const { items, quitar, cambiarCantidad } = useCotizacion();

  function enviarSolicitud() {
    // Cuando exista el backend, aquí se enviará la solicitud
    console.log("Solicitud de cotización:", items);
  }

  if (items.length === 0) {
    return (
      <div className="p-8">
        <h1 className="text-3xl font-bold text-slate-800 mb-4">Mi cotización</h1>
        <p className="text-slate-500 mb-4">Aún no has agregado productos.</p>
        <Link to="/" className="text-blue-600 font-medium hover:underline">
          Ir al catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-3xl font-bold text-slate-800 mb-6">Mi cotización</h1>

      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-4 bg-white border border-slate-200 rounded-lg shadow p-3"
          >
            <img
              src={item.imagen}
              alt={item.nombre}
              className="w-20 h-20 object-cover rounded-md"
            />

            <p className="flex-1 font-semibold text-slate-800">{item.nombre}</p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => cambiarCantidad(item.id, item.cantidad - 1)}
                className="w-8 h-8 border border-slate-300 rounded-md hover:bg-slate-100"
              >
                -
              </button>
              <span className="w-6 text-center">{item.cantidad}</span>
              <button
                onClick={() => cambiarCantidad(item.id, item.cantidad + 1)}
                className="w-8 h-8 border border-slate-300 rounded-md hover:bg-slate-100"
              >
                +
              </button>
            </div>

            <button
              onClick={() => quitar(item.id)}
              className="text-sm text-red-600 hover:underline"
            >
              Quitar
            </button>
          </div>
        ))}
      </div>

      <button
        onClick={enviarSolicitud}
        className="mt-6 w-full bg-blue-600 text-white font-semibold py-2 rounded-md hover:bg-blue-700 transition"
      >
        Enviar solicitud de cotización
      </button>
    </div>
  );
}

export default Cotizacion;