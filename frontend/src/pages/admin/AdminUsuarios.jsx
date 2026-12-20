import { useEffect, useState } from "react";
import {
  listarUsuariosAdmin,
  crearAdministrador,
  cambiarRolUsuario,
  eliminarUsuarioAdmin,
  cambiarEstadoUsuario,
} from "../../services/clientes";
import { notificarExito } from "../../components/compartidos/ToastGlobal";

const campoBase =
  "w-full border rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 transition";
const campoNormal = `${campoBase} border-slate-300 focus:ring-[#facc15] focus:border-[#0b192c]`;
const campoError = `${campoBase} border-red-500 focus:ring-red-400 bg-red-50/30`;

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
const REGEX_SOLO_LETRAS = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/;

const PATRONES_DEBILES = [
  "123456",
  "12345678",
  "123456789",
  "987654",
  "000000",
  "111111",
  "qwerty",
  "asdfgh",
  "password",
  "contrasena",
  "contraseña",
  "admin",
  "acomse",
  "abc123",
];

function limpiarSoloLetras(valor) {
  return valor.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, "");
}

function esPasswordDebil(pwd) {
  if (!pwd) return false;
  const limpia = pwd.toLowerCase();
  if (PATRONES_DEBILES.some((patron) => limpia.includes(patron))) return true;
  if (/(.)\1{3,}/.test(pwd)) return true;
  return false;
}

function evaluarPassword(pwd) {
  return {
    largo: pwd.length >= 8,
    mayuscula: /[A-Z]/.test(pwd),
    minuscula: /[a-z]/.test(pwd),
    numero: /[0-9]/.test(pwd),
    especial: /[^A-Za-z0-9\s]/.test(pwd),
  };
}

function MensajeError({ texto }) {
  return texto ? <p className="text-xs font-medium text-red-600 mt-1">{texto}</p> : null;
}

const BADGE_ROL = {
  "Administrador(a)": "bg-amber-100 text-amber-800 border border-amber-200",
  "Cliente empresa": "bg-blue-100 text-blue-800 border border-blue-200",
  Cliente: "bg-slate-100 text-slate-700 border border-slate-200",
};

const FILTROS = ["Todos", "Administrador(a)", "Cliente empresa", "Cliente"];
const POR_PAGINA = 7;

export default function AdminUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [filtroRol, setFiltroRol] = useState("Todos");
  const [paginaActual, setPaginaActual] = useState(1);
  const [cambiandoId, setCambiandoId] = useState(null);

  const [usuarioAEliminar, setUsuarioAEliminar] = useState(null);
  const [motivoEliminacion, setMotivoEliminacion] = useState("");
  const [errorEliminacion, setErrorEliminacion] = useState("");
  const [eliminando, setEliminando] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erroresForm, setErroresForm] = useState({});
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const reglasPwd = evaluarPassword(password);
  const passwordDebil = esPasswordDebil(password);
  const passwordValida = Object.values(reglasPwd).every(Boolean) && !passwordDebil;

  const limpiarErrorForm = (clave) => {
    if (erroresForm[clave]) {
      setErroresForm((prev) => ({ ...prev, [clave]: "" }));
    }
  };

  const cargar = async () => {
    setCargando(true);
    setErrorCarga("");
    try {
      const lista = await listarUsuariosAdmin();
      setUsuarios(lista);
    } catch (e) {
      setErrorCarga(e.message || "No se pudieron cargar los usuarios.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const enviar = async (e) => {
    e.preventDefault();
    const nuevos = {};

    if (firstName.trim().length < 2 || !REGEX_SOLO_LETRAS.test(firstName.trim())) {
      nuevos.firstName = "Ingresa el nombre (solo letras, mínimo 2 caracteres).";
    }

    if (lastName.trim() && (lastName.trim().length < 2 || !REGEX_SOLO_LETRAS.test(lastName.trim()))) {
      nuevos.lastName = "Ingresa un apellido válido (solo letras, mínimo 2 caracteres).";
    }

    if (!REGEX_CORREO.test(email.trim())) {
      nuevos.email = "Ingresa un correo electrónico válido (ej: admin@acomse.cl).";
    }

    if (passwordDebil) {
      nuevos.password =
        "Esta contraseña es muy débil o fácil de adivinar. Evita secuencias como 12345678, qwerty o caracteres repetidos.";
    } else if (!passwordValida) {
      nuevos.password =
        "La contraseña debe cumplir todos los requisitos de seguridad indicados arriba.";
    } else if (password !== confirmar) {
      nuevos.confirmar = "Las contraseñas no coinciden.";
    }

    setErroresForm(nuevos);
    setError("");
    if (Object.keys(nuevos).length > 0) return;

    setGuardando(true);
    try {
      await crearAdministrador({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      setFirstName("");
      setLastName("");
      setEmail("");
      setPassword("");
      setConfirmar("");
      setErroresForm({});
      notificarExito("Guardado con éxito");
      await cargar();
    } catch (err) {
      const msg = err.message || "No se pudo crear el administrador.";
      if (/correo|email/i.test(msg)) {
        setErroresForm({ email: msg });
      } else {
        setError(msg);
      }
    } finally {
      setGuardando(false);
    }
  };

  const alternarAdmin = async (u) => {
    const esAdmin = u.rol_etiqueta === "Administrador(a)";
    const nuevoRol = esAdmin ? "cliente" : "administradora";
    setCambiandoId(u.id);
    setErrorCarga("");
    try {
      await cambiarRolUsuario(u.id, nuevoRol);
      notificarExito(
        esAdmin ? "Rol cambiado a Cliente" : "Usuario promovido a Administrador(a)"
      );
      await cargar();
    } catch (err) {
      setErrorCarga(err.message || "No se pudo cambiar el rol del usuario.");
    } finally {
      setCambiandoId(null);
    }
  };

  const alternarEstado = async (u) => {
    setCambiandoId(u.id);
    setErrorCarga("");
    try {
      await cambiarEstadoUsuario(u.id, !u.activo);
      notificarExito(
        u.activo ? "Cuenta suspendida con éxito" : "Cuenta reactivada con éxito"
      );
      await cargar();
    } catch (err) {
      setErrorCarga(err.message || "No se pudo cambiar el estado del usuario.");
    } finally {
      setCambiandoId(null);
    }
  };

  const abrirModalEliminar = (u) => {
    setUsuarioAEliminar(u);
    setMotivoEliminacion("");
    setErrorEliminacion("");
  };

  const cerrarModalEliminar = () => {
    if (eliminando) return;
    setUsuarioAEliminar(null);
    setMotivoEliminacion("");
    setErrorEliminacion("");
  };

  const confirmarEliminacion = async (e) => {
    e.preventDefault();
    if (!usuarioAEliminar) return;
    const motivo = motivoEliminacion.trim();
    if (motivo.length < 10) {
      setErrorEliminacion("El motivo debe tener al menos 10 caracteres.");
      return;
    }

    setEliminando(true);
    setErrorEliminacion("");
    try {
      await eliminarUsuarioAdmin(usuarioAEliminar.id, motivo);
      notificarExito("Usuario eliminado con éxito");
      setUsuarioAEliminar(null);
      setMotivoEliminacion("");
      await cargar();
    } catch (err) {
      setErrorEliminacion(err.message || "No se pudo eliminar el usuario.");
    } finally {
      setEliminando(false);
    }
  };

  const conteoPorRol = (rol) =>
    rol === "Todos"
      ? usuarios.length
      : usuarios.filter((u) => u.rol_etiqueta === rol).length;

  const filtrados =
    filtroRol === "Todos"
      ? usuarios
      : usuarios.filter((u) => u.rol_etiqueta === filtroRol);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas);
  const indiceInicio = (paginaSegura - 1) * POR_PAGINA;
  const usuariosPagina = filtrados.slice(indiceInicio, indiceInicio + POR_PAGINA);

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b192c]">
          Usuarios y Roles
        </h1>
        <div className="h-1 w-14 bg-[#facc15] mt-1 rounded"></div>
        <p className="text-sm text-slate-500 mt-2">
          Crea nuevas cuentas de administrador, promueve usuarios o elimina cuentas dejando registro del motivo.
        </p>
      </div>

      <form
        onSubmit={enviar}
        noValidate
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4"
      >
        <h2 className="text-base font-bold text-[#0b192c]">
          Crear nuevo Administrador(a)
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Nombre *
            </label>
            <input
              className={erroresForm.firstName ? campoError : campoNormal}
              value={firstName}
              onChange={(e) => {
                setFirstName(limpiarSoloLetras(e.target.value));
                limpiarErrorForm("firstName");
              }}
              placeholder="Ej: Andrea"
            />
            <MensajeError texto={erroresForm.firstName} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Apellido (opcional)
            </label>
            <input
              className={erroresForm.lastName ? campoError : campoNormal}
              value={lastName}
              onChange={(e) => {
                setLastName(limpiarSoloLetras(e.target.value));
                limpiarErrorForm("lastName");
              }}
              placeholder="Ej: Zárate"
            />
            <MensajeError texto={erroresForm.lastName} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Correo electrónico *
            </label>
            <input
              type="email"
              className={erroresForm.email ? campoError : campoNormal}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                limpiarErrorForm("email");
              }}
              placeholder="admin@acomse.cl"
            />
            <MensajeError texto={erroresForm.email} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Contraseña *
            </label>
            <input
              type="password"
              className={erroresForm.password || passwordDebil ? campoError : campoNormal}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                limpiarErrorForm("password");
              }}
              placeholder="••••••••"
            />
            {passwordDebil && (
              <p className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-2">
                ⚠ Contraseña muy débil o fácil de adivinar. Evita secuencias comunes (ej: 12345678, qwerty) o caracteres repetidos.
              </p>
            )}
            <ul className="mt-2 grid grid-cols-1 gap-1 text-xs">
              {[
                { ok: reglasPwd.largo, texto: "Mínimo 8 caracteres" },
                { ok: reglasPwd.mayuscula, texto: "Al menos 1 mayúscula (A-Z)" },
                { ok: reglasPwd.minuscula, texto: "Al menos 1 minúscula (a-z)" },
                { ok: reglasPwd.numero, texto: "Al menos 1 número (0-9)" },
                { ok: reglasPwd.especial, texto: "Al menos 1 símbolo (. , ! @ # $)" },
              ].map((item) => (
                <li
                  key={item.texto}
                  className={item.ok ? "text-emerald-600 font-medium" : "text-slate-500"}
                >
                  {item.ok ? "✓" : "○"} {item.texto}
                </li>
              ))}
            </ul>
            <MensajeError texto={erroresForm.password} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Confirmar contraseña *
            </label>
            <input
              type="password"
              className={erroresForm.confirmar ? campoError : campoNormal}
              value={confirmar}
              onChange={(e) => {
                setConfirmar(e.target.value);
                limpiarErrorForm("confirmar");
              }}
              placeholder="Repite la contraseña"
            />
            {confirmar && password === confirmar && (
              <p className="text-xs font-medium text-emerald-600 mt-1">
                ✓ Las contraseñas coinciden
              </p>
            )}
            <MensajeError texto={erroresForm.confirmar} />
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={guardando}
            className="bg-[#0b192c] text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-slate-800 transition disabled:opacity-60"
          >
            {guardando ? "Creando..." : "Crear Administrador(a)"}
          </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#0b192c]">
            Listado de usuarios y roles ({filtrados.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {FILTROS.map((rol) => (
              <button
                key={rol}
                type="button"
                onClick={() => { setFiltroRol(rol); setPaginaActual(1); }}
                className={`text-xs font-semibold px-3 py-1.5 rounded-full transition ${
                  filtroRol === rol
                    ? "bg-[#0b192c] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {rol} ({conteoPorRol(rol)})
              </button>
            ))}
          </div>
        </div>

        {errorCarga && (
          <p className="mx-5 mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {errorCarga}
          </p>
        )}

        {cargando ? (
          <p className="p-5 text-sm text-slate-500">Cargando usuarios...</p>
        ) : filtrados.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            No hay usuarios registrados en esta categoría.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-3.5 py-3">Usuario</th>
                  <th className="px-3.5 py-3">Correo</th>
                  <th className="px-3.5 py-3">Rol</th>
                  <th className="px-3.5 py-3">Empresa</th>
                  <th className="px-3.5 py-3">Estado</th>
                  <th className="px-3.5 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usuariosPagina.map((u) => {
                  const esAdmin = u.rol_etiqueta === "Administrador(a)";
                  return (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-3.5 py-3 font-semibold text-slate-800">
                        {u.nombre}
                      </td>
                      <td className="px-3.5 py-3 text-slate-600">{u.email || "-"}</td>
                      <td className="px-3.5 py-3">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                            BADGE_ROL[u.rol_etiqueta] ||
                            "bg-slate-100 text-slate-700 border border-slate-200"
                          }`}
                        >
                          {u.rol_etiqueta}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 text-slate-600">
                        {u.empresa_nombre ? `${u.empresa_nombre} (${u.empresa_rut})` : "-"}
                      </td>
                      <td className="px-3.5 py-3">
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                            u.activo
                              ? "bg-green-100 text-green-800"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {u.activo ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={cambiandoId === u.id}
                            onClick={() => alternarAdmin(u)}
                            className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg transition disabled:opacity-50 ${
                              esAdmin
                                ? "border border-slate-300 text-slate-700 hover:bg-slate-100"
                                : "bg-[#0b192c] text-white hover:bg-slate-800"
                            }`}
                          >
                            {cambiandoId === u.id
                              ? "Guardando..."
                              : esAdmin
                              ? "Quitar Admin"
                              : "Hacer Admin"}
                          </button>
                          <button
                            type="button"
                            disabled={cambiandoId === u.id}
                            onClick={() => alternarEstado(u)}
                            className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition disabled:opacity-50 ${
                              u.activo
                                ? "border-amber-200 text-amber-800 bg-amber-50 hover:bg-amber-100"
                                : "border-emerald-200 text-emerald-800 bg-emerald-50 hover:bg-emerald-100"
                            }`}
                          >
                            {u.activo ? "Suspender" : "Reactivar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirModalEliminar(u)}
                            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 bg-red-50 hover:bg-red-100 transition"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!cargando && filtrados.length > POR_PAGINA && (
          <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <span>
              Mostrando{" "}
              <strong className="text-slate-800">{indiceInicio + 1}</strong>?
              <strong className="text-slate-800">
                {Math.min(indiceInicio + POR_PAGINA, filtrados.length)}
              </strong>{" "}
              de <strong className="text-slate-800">{filtrados.length}</strong>{" "}
              usuarios
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={paginaSegura <= 1}
                onClick={() => setPaginaActual((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Anterior
              </button>

              {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPaginaActual(num)}
                  className={`w-8 h-8 rounded-lg font-bold transition ${
                    num === paginaSegura
                      ? "bg-[#0b192c] text-white"
                      : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {num}
                </button>
              ))}

              <button
                type="button"
                disabled={paginaSegura >= totalPaginas}
                onClick={() => setPaginaActual((p) => Math.min(totalPaginas, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>

      {usuarioAEliminar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={confirmarEliminacion}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4"
          >
            <div>
              <h3 className="text-lg font-bold text-[#0b192c]">
                Eliminar usuario
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Indica el motivo por el cual vas a eliminar a{" "}
                <span className="font-semibold text-slate-900">
                  {usuarioAEliminar.nombre}
                </span>
                . Este motivo quedará guardado en el historial de cambios.
              </p>
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                <strong>Acción irreversible:</strong> los datos personales de esta cuenta serán anonimizados de forma permanente y el usuario no podrá volver a iniciar sesión.
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Motivo de eliminación (mín. 10 caracteres) *
              </label>
              <textarea
                rows={3}
                value={motivoEliminacion}
                onChange={(e) => setMotivoEliminacion(e.target.value)}
                placeholder="Ej: Cuenta duplicada, solicitud del cliente, usuario de prueba..."
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#facc15]"
                autoFocus
              />
            </div>

            {errorEliminacion && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {errorEliminacion}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={cerrarModalEliminar}
                disabled={eliminando}
                className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={eliminando}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition disabled:opacity-60"
              >
                {eliminando ? "Eliminando..." : "Confirmar eliminación"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
