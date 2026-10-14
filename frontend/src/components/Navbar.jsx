import { Link } from "react-router-dom";
import { useCotizacion } from "../context/CotizacionContext";

function Navbar() {
    const { totalProductos } = useCotizacion();
  return (
    <nav className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between">
      <Link to="/" className="text-xl font-bold text-blue-600">
        ACOMSE
      </Link>

      <div className="flex items-center gap-6 text-sm font-medium text-slate-600">
        <Link to="/" className="hover:text-blue-600 transition">
          Catálogo
        </Link>
        <Link to="/cotizacion" className="hover:text-blue-600 transition">
            Cotización ({totalProductos})
        </Link>
        <Link to="/mis-cotizaciones" className="hover:text-blue-600 transition">
            Mis cotizaciones
        </Link>
        <Link to="/admin/productos/nuevo" className="hover:text-blue-600 transition">
          Agregar producto
        </Link>
        <Link to="/admin/cotizaciones" className="hover:text-blue-600 transition">
            Solicitudes
        </Link>
        <Link to="/login" className="hover:text-blue-600 transition">
          Iniciar sesión
        </Link>
        <Link
          to="/registro"
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition"
        >
          Registrarse
        </Link>
      </div>
    </nav>
  );
}

export default Navbar;