import { useState } from "react";
import ProductoCard from "../components/ProductoCard";

const productosDePrueba = [
  {
    id: 1,
    nombre: "Guantes dieléctricos clase 0",
    imagen: "https://placehold.co/400x300?text=Guantes",
    ficha: "https://placehold.co/600x800?text=Ficha+Guantes",
    tallas: ["8", "9", "10", "11"],
    colores: ["Rojo", "Negro"],
  },
  {
    id: 2,
    nombre: "Pértiga de maniobra",
    imagen: "https://placehold.co/400x300?text=Pertiga",
    ficha: "https://placehold.co/600x800?text=Ficha+Pertiga",
    tallas: [],
    colores: [],
  },
  {
    id: 3,
    nombre: "Casco con aislación",
    imagen: "https://placehold.co/400x300?text=Casco",
    ficha: "https://placehold.co/600x800?text=Ficha+Casco",
    tallas: [],
    colores: ["Blanco", "Amarillo"],
  },
];

function Catalogo() {
  const [busqueda, setBusqueda] = useState("");

  const productosFiltrados = productosDePrueba.filter((p) =>
    p.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-slate-800 mb-6">
        Catálogo Técnico
      </h1>

      <input
        type="text"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        placeholder="Buscar producto..."
        className="w-full max-w-md border border-slate-300 rounded-md px-3 py-2 mb-6 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 items-start">
        {productosFiltrados.map((producto) => (
          <ProductoCard key={producto.id} producto={producto} />
        ))}
      </div>

      {productosFiltrados.length === 0 && (
        <p className="text-slate-500">No se encontraron productos.</p>
      )}
    </div>
  );
}

export default Catalogo;