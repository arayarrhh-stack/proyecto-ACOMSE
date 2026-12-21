import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatearRut, validarRut } from "../../utils/rut";
import { registrarCuenta } from "../../services/auth";

const campoBase =
  "w-full border rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 transition";
const campoNormal = `${campoBase} border-slate-300 focus:ring-[#facc15] focus:border-[#0b192c]`;
const campoError = `${campoBase} border-red-500 focus:ring-red-400 bg-red-50/30`;
const etiqueta = "block text-sm font-semibold text-slate-700 mb-1";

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

const CAMPOS_SERVIDOR = {
  rut_empresa: "rut",
  razon_social: "razonSocial",
  nombre_contacto: "nombre",
  cargo: "cargo",
  correo: "email",
  telefono: "telefono",
  password: "password",
  acepta_politica: "politica",
};

function limpiarSoloLetras(valor) {
  return valor.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]/g, "");
}

function limpiarTelefono(valor) {
  return valor.replace(/\D/g, "").slice(0, 9);
}

function cuerpoNumericoRut(rutTexto) {
  const limpio = String(rutTexto || "").replace(/[^0-9kK]/g, "");
  if (limpio.length < 2) return 0;
  return parseInt(limpio.slice(0, -1), 10) || 0;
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

function interpretarErrorServidor(err) {
  const campos = {};
  let general = "";
  const datos = err.detalle;

  if (datos && typeof datos === "object") {
    for (const [clave, valor] of Object.entries(datos)) {
      const texto = Array.isArray(valor) ? valor.join(" ") : String(valor);
      if (CAMPOS_SERVIDOR[clave]) {
        campos[CAMPOS_SERVIDOR[clave]] = texto;
      } else if (clave === "detalle") {
        if (/RUT/.test(texto)) campos.rut = texto;
        else if (/correo/i.test(texto)) campos.email = texto;
        else general = texto;
      } else {
        general = texto;
      }
    }
  }
  if (Object.keys(campos).length === 0 && !general) general = err.message;
  return { campos, general };
}

function Registro() {
  const [tipo, setTipo] = useState("persona");
  const [razonSocial, setRazonSocial] = useState("");
  const [rut, setRut] = useState("");
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [cargo, setCargo] = useState("");
  const [email, setEmail] = useState("");
  const [telefono, setTelefono] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [aceptaPolitica, setAceptaPolitica] = useState(false);
  const [mostrarPolitica, setMostrarPolitica] = useState(false);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();

  const esEmpresa = tipo === "empresa";
  const reglasPwd = evaluarPassword(password);
  const passwordDebil = esPasswordDebil(password);
  const passwordValida = Object.values(reglasPwd).every(Boolean) && !passwordDebil;

  function limpiarError(clave) {
    if (errores[clave]) {
      setErrores((prev) => ({ ...prev, [clave]: "" }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nuevos = {};

    if (esEmpresa && razonSocial.trim().length < 2) {
      nuevos.razonSocial = "Ingresa una razón social válida (mínimo 2 caracteres).";
    }

    if (!validarRut(rut)) {
      nuevos.rut = "El RUT no es válido. Revisa el número y el dígito verificador.";
    } else {
      const cuerpo = cuerpoNumericoRut(rut);
      if (!esEmpresa && cuerpo >= 50000000) {
        nuevos.rut = "Este RUT corresponde a una empresa. Cambia a la pestaña Empresa o ingresa un RUT de persona natural.";
      } else if (esEmpresa && cuerpo < 50000000) {
        nuevos.rut = "Este RUT corresponde a una persona natural. Cambia a la pestaña Persona o ingresa un RUT de empresa.";
      }
    }

    if (nombre.trim().length < 2 || !REGEX_SOLO_LETRAS.test(nombre.trim())) {
      nuevos.nombre = "Ingresa tu nombre (solo letras, mínimo 2 caracteres).";
    }

    if (apellido.trim().length < 2 || !REGEX_SOLO_LETRAS.test(apellido.trim())) {
      nuevos.apellido = "Ingresa tu apellido (solo letras, mínimo 2 caracteres).";
    }

    if (esEmpresa && cargo.trim().length < 2) {
      nuevos.cargo = "Indica tu cargo dentro de la empresa.";
    }

    if (!REGEX_CORREO.test(email.trim())) {
      nuevos.email = "Ingresa un correo electrónico válido (ej: nombre@empresa.cl).";
    }

    if (!/^\d{9}$/.test(telefono)) {
      nuevos.telefono = "Ingresa un teléfono chileno válido de 9 dígitos (ej: 912345678).";
    }

    if (passwordDebil) {
      nuevos.password =
        "Esta contraseña es muy débil o fácil de adivinar. Evita secuencias como 12345678, qwerty o caracteres repetidos.";
    } else if (!passwordValida) {
      nuevos.password =
        "La contraseña debe cumplir todos los requisitos de seguridad indicados arriba.";
    } else if (password !== confirmPassword) {
      nuevos.confirmPassword = "Las contraseñas no coinciden.";
    }

    if (!aceptaPolitica) {
      nuevos.politica = "Debes aceptar la política de privacidad para registrarte.";
    }

    setErrores(nuevos);
    setErrorGeneral("");
    if (Object.keys(nuevos).length > 0) return;

    setEnviando(true);
    try {
      await registrarCuenta({
        tipo_cliente: tipo,
        razon_social: esEmpresa ? razonSocial.trim() : "",
        rut_empresa: rut,
        nombre_contacto: `${nombre.trim()} ${apellido.trim()}`,
        cargo: esEmpresa ? cargo.trim() : "",
        correo: email.trim(),
        telefono,
        password,
        acepta_politica: aceptaPolitica,
      });
      navigate("/verificar-correo", { state: { email: email.trim() } });
    } catch (err) {
      const { campos, general } = interpretarErrorServidor(err);
      setErrores(campos);
      setErrorGeneral(general);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50 p-4">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm w-full max-w-lg space-y-4"
      >
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-[#0b192c]">
            Crear cuenta
          </h1>
          <div className="h-1 w-14 bg-[#facc15] mx-auto mt-1.5 rounded"></div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          {[
            { valor: "persona", texto: "Persona" },
            { valor: "empresa", texto: "Empresa" },
          ].map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              onClick={() => {
                setTipo(opcion.valor);
                setErrores({});
              }}
              className={`py-2.5 rounded-xl text-sm font-bold border transition ${
                tipo === opcion.valor
                  ? "bg-[#0b192c] text-white border-[#0b192c]"
                  : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
              }`}
            >
              {opcion.texto}
            </button>
          ))}
        </div>

        {esEmpresa && (
          <div>
            <label className={etiqueta}>Razón social</label>
            <input
              type="text"
              value={razonSocial}
              onChange={(e) => {
                setRazonSocial(e.target.value);
                limpiarError("razonSocial");
              }}
              className={errores.razonSocial ? campoError : campoNormal}
              placeholder="Eléctrica del Norte SpA"
            />
            <MensajeError texto={errores.razonSocial} />
          </div>
        )}

        <div>
          <label className={etiqueta}>
            {esEmpresa ? "RUT de la empresa" : "RUT"}
          </label>
          <input
            type="text"
            value={rut}
            onChange={(e) => {
              setRut(formatearRut(e.target.value));
              limpiarError("rut");
            }}
            className={errores.rut ? campoError : campoNormal}
            placeholder={esEmpresa ? "76.123.456-0" : "12.345.678-5"}
            maxLength={12}
          />
          <MensajeError texto={errores.rut} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={etiqueta}>Nombre</label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => {
                setNombre(limpiarSoloLetras(e.target.value));
                limpiarError("nombre");
              }}
              className={errores.nombre ? campoError : campoNormal}
              placeholder="Juan"
            />
            <MensajeError texto={errores.nombre} />
          </div>
          <div>
            <label className={etiqueta}>Apellido</label>
            <input
              type="text"
              value={apellido}
              onChange={(e) => {
                setApellido(limpiarSoloLetras(e.target.value));
                limpiarError("apellido");
              }}
              className={errores.apellido ? campoError : campoNormal}
              placeholder="Pérez"
            />
            <MensajeError texto={errores.apellido} />
          </div>
        </div>

        {esEmpresa && (
          <div>
            <label className={etiqueta}>Cargo</label>
            <input
              type="text"
              value={cargo}
              onChange={(e) => {
                setCargo(limpiarSoloLetras(e.target.value));
                limpiarError("cargo");
              }}
              className={errores.cargo ? campoError : campoNormal}
              placeholder="Jefe de compras"
            />
            <MensajeError texto={errores.cargo} />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={etiqueta}>Correo</label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                limpiarError("email");
              }}
              className={errores.email ? campoError : campoNormal}
              placeholder="correo@ejemplo.com"
            />
            <MensajeError texto={errores.email} />
          </div>
          <div>
            <label className={etiqueta}>Teléfono (9 dígitos)</label>
            <input
              type="tel"
              inputMode="numeric"
              value={telefono}
              onChange={(e) => {
                setTelefono(limpiarTelefono(e.target.value));
                limpiarError("telefono");
              }}
              className={errores.telefono ? campoError : campoNormal}
              placeholder="912345678"
              maxLength={9}
            />
            <MensajeError texto={errores.telefono} />
          </div>
        </div>

        <div>
          <label className={etiqueta}>Contraseña</label>
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              limpiarError("password");
            }}
            className={errores.password || passwordDebil ? campoError : campoNormal}
            placeholder="••••••••"
          />
          {passwordDebil && (
            <p className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-2">
              ⚠ Contraseña muy débil o fácil de adivinar. Evita secuencias comunes (ej: 12345678, qwerty) o caracteres repetidos.
            </p>
          )}
          <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs">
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
          <MensajeError texto={errores.password} />
        </div>

        <div>
          <label className={etiqueta}>Confirmar contraseña</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              limpiarError("confirmPassword");
            }}
            className={errores.confirmPassword ? campoError : campoNormal}
            placeholder="••••••••"
          />
          {confirmPassword && password === confirmPassword && (
            <p className="text-xs font-medium text-emerald-600 mt-1">
              ✓ Las contraseñas coinciden
            </p>
          )}
          <MensajeError texto={errores.confirmPassword} />
        </div>

        <div>
          <label className="flex items-start gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={aceptaPolitica}
              onChange={(e) => {
                setAceptaPolitica(e.target.checked);
                limpiarError("politica");
              }}
              className="mt-1 accent-[#0b192c]"
            />
            <span>
              Acepto la{" "}
              <button
                type="button"
                onClick={() => setMostrarPolitica(true)}
                className="text-[#0b192c] font-semibold underline decoration-[#facc15] decoration-2 underline-offset-2 hover:text-slate-700"
              >
                política de privacidad de ACOMSE
              </button>
              .
            </span>
          </label>
          <MensajeError texto={errores.politica} />
        </div>

        {errorGeneral && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
            {errorGeneral}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando}
          className="w-full bg-[#0b192c] text-white font-bold py-2.5 rounded-xl hover:bg-slate-800 transition disabled:opacity-60"
        >
          {enviando ? "Registrando…" : "Registrarse"}
        </button>

        <p className="text-sm text-slate-500 text-center">
          ¿Ya tienes cuenta?{" "}
          <Link
            to="/login"
            className="text-[#0b192c] font-semibold underline decoration-[#facc15] decoration-2 underline-offset-2 hover:text-slate-700"
          >
            Inicia sesión
          </Link>
        </p>
      </form>

      {mostrarPolitica && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setMostrarPolitica(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-bold text-[#0b192c]">
                Política de Privacidad y Términos de Uso — ACOMSE
              </h2>
              <button
                type="button"
                onClick={() => setMostrarPolitica(false)}
                className="text-slate-400 hover:text-slate-600 text-xl leading-none"
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>

            <div className="px-6 py-4 overflow-y-auto text-sm text-slate-600 space-y-3">
              <p>
                En <strong>ACOMSE</strong> resguardamos la privacidad de los datos personales y corporativos proporcionados en nuestra plataforma, en cumplimiento con la <strong>Ley N° 19.628 sobre Protección de la Vida Privada</strong> vigente en Chile.
              </p>
              <div>
                <h3 className="font-semibold text-[#0b192c]">1. Datos recopilados</h3>
                <p>
                  Recopilamos únicamente la información necesaria para gestionar cuentas de clientes y solicitudes de cotización de Elementos de Protección Personal (EPP): nombre completo, RUT, razón social y cargo (en caso de empresas), correo electrónico y teléfono de contacto.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#0b192c]">2. Finalidad del uso</h3>
                <p>
                  Tus datos se utilizan exclusivamente para verificar tu identidad, procesar y hacer seguimiento a tus cotizaciones, enviar notificaciones relacionadas con tu cuenta y brindar orientación técnica sobre equipamiento de seguridad eléctrica.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#0b192c]">3. Seguridad y confidencialidad</h3>
                <p>
                  Las contraseñas se almacenan de forma encriptada y nunca son visibles para el personal de ACOMSE. No vendemos ni cedemos tus datos a terceros con fines comerciales.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#0b192c]">4. Derechos del titular</h3>
                <p>
                  Puedes solicitar en cualquier momento la actualización, rectificación o eliminación de tus datos personales escribiendo a nuestros canales oficiales de contacto.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setMostrarPolitica(false)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setAceptaPolitica(true);
                  limpiarError("politica");
                  setMostrarPolitica(false);
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0b192c] rounded-xl hover:bg-slate-800 transition"
              >
                Aceptar y cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Registro;
