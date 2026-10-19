import { useState } from "react";
import { useCotizacion } from "../context/CotizacionContext";

const selector =
  "w-full border border-slate-300 rounded-md px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500";

function ProductoCard({ producto }) {
  const [abierto, setAbierto] = useState(false);
  const [talla, setTalla] = useState(producto.tallas?.[0] ?? "");
  const [color, setColor] = useState(producto.colores?.[0] ?? "");
  const [agregado, setAgregado] = useState(false);
  const { agregar } = useCotizacion();

  function handleAgregar() {
    agregar(producto, { talla, color });
    setAgregado(true);
    setTimeout(() => setAgregado(false), 1500);
  }

  const tieneTallas = producto.tallas?.length > 0;
  const tieneColores = producto.colores?.length > 0;

  return (
    <div className="rounded-lg shadow bg-white border border-slate-200 overflow-hidden">
      <img
        src={producto.imagen}
        alt={producto.nombre}
        className="w-full h-48 object-cover"
      />

      <div className="p-4">
        <h2 className="font-semibold text-lg text-slate-800">{producto.nombre}</h2>
        <p className="text-xs text-slate-500 mt-1">
          {producto.codigo} · {producto.categoria}
        </p>

        {(tieneTallas || tieneColores) && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {tieneTallas && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">Talla</label>
                <select
                  value={talla}
                  onChange={(e) => setTalla(e.target.value)}
                  className={selector}
                >
                  {producto.tallas.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {tieneColores && (
              <div>
                <label className="block text-xs text-slate-500 mb-1">Color</label>
                <select
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className={selector}
                >
                  {producto.colores.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        <button
          onClick={() => setAbierto(!abierto)}
          className="mt-3 w-full border border-blue-600 text-blue-600 font-medium py-2 rounded-md hover:bg-blue-50 transition"
        >
          {abierto ? "Ocultar detalles" : "Ver detalles"}
        </button>

        <button
          onClick={handleAgregar}
          className="mt-2 w-full bg-blue-600 text-white font-medium py-2 rounded-md hover:bg-blue-700 transition"
        >
          {agregado ? "Agregado ✓" : "Agregar a cotización"}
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