import ProductoCard from "../components/ProductoCard";


const productosDePrueba = [
  { id: 1, nombre: "Guantes dieléctricos clase 0", categoria: "Protección de manos" },
  { id: 2, nombre: "Pértiga de maniobra", categoria: "Herramientas aisladas" },
  { id: 3, nombre: "Casco con aislación", categoria: "Protección de cabeza" },
];

function Catalogo() {
  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-slate-800 mb-6">Catálogo Técnico</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {productosDePrueba.map((producto) => (
          <ProductoCard key={producto.id} producto={producto} />
        ))}
      </div>
    </div>
  );
}

export default Catalogo;

