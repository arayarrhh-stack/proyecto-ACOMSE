import { useState } from "react";
import { useCotizacion } from "../context/CotizacionContext";

function ProductoCard({ producto }) {
  const [abierto, setAbierto] = useState(false);
  const { agregar } = useCotizacion();

  return (
    <div className="rounded-lg shadow bg-white border border-slate-200 overflow-hidden">
      <img
        src={producto.imagen}
        alt={producto.nombre}
        className="w-full h-48 object-cover"
      />

      <div className="p-4">
        <h2 className="font-semibold text-lg text-slate-800">{producto.nombre}</h2>

        <button
          onClick={() => setAbierto(!abierto)}
          className="mt-3 w-full border border-blue-600 text-blue-600 font-medium py-2 rounded-md hover:bg-blue-50 transition"
        >
          {abierto ? "Ocultar detalles" : "Ver detalles"}
        </button>

        <button
          onClick={() => agregar(producto)}
          className="mt-2 w-full bg-blue-600 text-white font-medium py-2 rounded-md hover:bg-blue-700 transition"
        >
          Agregar a cotización
        </button>

        {abierto && (
          <div className="mt-4 border-t border-slate-200 pt-3">
            <img
              src={producto.ficha}
              alt={`Ficha técnica de ${producto.nombre}`}
              className="w-full rounded-md border border-slate-200"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default ProductoCard;