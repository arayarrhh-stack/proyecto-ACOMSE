import { useState } from "react";
import ProductoCard from "../components/ProductoCard";
import { productosDePrueba } from "../data/productos";



// El informe pide 24 productos por página. Con pocos productos de prueba
// usamos 6 para poder ver la paginación; se cambia a 24 al conectar el backend.
const POR_PAGINA = 6;

function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function Catalogo() {
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState("Todas");
  const [pagina, setPagina] = useState(1);

  const categorias = ["Todas", ...new Set(productosDePrueba.map((p) => p.categoria))];

  const filtrados = productosDePrueba.filter((p) => {
    const texto = normalizar(busqueda.trim());
    const coincideTexto =
      texto === "" ||
      normalizar(p.nombre).includes(texto) ||
      normalizar(p.codigo).includes(texto);
    const coincideCategoria = categoria === "Todas" || p.categoria === categoria;
    return coincideTexto && coincideCategoria;
  });

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = filtrados.slice(
    (paginaActual - 1) * POR_PAGINA,
    paginaActual * POR_PAGINA
  );

  function cambiarBusqueda(valor) {
    setBusqueda(valor);
    setPagina(1);
  }

  function cambiarCategoria(valor) {
    setCategoria(valor);
    setPagina(1);
  }

  function irAPagina(numero) {
    setPagina(numero);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-slate-800 mb-6">Catálogo Técnico</h1>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="text"
          value={busqueda}
          onChange={(e) => cambiarBusqueda(e.target.value)}
          placeholder="Buscar por nombre o código..."
          className="w-full sm:max-w-md border border-slate-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={categoria}
          onChange={(e) => cambiarCategoria(e.target.value)}
          className="w-full sm:w-64 border border-slate-300 rounded-md px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label="Filtrar por categoría"
        >
          {categorias.map((c) => (
            <option key={c} value={c}>
              {c === "Todas" ? "Todas las categorías" : c}
            </option>
          ))}
        </select>
      </div>

      {visibles.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 items-start">
            {visibles.map((producto) => (
              <ProductoCard key={producto.id} producto={producto} />
            ))}
          </div>

          {totalPaginas > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4 text-sm">
              <button
                onClick={() => irAPagina(paginaActual - 1)}
                disabled={paginaActual === 1}
                className="px-4 py-2 border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Anterior
              </button>
              <span className="text-slate-600">
                Página {paginaActual} de {totalPaginas}
              </span>
              <button
                onClick={() => irAPagina(paginaActual + 1)}
                disabled={paginaActual === totalPaginas}
                className="px-4 py-2 border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg shadow p-6 max-w-xl">
          <p className="font-semibold text-slate-800 mb-1">
            No encontramos productos con esa búsqueda.
          </p>
          <p className="text-sm text-slate-500">
            Prueba con otro nombre o código, o cambia la categoría. Si no lo
            encuentras, el asistente de orientación o el contacto de ACOMSE
            pueden ayudarte.
          </p>
        </div>
      )}
    </div>
  );
}

export default Catalogo;