import { useEffect, useState } from "react";
import { NavLink, Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { listarSolicitudes, listarPedidos } from "../../services/solicitudes";
import { listarMensajes } from "../../services/mensajes";
import { leerVistosAdmin, EVENTO_BADGES_ADMIN } from "../../utils/adminVistos";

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
    case "resumen":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="9" rx="1" />
          <rect x="14" y="3" width="7" height="5" rx="1" />
          <rect x="14" y="12" width="7" height="9" rx="1" />
          <rect x="3" y="16" width="7" height="5" rx="1" />
        </svg>
      );
    case "cotizaciones":
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="13" y2="17" />
        </svg>
      );
    case "nueva_solicitud":
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="12" y1="11" x2="12" y2="17" />
          <line x1="9" y1="14" x2="15" y2="14" />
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
    case "clientes":
      return (
        <svg {...props}>
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "transportistas":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
        </svg>
      );
    case "proveedores":
      return (
        <svg {...props}>
          <rect x="1" y="3" width="15" height="13" rx="1" />
          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
          <circle cx="5.5" cy="18.5" r="2.5" />
          <circle cx="18.5" cy="18.5" r="2.5" />
        </svg>
      );
    case "usuarios":
      return (
        <svg {...props}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <circle cx="12" cy="10" r="2" />
          <path d="M9.5 15a3.5 3.5 0 0 1 5 0" />
        </svg>
      );
    case "ia":
      return (
        <svg {...props}>
          <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
          <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
        </svg>
      );
    case "agregar_producto":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      );
    case "productos":
      return (
        <svg {...props}>
          <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
          <line x1="7" y1="7" x2="7.01" y2="7" />
        </svg>
      );
    case "categorias":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case "mensajes":
      return (
        <svg {...props}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "historial":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 7 12 12 15.5 14" />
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
    titulo: "Operación diaria",
    items: [
      { to: "/admin", label: "Resumen General", icon: "resumen", end: true },
      { to: "/admin/cotizaciones", label: "Solicitudes de Cotización", icon: "cotizaciones", badgeKey: "cotizaciones" },
      { to: "/admin/solicitudes/nueva", label: "Registrar Solicitud", icon: "nueva_solicitud" },
      { to: "/admin/pedidos", label: "Gestión de Pedidos", icon: "pedidos", badgeKey: "pedidos" },
      { to: "/admin/mensajes", label: "Mensajes / Consultas", icon: "mensajes", badgeKey: "mensajes" },
      { to: "/admin/asistente-ia", label: "Asistente IA", icon: "ia" },
    ],
  },
  {
    titulo: "Catálogo",
    items: [
      { to: "/admin/productos/nuevo", label: "Agregar Producto", icon: "agregar_producto" },
      { to: "/admin/productos", label: "Gestión de Productos", icon: "productos", end: true },
      { to: "/admin/categorias", label: "Gestión de Categorías", icon: "categorias" },
    ],
  },
  {
    titulo: "Directorio y logística",
    items: [
      { to: "/admin/clientes", label: "Clientes", icon: "clientes" },
      { to: "/admin/proveedores", label: "Proveedores", icon: "proveedores" },
      { to: "/admin/transportistas", label: "Transportistas", icon: "transportistas" },
    ],
  },
  {
    titulo: "Sistema",
    items: [
      { to: "/admin/usuarios", label: "Usuarios y Roles", icon: "usuarios" },
      { to: "/admin/historial", label: "Historial de Acciones", icon: "historial" },
    ],
  },
];

function itemCoincideRuta(item, pathname) {
  if (item.end) return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function grupoContieneRuta(grupo, pathname) {
  return grupo.items.some((item) => itemCoincideRuta(item, pathname));
}

export default function AdminLayout() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [contadores, setContadores] = useState({
    cotizaciones: 0,
    pedidos: 0,
    mensajes: 0,
  });

  useEffect(() => {
    let activo = true;
    const extraerLista = (res, clave) => {
      if (Array.isArray(res)) return res;
      if (Array.isArray(res?.[clave])) return res[clave];
      if (Array.isArray(res?.results)) return res.results;
      return [];
    };

    const cargarContadores = async () => {
      const [rSol, rPed, rMsg] = await Promise.allSettled([
        listarSolicitudes(),
        listarPedidos(),
        listarMensajes(),
      ]);
      if (!activo) return;

      const vistos = leerVistosAdmin();
      const solicitudes = rSol.status === "fulfilled" ? extraerLista(rSol.value, "solicitudes") : [];
      const pedidos = rPed.status === "fulfilled" ? extraerLista(rPed.value, "pedidos") : [];
      const mensajes = rMsg.status === "fulfilled" ? extraerLista(rMsg.value, "mensajes") : [];

      const cotPend = solicitudes.filter(
        (s) =>
          String(s.estado || "").toLowerCase() === "recibida" &&
          !vistos.cotizaciones.includes(String(s.id))
      ).length;

      const pedPend = pedidos.filter((ped) => {
        const est = String(ped.estado || "").toLowerCase();
        return est && est !== "entregado" && est !== "cancelado" && !vistos.pedidos.includes(String(ped.id));
      }).length;

      const msgPend = mensajes.filter((m) => !m.leido).length;

      setContadores({
        cotizaciones: cotPend,
        pedidos: pedPend,
        mensajes: msgPend,
      });
    };

    cargarContadores();
    const timer = setInterval(cargarContadores, 10000);
    window.addEventListener(EVENTO_BADGES_ADMIN, cargarContadores);
    window.addEventListener("focus", cargarContadores);
    return () => {
      activo = false;
      clearInterval(timer);
      window.removeEventListener(EVENTO_BADGES_ADMIN, cargarContadores);
      window.removeEventListener("focus", cargarContadores);
    };
  }, [pathname]);

  const [abiertos, setAbiertos] = useState(() => {
    const inicial = {};
    for (const g of GRUPOS_ENLACES) {
      inicial[g.titulo] = grupoContieneRuta(g, pathname);
    }
    if (!Object.values(inicial).some(Boolean) && GRUPOS_ENLACES[0]) {
      inicial[GRUPOS_ENLACES[0].titulo] = true;
    }
    return inicial;
  });

  useEffect(() => {
    setAbiertos((prev) => {
      const next = { ...prev };
      for (const g of GRUPOS_ENLACES) {
        if (grupoContieneRuta(g, pathname)) {
          next[g.titulo] = true;
        }
      }
      return next;
    });
  }, [pathname]);

  function toggleGrupo(titulo) {
    setAbiertos((prev) => ({ ...prev, [titulo]: !prev[titulo] }));
  }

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
      <aside className="w-full md:w-64 md:h-full md:overflow-y-auto bg-[#0b192c] text-white flex flex-col p-5 shrink-0">
        <div>
          <div className="pb-5 mb-5 border-b border-slate-700/80">
            <span className="block text-[10px] uppercase tracking-widest font-bold text-[#facc15]">
              Administración
            </span>
            <div className="flex items-center justify-center bg-white px-4 py-2.5 rounded-xl mt-2.5 mb-2">
              <img src="/logo-acomse.png" alt="ACOMSE" className="h-9 w-auto object-contain" />
            </div>
            <p className="text-xs text-slate-400 truncate mt-0.5">
              {usuario?.nombre || "Administrador"}
            </p>
          </div>
          <nav className="space-y-3">
            {GRUPOS_ENLACES.map((grupo) => {
              const estaAbierto = Boolean(abiertos[grupo.titulo]);
              return (
                <div key={grupo.titulo} className="md:space-y-1 rounded-xl md:rounded-none bg-slate-900/40 md:bg-transparent border border-slate-800/80 md:border-0 overflow-hidden md:overflow-visible">
                  <button
                    type="button"
                    onClick={() => toggleGrupo(grupo.titulo)}
                    aria-expanded={estaAbierto}
                    className="w-full flex items-center justify-between px-3.5 md:px-2 py-2.5 md:py-0 text-left text-[10px] uppercase tracking-wider font-bold text-slate-300 md:text-slate-400 hover:text-white md:hover:text-slate-400 hover:bg-slate-800/70 md:hover:bg-transparent transition md:cursor-default"
                  >
                    <span>{grupo.titulo}</span>
                    <svg
                      className={`md:hidden w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${estaAbierto ? "rotate-180 text-[#facc15]" : ""}`}
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                  <div className={`${estaAbierto ? "block" : "hidden"} md:block px-1.5 md:px-0 pb-2 md:pb-0 space-y-1`}>
                    {grupo.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        className={estiloItem}
                      >
                        <IconoModulo nombre={item.icon} />
                        <span className="leading-snug text-[13px] flex-1">{item.label}</span>
                        {item.badgeKey && contadores[item.badgeKey] > 0 && (
                          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-red-500 text-white shrink-0">
                            {contadores[item.badgeKey]}
                          </span>
                        )}
                      </NavLink>
                    ))}
                  </div>
                </div>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 mt-6 border-t border-slate-700/80">
          <Link
            to="/"
            className={estiloItem({ isActive: false })}
          >
            <IconoModulo nombre="portada" />
            <span className="truncate">Volver a la portada</span>
          </Link>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 md:h-full md:overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <img src="/logo-acomse.png" alt="ACOMSE" className="h-10 w-auto object-contain" />
            <span className="hidden sm:block text-[10px] text-slate-500 font-medium border-l border-slate-200 pl-3">
              Soluciones en Seguridad Industrial
            </span>
          </div>

          <span className="hidden sm:inline-block bg-[#0b192c] text-[#facc15] text-xs font-bold px-4 py-1.5 rounded-full">
            Panel de Administrador
          </span>

          <div className="flex items-center gap-3 text-sm">
            <span className="font-semibold text-slate-800 hidden sm:inline">
              {usuario?.nombre || "Administradora"}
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
