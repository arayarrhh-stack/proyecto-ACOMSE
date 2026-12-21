import { useEffect, useState } from "react";
import { NavLink, Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { pedir } from "../../services/api";

function IconoModulo({ nombre }) {
  const props = {
    className: "w-4 h-4 shrink-0",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };

  switch (nombre) {
    case "cotizaciones":
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="13" y2="17" />
        </svg>
      );
    case "pedidos":
      return (
        <svg {...props}>
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
      );
    case "notificaciones":
      return (
        <svg {...props}>
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case "perfil":
      return (
        <svg {...props}>
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      );
    case "catalogo":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      );
    case "portada":
      return (
        <svg {...props}>
          <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" />
        </svg>
      );
    default:
      return null;
  }
}

const GRUPOS_ENLACES = [
  {
    titulo: "Mi Cuenta",
    items: [
      { to: "/cliente/mis-cotizaciones", label: "Mis Cotizaciones", icon: "cotizaciones" },
      { to: "/cliente/mis-pedidos", label: "Mis Pedidos", icon: "pedidos" },
      { to: "/cliente/notificaciones", label: "Notificaciones", icon: "notificaciones", badge: true },
      { to: "/cliente/mi-perfil", label: "Mi Perfil", icon: "perfil" },
    ],
  },
];

export default function ClienteLayout() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [noLeidas, setNoLeidas] = useState(0);

  useEffect(() => {
    let activo = true;
    const cargar = () => {
      pedir("/api/analitica/notificaciones/")
        .then((data) => {
          if (!activo) return;
          const lista = Array.isArray(data?.notificaciones) ? data.notificaciones : [];
          setNoLeidas(Number(data?.no_leidas ?? lista.filter((n) => !n.leida).length));
        })
        .catch(() => {});
    };
    const alVolver = () => {
      if (document.visibilityState === "visible") cargar();
    };
    cargar();
    const timer = setInterval(cargar, 10000);
    window.addEventListener("focus", cargar);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      activo = false;
      clearInterval(timer);
      window.removeEventListener("focus", cargar);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [pathname]);

  function cerrarSesion() {
    logout();
    navigate("/");
  }

  const estiloItem = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold transition ${
      isActive
        ? "bg-[#facc15] text-[#0b192c] shadow-sm"
        : "text-slate-300 hover:bg-slate-800 hover:text-white"
    }`;

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden flex flex-col md:flex-row bg-slate-100">
      <aside className="w-full md:w-64 md:h-full md:overflow-y-auto bg-[#0b192c] text-white flex flex-col justify-between p-5 shrink-0">
        <div>
          <div className="pb-5 mb-5 border-b border-slate-700/80">
            <span className="block text-[10px] uppercase tracking-widest font-bold text-[#facc15]">
              Portal B2B
            </span>
            <div className="flex items-center justify-center bg-white px-4 py-2.5 rounded-xl mt-2.5 mb-2">
              <img src="/logo-acomse.png" alt="ACOMSE" className="h-9 w-auto object-contain" />
            </div>
            <p className="text-xs text-slate-400 truncate mt-0.5">
              {usuario?.nombre || "Cliente ACOMSE"}
            </p>
          </div>

          <nav className="space-y-5">
            {GRUPOS_ENLACES.map((grupo) => (
              <div key={grupo.titulo}>
                <p className="px-4 mb-1.5 text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                  {grupo.titulo}
                </p>
                <div className="space-y-1">
                  {grupo.items.map((item) => (
                    <NavLink key={item.to} to={item.to} className={estiloItem}>
                      <IconoModulo nombre={item.icon} />
                      <span className="leading-snug text-[13px] flex-1">{item.label}</span>
                      {item.badge && noLeidas > 0 && (
                        <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-red-500 text-white">
                          {noLeidas}
                        </span>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </div>

        <div className="pt-6 mt-6 border-t border-slate-700/80 space-y-2">
          <Link
            to="/catalogo"
            className="flex items-center justify-center gap-2 text-xs font-bold text-[#0b192c] bg-[#facc15] hover:bg-yellow-300 rounded-xl py-2.5 px-4 transition"
          >
            <IconoModulo nombre="catalogo" />
            <span>Explorar Cat{"\u00e1"}logo</span>
          </Link>
          <Link to="/" className={estiloItem({ isActive: false })}>
            <IconoModulo nombre="portada" />
            <span className="truncate">Volver a la portada</span>
          </Link>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 md:h-full md:overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0">
          <Link to="/" className="flex items-center gap-3">
            <img src="/logo-acomse.png" alt="ACOMSE" className="h-10 w-auto object-contain" />
            <span className="hidden sm:block text-[10px] text-slate-500 font-medium border-l border-slate-200 pl-3">
              Soluciones en Seguridad Industrial
            </span>
          </Link>

          <span className="hidden sm:inline-block bg-[#0b192c] text-[#facc15] text-xs font-bold px-4 py-1.5 rounded-full">
            Panel de Cliente
          </span>

          <div className="flex items-center gap-3 text-sm">
            <span className="font-semibold text-slate-800 hidden sm:inline">
              {usuario?.nombre}
            </span>
            <button
              onClick={cerrarSesion}
              className="text-xs font-semibold text-red-600 border border-red-200 bg-red-50 px-3 py-1.5 rounded-full hover:bg-red-100 transition"
            >
              Salir
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 overflow-x-auto md:overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
