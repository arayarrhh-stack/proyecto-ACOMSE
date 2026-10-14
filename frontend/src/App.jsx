import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CotizacionProvider } from "./context/CotizacionContext";
import Navbar from "./components/Navbar";
import Catalogo from "./pages/Catalogo";
import Login from "./pages/Login";
import Registro from "./pages/Registro";
import NuevoProducto from "./pages/NuevoProducto";
import Cotizacion from "./pages/Cotizacion";
import MisCotizaciones from "./pages/MisCotizaciones";
import AdminCotizaciones from "./pages/AdminCotizaciones";

function App() {
  return (
    <BrowserRouter>
      <CotizacionProvider>
        <Navbar />
        <Routes>
          <Route path="/" element={<Catalogo />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/admin/productos/nuevo" element={<NuevoProducto />} />
          <Route path="/cotizacion" element={<Cotizacion />} />
          <Route path="/mis-cotizaciones" element={<MisCotizaciones />} />
          <Route path="/admin/cotizaciones" element={<AdminCotizaciones />} />
        </Routes>
      </CotizacionProvider>
    </BrowserRouter>
  );
}

export default App;