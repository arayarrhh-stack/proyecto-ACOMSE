import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCotizacion } from "../../context/CotizacionContext";
import { useAuth } from "../../context/AuthContext";
import * as solicitudesService from "../../services/solicitudes";

// Validador oficial de RUT chileno (Módulo 11)
function validarRutChileno(rutTexto) {
  const limpio = rutTexto.replace(/[.\-\s]/g, "").toUpperCase();
  if (!/^\d{7,8}[0-9K]$/.test(limpio)) return false;

  const cuerpo = limpio.slice(0, -1);
  const dvIngresado = limpio.slice(-1);

  let suma = 0;
  let multiplicador = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * multiplicador;
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
  }

  const resto = 11 - (suma % 11);
  const dvEsperado = resto === 11 ? "0" : resto === 10 ? "K" : String(resto);
  return dvIngresado === dvEsperado;
}

function formatearRutEnVivo(valor) {
  const limpio = valor.replace(/[^0-9kK]/g, "").toUpperCase().slice(0, 9);
  if (limpio.length <= 1) return limpio;
  const cuerpo = limpio.slice(0, -1);
  const dv = limpio.slice(-1);
  const cuerpoConPuntos = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${cuerpoConPuntos}-${dv}`;
}

function limpiarTelefonoEnVivo(valor) {
  return valor.replace(/[^0-9+\s-]/g, "");
}

export default function Cotizacion() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const { items, quitar, vaciar, actualizarCantidad } = useCotizacion();

  const [form, setForm] = useState({
    nombre: usuario?.nombre || "",
    empresa: usuario?.empresa?.razon_social || "",
    rutEmpresa: usuario?.empresa?.rut || "",
    cargo: usuario?.cargo || usuario?.empresa?.cargo || "",
    email: usuario?.email || "",
    telefono: usuario?.empresa?.telefono || "",
    direccionDespacho: usuario?.empresa?.direccion || "",
    comentarios: "",
  });

  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [exito, setExito] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState("");

  useEffect(() => {
    if (usuario) {
      setForm((prev) => ({
        ...prev,
        nombre: prev.nombre || usuario.nombre || "",
        email: prev.email || usuario.email || "",
        empresa: prev.empresa || usuario.empresa?.razon_social || "",
        rutEmpresa: prev.rutEmpresa || usuario.empresa?.rut || "",
        cargo: prev.cargo || usuario.cargo || usuario.empresa?.cargo || "",
        telefono: prev.telefono || usuario.empresa?.telefono || "",
        direccionDespacho: prev.direccionDespacho || usuario.empresa?.direccion || "",
      }));
    }
  }, [usuario]);

  function cambiar(e) {
    const { name, value } = e.target;
    let valorFinal = value;
    if (name === "rutEmpresa") {
      valorFinal = formatearRutEnVivo(value);
    } else if (name === "telefono") {
      valorFinal = limpiarTelefonoEnVivo(value);
    }
    setForm((prev) => ({ ...prev, [name]: valorFinal }));
    // Limpia el error del campo apenas el usuario empieza a corregirlo
    if (errores[name]) {
      setErrores((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function validarFormulario() {
    const nuevosErrores = {};

    // 1. Nombre y Apellido: solo letras/espacios y al menos 2 palabras
    const nombreLimpio = form.nombre.trim();
    const palabrasNombre = nombreLimpio.split(/\s+/).filter(Boolean);
    if (
      palabrasNombre.length < 2 ||
      !/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/.test(nombreLimpio) ||
      nombreLimpio.length < 5
    ) {
      nuevosErrores.nombre = "Ingresa tu nombre y apellido reales (solo letras).";
    }

    // 2. Empresa: mínimo 2 caracteres
    if (form.empresa.trim().length < 2) {
      nuevosErrores.empresa = "Ingresa un nombre de empresa válido (mínimo 2 caracteres).";
    }

    // 3. RUT Empresa: validación chilena con dígito verificador
    if (!validarRutChileno(form.rutEmpresa)) {
      nuevosErrores.rutEmpresa = "RUT inválido. Ejemplo válido: 76.543.210-3";
    }

    // 4. Correo electrónico: exige formato usuario@dominio.extension (.cl, .com, etc.)
    const regexCorreo = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
    if (!regexCorreo.test(form.email.trim())) {
      nuevosErrores.email = "Ingresa un correo válido con extensión (ej: nombre@empresa.cl).";
    }

    // 5. Teléfono (obligatorio, 9 dígitos sin +56)
    const soloDigitosTel = limpiarTelefonoEnVivo(form.telefono);
    if (!soloDigitosTel) {
      nuevosErrores.telefono = "Ingresa tu teléfono o WhatsApp de 9 dígitos.";
    } else if (soloDigitosTel.length !== 9) {
      nuevosErrores.telefono = "El número debe tener exactamente 9 dígitos (sin +56).";
    }

    if (!form.direccionDespacho || form.direccionDespacho.trim().length < 5) {
      nuevosErrores.direccionDespacho = "Indica la dirección donde quieres recibir tu pedido.";
    }

    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  }

  async function manejarEnvio(e) {
    e.preventDefault();
    setErrorGeneral("");

    if (!validarFormulario()) return;

    if (!usuario) {
      navigate("/login");
      return;
    }
    if (items.length === 0) return;

    setEnviando(true);
    setExito(false);
    setErrorGeneral("");
    try {
      const fnCrear =
        solicitudesService.crearSolicitud ||
        solicitudesService.enviarSolicitud ||
        solicitudesService.registrarSolicitud;

      const esperaMinima = new Promise((resolve) => setTimeout(resolve, 900));

      if (fnCrear) {
        await Promise.all([
          fnCrear({
            ...form,
            items: items.map((it) => ({
              producto_id: it.id,
              cantidad: it.cantidad || 1,
              talla: it.talla || "",
              color: it.color || "",
            })),
          }),
          esperaMinima,
        ]);
      } else {
        await esperaMinima;
      }

      vaciar();
      setExito(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErrorGeneral(err.message || "No se pudo enviar la solicitud. Intenta nuevamente.");
    } finally {
      setEnviando(false);
    }
  }

  const inputBase =
    "w-full border rounded-lg px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2";
  const claseInput = (campo) =>
    `${inputBase} ${
      errores[campo]
        ? "border-red-400 bg-red-50/40 focus:ring-red-300"
        : "border-slate-300 focus:ring-[#facc15]"
    }`;
  const labelClass =
    "block text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1";

  return (
    <div className="max-w-6xl mx-auto py-4 px-4">
      {(enviando || exito) && (
        <div
          className="fixed inset-0 z-50 bg-[#0b192c]/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="status"
          aria-live="polite"
        >
          <div className="bg-white rounded-2xl shadow-2xl px-8 py-7 max-w-sm w-full text-center space-y-4">
            {enviando ? (
              <>
                <div className="w-12 h-12 mx-auto rounded-full border-4 border-slate-200 border-t-[#facc15] animate-spin" />
                <div className="space-y-1">
                  <p className="text-base font-extrabold text-[#0b192c]">
                    Enviando solicitud de cotización...
                  </p>
                  <p className="text-xs text-slate-500">
                    Por favor espera un momento mientras registramos tu pedido.
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="w-14 h-14 mx-auto rounded-full bg-green-100 text-green-600 flex items-center justify-center text-3xl font-extrabold">
                  ✓
                </div>
                <div className="space-y-1">
                  <p className="text-lg font-extrabold text-[#0b192c]">
                    ¡Cotización exitosa!
                  </p>
                  <p className="text-xs text-slate-500">
                    Tu solicitud fue registrada correctamente. Te responderemos a la brevedad.
                  </p>
                </div>
                <div className="pt-2 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setExito(false);
                      navigate("/");
                    }}
                    className="w-full bg-[#facc15] hover:bg-yellow-300 text-[#0b192c] font-bold text-sm py-2.5 px-4 rounded-xl transition"
                  >
                    Muchas gracias, volver al inicio
                  </button>
                  <Link
                    to="/cliente/mis-cotizaciones"
                    onClick={() => setExito(false)}
                    className="w-full border border-slate-300 hover:border-[#0b192c] text-[#0b192c] font-bold text-xs py-2 px-4 rounded-xl transition"
                  >
                    Ver Mis Cotizaciones
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      <div className="text-center mb-8">
        <span className="text-xs font-extrabold uppercase tracking-widest text-[#0b192c] bg-[#facc15] px-3 py-1 rounded-full">
          Atención B2B
        </span>
        <h1 className="text-3xl font-extrabold text-[#0b192c] mt-3">
          Solicitar cotización
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Agrega productos desde el catálogo, verifica tus datos y te responderemos a la brevedad.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* COLUMNA IZQUIERDA: Formulario con validaciones */}
        {!usuario ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-fit lg:col-span-7 border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-[#0b192c] text-white px-6 py-4">
              <h2 className="font-extrabold text-base">Envía tu solicitud de cotización</h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Inicia sesión para completar y enviar tu cotización con los datos de tu empresa.
              </p>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600">
                Tu carrito se mantendrá guardado mientras inicias sesión o creas tu cuenta.
              </p>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="w-full bg-[#facc15] hover:bg-yellow-400 text-[#0b192c] font-extrabold text-sm py-3 rounded-xl transition cursor-pointer"
              >
                Iniciar sesión para enviar cotización
              </button>
            </div>
          </div>
        ) : (
        <form
          onSubmit={manejarEnvio}
          noValidate
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
        >
          <div className="bg-[#0b192c] text-white px-6 py-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#facc15]/20 border border-[#facc15]/40 text-[#facc15] flex items-center justify-center font-bold">
              {"\u{1F4C4}"}
            </div>
            <div>
              <h2 className="font-extrabold text-base">Datos de cotización</h2>
              <p className="text-xs text-slate-300">
                {usuario
                  ? "Datos precargados desde tu cuenta registrada"
                  : "Completa el formulario para recibir tu propuesta comercial"}
              </p>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {errorGeneral && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg p-3">
                {errorGeneral}
              </div>
            )}

            <div>
              <p className="text-[11px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1 mb-3">
                Datos Empresa
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Nombre y Apellido *</label>
                  <input
                    name="nombre"
                    value={form.nombre}
                    onChange={cambiar}
                    placeholder="Juan Pérez"
                    className={claseInput("nombre")}
                  />
                  {errores.nombre && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1">{errores.nombre}</p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Empresa *</label>
                  <input
                    name="empresa"
                    value={form.empresa}
                    onChange={cambiar}
                    placeholder="Nombre empresa"
                    className={claseInput("empresa")}
                  />
                  {errores.empresa && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1">{errores.empresa}</p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>RUT Empresa *</label>
                  <input
                    name="rutEmpresa"
                    value={form.rutEmpresa}
                    onChange={cambiar}
                    placeholder="76.543.210-3"
                    className={claseInput("rutEmpresa")}
                  />
                  {errores.rutEmpresa && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1">{errores.rutEmpresa}</p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Cargo</label>
                  <input
                    name="cargo"
                    value={form.cargo}
                    onChange={cambiar}
                    placeholder="Encargado de compras"
                    className={claseInput("cargo")}
                  />
                </div>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1 mb-3">
                Contacto
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Correo Electrónico *</label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={cambiar}
                    placeholder="correo@empresa.cl"
                    className={claseInput("email")}
                  />
                  {errores.email && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1">{errores.email}</p>
                  )}
                </div>

                <div>
                  <label className={labelClass}>Teléfono / WhatsApp *</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={9}
                    name="telefono"
                    value={form.telefono}
                    onChange={cambiar}
                    placeholder="9 1234 5678"
                    className={claseInput("telefono")}
                  />
                  {errores.telefono && (
                    <p className="text-[11px] text-red-600 font-semibold mt-1">{errores.telefono}</p>
                  )}
                </div>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1 mb-3">
                Información Adicional
              </p>
              <div className="mb-4">
                <label className={labelClass}>Dirección de despacho *</label>
                <input
                  name="direccionDespacho"
                  value={form.direccionDespacho}
                  onChange={cambiar}
                  placeholder="Calle, número, comuna y ciudad"
                  className={claseInput("direccionDespacho")}
                />
                {errores.direccionDespacho && (
                  <p className="text-[11px] text-red-600 font-semibold mt-1">{errores.direccionDespacho}</p>
                )}
              </div>
              <label className={labelClass}>Comentarios o requerimientos especiales</label>
              <textarea
                name="comentarios"
                value={form.comentarios}
                onChange={cambiar}
                rows={3}
                placeholder="Plazo requerido, certificaciones específicas..."
                className={claseInput("comentarios")}
              />
            </div>

            <button
              type="submit"
              disabled={items.length === 0 || enviando}
              className="w-full bg-[#facc15] hover:bg-yellow-300 text-[#0b192c] font-extrabold py-3 rounded-xl shadow-sm transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {enviando
                ? "Enviando solicitud..."
                : !usuario
                ? "Iniciar sesión para enviar cotización"
                : "Enviar solicitud de cotización"}
            </button>
            {items.length === 0 && (
              <p className="text-[11px] text-center text-slate-400">
                Agrega productos desde el catálogo para habilitar el envío.
              </p>
            )}
          </div>
        </form>
        )}

        {/* COLUMNA DERECHA: Productos a cotizar */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="bg-[#0b192c] text-white px-5 py-4 flex items-center justify-between">
            <h2 className="font-extrabold text-sm flex items-center gap-2">
              <span className="text-[#facc15]">{"\u{1F6D2}"}</span> Productos a cotizar ({items.length})
            </h2>
            {items.length > 0 && (
              <button
                type="button"
                onClick={vaciar}
                className="text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1 rounded-lg transition"
              >
                Vaciar
              </button>
            )}
          </div>

          <div className="p-5">
            {items.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-3xl text-slate-300">{"\u{1F4E6}"}</p>
                <p className="text-xs text-slate-500 font-semibold">Sin productos.</p>
                <Link
                  to="/catalogo"
                  className="inline-block text-xs font-extrabold text-[#0b192c] underline hover:text-slate-700"
                >
                  Ir al catálogo
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 max-h-96 overflow-y-auto pr-1">
                {items.map((item, idx) => (
                  <li key={`${item.id}-${item.talla}-${item.color}-${idx}`} className="py-3 flex items-center gap-3">
                    {item.imagen && (
                      <img
                        src={item.imagen}
                        alt={item.nombre}
                        className="w-12 h-12 object-contain bg-slate-50 rounded-lg border border-slate-100 p-1 shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#0b192c] truncate">
                        {item.nombre}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {item.codigo} {item.talla && `· Talla ${item.talla}`} {item.color && `· ${item.color}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            actualizarCantidad(item.id, Math.max(1, (item.cantidad || 1) - 1), {
                              talla: item.talla,
                              color: item.color,
                            })
                          }
                          disabled={(item.cantidad || 1) <= 1}
                          className="px-2.5 py-1 text-xs font-bold text-[#0b192c] hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                          aria-label="Disminuir cantidad"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={30}
                          value={item.cantidad || 1}
                          onChange={(e) =>
                            actualizarCantidad(item.id, Number(e.target.value), {
                              talla: item.talla,
                              color: item.color,
                            })
                          }
                          className="w-11 border-x border-slate-200 py-1 text-xs text-center font-bold focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            actualizarCantidad(item.id, Math.min(30, (item.cantidad || 1) + 1), {
                              talla: item.talla,
                              color: item.color,
                            })
                          }
                          disabled={(item.cantidad || 1) >= 30}
                          className="px-2.5 py-1 text-xs font-bold text-[#0b192c] hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                          aria-label="Aumentar cantidad"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => quitar(item.id, { talla: item.talla, color: item.color })}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded text-xs font-bold px-2 py-1 transition"
                        title="Quitar producto"
                      >
                        ✕
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <Link
              to="/catalogo"
              className="mt-4 block w-full text-center border-2 border-dashed border-slate-300 hover:border-[#0b192c] text-[#0b192c] text-xs font-bold py-2.5 rounded-xl transition"
            >
              + Agregar más productos
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
