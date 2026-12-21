import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { consultarAsistente } from "../../services/asistente";
import { enviarMensaje } from "../../services/mensajes";
import { listarProductos } from "../../services/catalogo";
import { useCotizacion } from "../../context/CotizacionContext";

function FormularioDerivacion({ solicitudId, orientacion, antecedentes }) {
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState("");

  async function enviar(e) {
    e.preventDefault();
    setError("");
    if (!nombre.trim()) return setError("Ingresa tu nombre.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError("Ingresa un correo válido.");
    }
    setEnviando(true);
    try {
      await enviarMensaje({
        nombre: nombre.trim(),
        empresa: "Derivación Asistente IA",
        rutEmpresa: "",
        email: email.trim(),
        asunto: "Asesoría Técnica IA",
        sucursal: "Web",
        mensaje: [
          `Solicitud de asesoría N° ${solicitudId ?? "S/N"} derivada desde el chat IA.`,
          antecedentes
            ? [
                `Trabajo: ${antecedentes.tarea || "No indicado"}`,
                `Entorno: ${antecedentes.entorno || "No indicado"}`,
                `Tensión: ${antecedentes.tension_maxima != null ? `${antecedentes.tension_maxima} V` : "No indicada"}`,
                `Corriente: ${(antecedentes.tipo_corriente || "").toUpperCase() || "No indicada"}`,
                `Riesgo de arco: ${antecedentes.riesgo_arco ? "Sí" : "No"}`,
              ].join(" | ")
            : null,
          `Motivo: ${orientacion || "Sin detalle"}`,
        ]
          .filter(Boolean)
          .join("\n\n"),
      });
      setEnviado(true);
    } catch (err) {
      setError(err.message || "No se pudo enviar tu contacto.");
    } finally {
      setEnviando(false);
    }
  }

  if (enviado) {
    return (
      <p className="text-xs text-green-800 bg-green-50 border border-green-200 rounded-md p-2 mt-2">
        Datos enviados. Nuestro equipo técnico te contactará a la brevedad.
      </p>
    );
  }

  return (
    <form onSubmit={enviar} noValidate className="mt-2 bg-white border border-yellow-300 rounded-md p-2.5 space-y-2">
      <p className="text-xs font-semibold text-slate-700">
        Déjanos tu contacto para que una asesora te escriba:
      </p>
      <input
        type="text"
        placeholder="Tu nombre"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs"
      />
      <input
        type="email"
        placeholder="Tu correo electrónico"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs"
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={enviando}
        className="w-full bg-[#0b192c] text-white text-xs font-semibold py-1.5 rounded hover:bg-slate-800 disabled:opacity-50"
      >
        {enviando ? "Enviando..." : "Enviar datos a asesora"}
      </button>
    </form>
  );
}

const AVISO =
  "Orientación técnica preliminar. No sustituye la evaluación de riesgos de un prevencionista ni constituye autorización para ejecutar el trabajo.";

const PASOS = ["tarea", "entorno", "tension", "corriente", "arco"];

const PREGUNTAS = {
  tarea: "¿Qué trabajo vas a realizar? Descríbelo brevemente (por ejemplo: mantención de un tablero eléctrico).",
  entorno: "¿En qué entorno se realizará? (interior o exterior, húmedo o seco, en altura…)",
  tension: "¿Cuál es la tensión máxima de exposición, en voltios? Escribe solo el número (por ejemplo: 380).",
  corriente: "¿Qué tipo de corriente es?",
  arco: "¿Existe riesgo de arco eléctrico?",
};

const AYUDA = {
  tarea: "Este asistente está especializado únicamente en trabajos con riesgo eléctrico y EPP dieléctrico. Describe una tarea eléctrica (por ejemplo: mantención de un tablero eléctrico, empalme o red de media tensión).",
  entorno: "Por favor elige una de las opciones de entorno o indica si el trabajo es en interior/exterior, seco/húmedo o en altura.",
  tension: "No entendí la tensión. Escribe solo el número en voltios, sin símbolos ni decimales (por ejemplo: 13200).",
  corriente: "Responde si es corriente alterna (CA) o continua (CC).",
  arco: "Responde sí o no: ¿existe riesgo de arco eléctrico?",
};

const OPCIONES = {
  tarea: [
    { texto: "Mantención de tablero eléctrico", valor: "Mantención de tablero eléctrico" },
    { texto: "Instalación o revisión de empalme", valor: "Instalación o revisión de empalme" },
    { texto: "Trabajo en red de media tensión", valor: "Trabajo en red de media tensión" },
    { texto: "Cambio de ampolletas o iluminación", valor: "Cambio de ampolletas o iluminación" },
    { texto: "Reparación de circuitos o enchufes", valor: "Reparación de circuitos o enchufes" },
    { texto: "Maniobras en subestación o transformador", valor: "Maniobras en subestación o transformador" },
  ],
  entorno: [
    { texto: "Interior seco", valor: "Interior seco" },
    { texto: "Interior húmedo", valor: "Interior húmedo" },
    { texto: "Exterior", valor: "Exterior" },
    { texto: "En altura", valor: "En altura" },
  ],
  corriente: [
    { texto: "Corriente alterna (CA)", valor: "ca" },
    { texto: "Corriente continua (CC)", valor: "cc" },
  ],
  arco: [
    { texto: "Sí", valor: true },
    { texto: "No", valor: false },
  ],
};

function normalizarTexto(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function distanciaLevenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + costo);
    }
  }
  return dp[m][n];
}

const CHILENISMOS_ELECTRICOS = {
  bombillo: "ampolleta",
  bombillos: "ampolletas",
  bombilla: "ampolleta",
  bombillas: "ampolletas",
  apagador: "interruptor",
  apagadores: "interruptores",
  clavija: "enchufe",
  tomacorriente: "enchufe",
  contacto: "enchufe",
  breker: "autom\u00e1tico",
  breaker: "autom\u00e1tico",
  pastilla: "autom\u00e1tico",
  switch: "interruptor",
};

const VOCABULARIO_ELECTRICO = [
  "tablero", "el\u00e9ctrico", "el\u00e9ctrica", "empalme", "cable", "cableado", "circuito",
  "autom\u00e1tico", "diferencial", "subestaci\u00f3n", "l\u00ednea", "tensi\u00f3n", "voltaje",
  "corriente", "arco", "guante", "diel\u00e9ctrico", "p\u00e9rtiga", "casco", "bot\u00edn",
  "mantenci\u00f3n", "mantenimiento", "instalaci\u00f3n", "reparaci\u00f3n", "conexi\u00f3n",
  "ampolleta", "luminaria", "l\u00e1mpara", "soquete", "enchufe", "interruptor",
  "iluminaci\u00f3n", "motor", "transformador", "generador", "canalizaci\u00f3n", "tierra",
  "trabajo", "tablero", "tablero", "medidor", "poste", "faena", "foco", "luz", "epp",
  "trabajar", "trabajando", "cambiar", "instalar", "reparar", "revisar", "mantener", "conectar", "desconectar", "medir",
];

function sugerirCorreccionTarea(textoOriginal) {
  const tokens = textoOriginal.split(/(\s+)/);
  let huboChilenismo = false;
  let huboTypo = false;
  let palabraChilena = "";

  const corregidos = tokens.map((tok) => {
    if (!tok.trim()) return tok;
    const limpio = normalizarTexto(tok.replace(/[^a-zA-Z\u00c0-\u00ff]/g, ""));
    if (limpio.length < 4) return tok;

    // 1. Revisar chilenismos (ej. bombillo -> ampolleta)
    if (CHILENISMOS_ELECTRICOS[limpio]) {
      huboChilenismo = true;
      palabraChilena = CHILENISMOS_ELECTRICOS[limpio];
      return tok.replace(/[a-zA-Z\u00c0-\u00ff]+/, CHILENISMOS_ELECTRICOS[limpio]);
    }

    // 2. Revisar errores de escritura (ej. tavlero -> tablero, travajo -> trabajo)
    const exacto = VOCABULARIO_ELECTRICO.some((v) => {
      const vn = normalizarTexto(v);
      return vn === limpio || `${vn}s` === limpio || `${vn}es` === limpio;
    });
    if (exacto) return tok;

    let mejor = null;
    let mejorDist = 99;
    for (const v of VOCABULARIO_ELECTRICO) {
      const vn = normalizarTexto(v);
      const maxDist = vn.length >= 6 ? 2 : 1;
      const d = distanciaLevenshtein(limpio, vn);
      if (d <= maxDist && d < mejorDist) {
        mejorDist = d;
        mejor = v;
      }
    }
    if (mejor) {
      huboTypo = true;
      return tok.replace(/[a-zA-Z\u00c0-\u00ff]+/, mejor);
    }
    return tok;
  });

  if (!huboChilenismo && !huboTypo) return null;
  const fraseCorregida = corregidos.join("").trim();
  if (normalizarTexto(fraseCorregida) === normalizarTexto(textoOriginal)) return null;

  const mensaje = huboChilenismo
    ? `En Chile solemos decir "${palabraChilena}". \u00bfQuisiste decir "${fraseCorregida}"?`
    : `\u00bfQuisiste decir "${fraseCorregida}"?`;

  return { fraseCorregida, mensaje };
}

function interpretar(paso, texto) {
  const t = texto.trim();
  if (!t) return { ok: false };
  if (paso === "tarea") {
    const low = normalizarTexto(t);
    const esSaludo = /^(hola+|holi+|buenas?( tardes?| noches?)?|buenos dias?|hey+|saludos?|que tal|wena|alo)([!\u00a1.,?\s]*)$/i.test(low);
    if (esSaludo) {
      return {
        ok: false,
        respuesta: "\u00a1Hola! Qu\u00e9 gusto saludarte. Soy el asistente t\u00e9cnico de ACOMSE en seguridad el\u00e9ctrica y EPP diel\u00e9ctrico. Elige una de las opciones o descr\u00edbeme qu\u00e9 trabajo el\u00e9ctrico vas a realizar.",
      };
    }

    // Revisar si hay chilenismo o error de escritura antes de aceptar o rechazar
    const sug = sugerirCorreccionTarea(t);
    if (sug) {
      return {
        ok: false,
        respuesta: sug.mensaje,
        sugerencia: sug.fraseCorregida,
      };
    }

    const palabrasElectricas = [
      "electric", "tension", "volt", "corriente",
      "tablero", "empalme", "cable", "circuito", "breaker", "automatico",
      "diferencial", "subestacion", "linea", "media tension",
      "alta tension", "baja tension", "arco", "epp", "guante", "dielectric",
      "pertiga", "casco", "calzado", "botin",
      "mantencion", "mantenimiento", "instalacion", "reparacion",
      "conexion", "ampolleta", "foco", "luminaria",
      "lampara", "soquete", "enchufe", "toma", "interruptor", "luz",
      "iluminacion", "motor", "transformador", "generador", "canalizacion",
      "tierra", "medidor", "poste"
    ];
    const esElectrico =
      palabrasElectricas.some((k) => low.includes(k)) ||
      /\b\d+\s*(v|kv|ac|dc|ca|cc|w|kw)\b/i.test(low);

    if (!esElectrico) return { ok: false };
    return { ok: true, valor: t.slice(0, 120) };
  }
  if (paso === "entorno") {
    const low = normalizarTexto(t);
    const palabrasEntorno = [
      "interior", "exterior", "seco", "seca", "humed", "altura", "intemperie",
      "lluvia", "mojad", "agua", "subterran", "techo", "poste", "torre",
      "bodega", "planta", "taller", "casa", "edificio", "calle", "campo",
      "mina", "faena", "confinado", "camara", "sala", "aire libre", "abierto", "cerrado"
    ];
    const esEntornoValido = palabrasEntorno.some((k) => low.includes(k));
    if (!esEntornoValido) return { ok: false };
    return { ok: true, valor: t.slice(0, 100) };
  }
  if (paso === "tension") {
    const num = parseInt(t.replace(/[^\d]/g, ""), 10);
    if (!num || num <= 0) return { ok: false };
    return { ok: true, valor: num };
  }
  if (paso === "corriente") {
    const low = normalizarTexto(t);
    if (low.includes("continua") || low === "cc" || low === "dc") return { ok: true, valor: "cc" };
    if (low.includes("alterna") || low === "ca" || low === "ac") return { ok: true, valor: "ca" };
    return { ok: false };
  }
  if (paso === "arco") {
    const low = normalizarTexto(t);
    if (["si", "s", "yes", "true", "1"].includes(low)) return { ok: true, valor: true };
    if (["no", "n", "false", "0"].includes(low)) return { ok: true, valor: false };
    return { ok: false };
  }
  return { ok: true, valor: t };
}

function pesosV(v) {
  return v != null ? `${Number(v).toLocaleString("es-CL")} V` : "—";
}

function construirHistorial(listaMensajes) {
  return listaMensajes
    .map((m) => ({
      rol: m.de === "usuario" ? "usuario" : "asistente",
      texto: m.resultado ? (m.resultado.orientacion ?? "") : (m.texto ?? ""),
    }))
    .filter((t) => t.texto.trim() !== "")
    .slice(-10);
}

function Resultado({ r, agregados, onAgregar }) {
  const [verDetalles, setVerDetalles] = useState(false);
  const v = r.validacion_tecnica ?? {};
  const coloresReales = Array.from(
    new Set(
      (r.productos_sugeridos ?? [])
        .flatMap((p) => (Array.isArray(p.colores) ? p.colores : []))
        .filter(Boolean)
    )
  );
  const voltajeCC =
    v.voltaje_maximo_cc ??
    (v.voltaje_maximo != null ? Math.round(Number(v.voltaje_maximo) * 1.5) : null);
  return (
    <div className="space-y-3">
      <p className="whitespace-pre-line">{r.orientacion}</p>

      {v.es_valido && (
        <div className="bg-white border border-slate-200 rounded-md p-2.5 text-xs">
          <p className="text-[11px] text-slate-600 mb-1.5">
            <span className="font-semibold text-[#0b192c]">Normativa y clase:</span>{" "}
            {v.clase_recomendada} · {v.fuente || "IEC 60903 / ASTM D120-22"}
          </p>
          <button
            type="button"
            onClick={() => setVerDetalles((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 font-semibold text-[#0b192c] hover:text-slate-700 transition cursor-pointer"
          >
            <span>Detalles técnicos</span>
            <span className="text-[11px] font-bold text-slate-500">
              {verDetalles ? "Ocultar" : "Mostrar"}
            </span>
          </button>

          {verDetalles && (
            <dl className="mt-2.5 pt-2.5 border-t border-slate-100 space-y-1">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Clase recomendada</dt>
                <dd className="font-semibold">{v.clase_recomendada}</dd>
              </div>
              {coloresReales.length > 0 && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Color del producto</dt>
                  <dd className="font-medium">{coloresReales.join(", ")}</dd>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Tensión máxima CA</dt>
                <dd className="font-medium">{pesosV(v.voltaje_maximo)} CA</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Tensión máxima CC</dt>
                <dd className="font-medium">{pesosV(voltajeCC)} CC</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Fuente</dt>
                <dd className="font-medium text-right">{v.fuente}</dd>
              </div>
            </dl>
          )}
        </div>
      )}

      {r.derivada_a_asesora && (
        <div className="text-xs text-yellow-800 bg-yellow-100 rounded-md p-2">
          <p>
            Tu caso fue derivado a una asesora técnica (solicitud N° {r.solicitud_asesoria_id}). Mientras tanto,
            no uses este resultado como autorización para ejecutar el trabajo.
          </p>
          <FormularioDerivacion solicitudId={r.solicitud_asesoria_id} orientacion={r.orientacion} antecedentes={r.antecedentes} />
        </div>
      )}

      {r.productos_sugeridos?.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-600 mb-1">Productos disponibles en el catálogo</p>
          <ul className="space-y-2">
            {r.productos_sugeridos.map((p) => (
              <li key={p.id} className="bg-white border border-slate-200 rounded-md p-2 text-xs flex items-center justify-between gap-2">
                <span>
                  <span className="font-medium">{p.nombre}</span>
                  <span className="block text-slate-400">{p.codigo}</span>
                </span>
                {agregados.has(p.id) ? (
                  <Link to="/cotizacion" className="text-green-700 font-medium whitespace-nowrap hover:underline">
                    Agregado · ver
                  </Link>
                ) : (
                  <button
                    onClick={() => onAgregar(p)}
                    className="text-blue-600 font-medium border border-blue-600 rounded px-2 py-1 whitespace-nowrap hover:bg-blue-50"
                  >
                    Agregar a cotización
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function IconoRobotCasco({ className = "w-5 h-5 shrink-0" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="12" y1="2" x2="12" y2="4.5" className="text-[#facc15]" />
      <circle cx="12" cy="1.8" r="1.1" fill="#facc15" stroke="none" />
      <path d="M5.5 10.5a6.5 6.5 0 0 1 13 0" fill="#facc15" stroke="#facc15" />
      <line x1="4" y1="10.8" x2="20" y2="10.8" className="text-[#facc15]" />
      <rect x="6" y="10.8" width="12" height="9.2" rx="3" />
      <circle cx="9.8" cy="15.2" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="14.2" cy="15.2" r="1.1" fill="currentColor" stroke="none" />
      <line x1="9.5" y1="18" x2="14.5" y2="18" />
    </svg>
  );
}

function MascotaRobotCasco({ className = "w-11 h-11 shrink-0" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Fondo suave redondeado */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#fef9c3" stroke="#facc15" strokeWidth="2" />

      {/* Sombra en el piso */}
      <ellipse cx="32" cy="55.5" rx="14" ry="2.8" fill="#fde047" />

      {/* Piernas y pies */}
      <rect x="21" y="45" width="5" height="6" rx="2" fill="#cbd5e1" stroke="#0b192c" strokeWidth="2" />
      <rect x="38" y="45" width="5" height="6" rx="2" fill="#cbd5e1" stroke="#0b192c" strokeWidth="2" />
      <rect x="17.5" y="50" width="11" height="5.5" rx="2.5" fill="#e2e8f0" stroke="#0b192c" strokeWidth="2" />
      <rect x="35.5" y="50" width="11" height="5.5" rx="2.5" fill="#e2e8f0" stroke="#0b192c" strokeWidth="2" />

      {/* Torso */}
      <rect x="21" y="34" width="22" height="12" rx="4" fill="#f1f5f9" stroke="#0b192c" strokeWidth="2" />
      {/* Emblema central */}
      <polygon points="32,37 36,39.5 32,43 28,39.5" fill="#ef4444" stroke="#0b192c" strokeWidth="1.5" />

      {/* Brazo izquierdo y llave inglesa */}
      <path d="M21 36.5L15 39" stroke="#0b192c" strokeWidth="5" strokeLinecap="round" />
      <path d="M21 36.5L15 39" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M14 33.5L47 33.5"
        stroke="#0b192c"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path
        d="M14 33.5L47 33.5"
        stroke="#cbd5e1"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Boca de llave inglesa a la derecha */}
      <circle cx="49.5" cy="33.5" r="4.5" fill="#e2e8f0" stroke="#0b192c" strokeWidth="2" />
      <path d="M51.2 31.8L54.2 33.5L51.2 35.2" fill="#fef9c3" />

      {/* Brazo derecho en cintura */}
      <path d="M43 36.5L48.5 40.5L44 43" stroke="#0b192c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M43 36.5L48.5 40.5L44 43" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Cabeza / visor */}
      <rect x="19" y="16.5" width="26" height="16.5" rx="6" fill="#e2e8f0" stroke="#0b192c" strokeWidth="2" />
      <rect x="22" y="19.5" width="20" height="10.5" rx="3.5" fill="#0b192c" />

      {/* Ojos y sonrisa luminosos */}
      <circle cx="27.5" cy="23.5" r="2.1" fill="#22d3ee" />
      <circle cx="36.5" cy="23.5" r="2.1" fill="#22d3ee" />
      <path d="M28.5 27.2Q32 29.5 35.5 27.2" stroke="#22d3ee" strokeWidth="1.8" strokeLinecap="round" fill="none" />

      {/* Casco amarillo de seguridad */}
      <path
        d="M18.5 17.5C18.5 10.5 24.5 7 32 7C39.5 7 45.5 10.5 45.5 17.5Z"
        fill="#facc15"
        stroke="#0b192c"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Nervadura central del casco */}
      <path d="M32 7.5V17" stroke="#eab308" strokeWidth="2" />
      {/* Ala del casco */}
      <rect x="15.5" y="16.5" width="33" height="3" rx="1.5" fill="#facc15" stroke="#0b192c" strokeWidth="1.8" />
    </svg>
  );
}

export default function AsistenteChat() {
  const { agregar } = useCotizacion();
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState([]);
  const [indice, setIndice] = useState(0);
  const [datos, setDatos] = useState({});
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [agregados, setAgregados] = useState(new Set());
  const contador = useRef(0);
  const fin = useRef(null);

  function nuevoMensaje(m) {
    contador.current += 1;
    return { id: contador.current, ...m };
  }

  function publicar(...items) {
    setMensajes((actuales) => [...actuales, ...items.map(nuevoMensaje)]);
  }

  function reiniciar() {
    setIndice(0);
    setDatos({});
    setTexto("");
    setAgregados(new Set());
    setMensajes([
      nuevoMensaje({
        de: "bot",
        texto:
          "Hola, soy el asistente de ACOMSE. Te haré unas preguntas sobre tu trabajo para orientarte sobre qué protección podrías necesitar.",
      }),
      nuevoMensaje({ de: "bot", texto: PREGUNTAS.tarea }),
    ]);
  }

  useEffect(() => {
    if (abierto && mensajes.length === 0) reiniciar();
  }, [abierto]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fin.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensajes, enviando]);

  const terminado = indice >= PASOS.length;
  const paso = PASOS[indice];

  async function consultar(d) {
    setEnviando(true);
    try {
      const r = await consultarAsistente({
        tarea: d.tarea,
        entorno: d.entorno,
        tension_maxima: d.tension,
        tipo_corriente: d.corriente,
        riesgo_arco: d.arco,
        consulta: d.tarea,
      });
      publicar({ de: "bot", resultado: r });
    } catch (e) {
      publicar({
        de: "bot",
        texto:
          e.estado === 429
            ? "Alcanzaste el límite de consultas por minuto. Espera un momento y vuelve a intentarlo. Mientras tanto puedes revisar el catálogo y enviar tu solicitud de cotización."
            : `${e.message} Mientras tanto puedes revisar el catálogo y enviar tu solicitud de cotización.`,
      });
    } finally {
      setEnviando(false);
      setIndice(PASOS.length);
    }
  }

  async function consultarSeguimiento(preguntaUsuario, historialActual) {
    setEnviando(true);
    try {
      const r = await consultarAsistente({
        tarea: datos.tarea,
        entorno: datos.entorno,
        tension_maxima: datos.tension,
        tipo_corriente: datos.corriente,
        riesgo_arco: datos.arco,
        consulta: preguntaUsuario,
        historial: historialActual,
      });
      publicar({ de: "bot", texto: r.orientacion });
    } catch (e) {
      publicar({
        de: "bot",
        texto:
          e.estado === 429
            ? "Alcanzaste el límite de consultas por minuto. Espera un momento y vuelve a intentarlo."
            : `${e.message} Puedes continuar revisando el catálogo o reiniciar la asesoría.`,
      });
    } finally {
      setEnviando(false);
    }
  }

  function responder(textoUsuario, valor) {
    if (enviando) return;

    // RF 033: preguntas de seguimiento manteniendo el contexto de la sesión
    if (terminado) {
      const limpia = textoUsuario.trim();
      if (!limpia) return;
      const historialActual = construirHistorial(mensajes);
      publicar({ de: "usuario", texto: limpia });
      setTexto("");
      consultarSeguimiento(limpia, historialActual);
      return;
    }

    const interpretado = valor !== undefined ? { ok: true, valor } : interpretar(paso, textoUsuario);
    publicar({ de: "usuario", texto: textoUsuario });
    setTexto("");

    if (!interpretado.ok) {
      publicar({
        de: "bot",
        texto: interpretado.respuesta || AYUDA[paso],
        sugerencia: interpretado.sugerencia || null,
      });
      return;
    }

    const nuevos = { ...datos, [paso]: interpretado.valor };
    setDatos(nuevos);

    if (indice + 1 < PASOS.length) {
      setIndice(indice + 1);
      publicar({ de: "bot", texto: PREGUNTAS[PASOS[indice + 1]] });
    } else {
      consultar(nuevos);
    }
  }

  async function agregarProducto(p) {
    try {
      const { productos } = await listarProductos({ busqueda: p.codigo });
      const producto = productos.find((x) => x.id === p.id) ?? productos[0];
      if (!producto) return;
      agregar(producto, { talla: producto.tallas[0] ?? "", color: producto.colores[0] ?? "" });
      setAgregados((s) => new Set(s).add(p.id));
    } catch {
      publicar({ de: "bot", texto: "No pude agregar el producto. Inténtalo desde el catálogo." });
    }
  }

  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="fixed bottom-4 right-4 z-50 group flex items-center gap-2.5 bg-[#0b192c] text-white border-2 border-[#facc15] pl-1.5 pr-4 py-1.5 rounded-2xl shadow-xl hover:bg-slate-900 hover:-translate-y-0.5 transition"
      >
        <MascotaRobotCasco className="w-11 h-11 rounded-xl group-hover:scale-105 transition" />
        <span className="text-left leading-tight">
          <span className="block text-[10px] uppercase tracking-wider font-bold text-[#facc15]">ACOMSE</span>
          <span className="block text-xs sm:text-sm font-bold text-white">Asistente técnico</span>
        </span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[23.5rem] max-w-[calc(100vw-2rem)] h-[35rem] max-h-[82vh] bg-slate-50 border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
      <div className="flex items-center justify-between bg-[#0b192c] text-white px-4 py-3 border-b-2 border-[#facc15]">
        <div className="flex items-center gap-2.5 min-w-0">
          <MascotaRobotCasco className="w-8 h-8 rounded-lg" />
          <div className="leading-tight truncate">
            <span className="block font-extrabold text-sm text-white truncate">Asistente técnico</span>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#facc15]">ACOMSE</span>
          </div>
        </div>
        <div className="flex items-center gap-2.5 text-xs shrink-0">
          <button type="button" onClick={reiniciar} className="text-slate-300 hover:text-[#facc15] font-semibold transition">Reiniciar conversación</button>
          <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar" className="w-7 h-7 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 text-base leading-none transition">×</button>
        </div>
      </div>

      <p className="text-[11px] leading-snug text-amber-950 bg-amber-50 border-b border-amber-200/80 px-3.5 py-2">{AVISO}</p>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-sm">
        {mensajes.map((m) =>
          m.de === "usuario" ? (
            <div key={m.id} className="flex justify-end">
              <p className="bg-[#0b192c] text-white rounded-2xl rounded-br-sm px-3.5 py-2.5 max-w-[85%] shadow-sm">{m.texto}</p>
            </div>
          ) : (
            <div key={m.id} className="bg-slate-200 text-slate-800 rounded-lg px-3 py-2 max-w-[92%]">
              {m.resultado ? (
                <Resultado r={m.resultado} agregados={agregados} onAgregar={agregarProducto} />
              ) : (
                <div>
                  <p className="whitespace-pre-line">{m.texto}</p>
                  {m.sugerencia && !terminado && !enviando && (
                    <button
                      type="button"
                      onClick={() => responder(m.sugerencia, m.sugerencia)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold bg-[#facc15] text-[#0b192c] hover:bg-yellow-400 px-3 py-1 rounded-full shadow-2xs transition cursor-pointer"
                    >
                      Sí, usar &ldquo;{m.sugerencia}&rdquo;
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        )}

        {!terminado && !enviando && OPCIONES[paso] && (
          <div className="flex flex-wrap gap-2">
            {OPCIONES[paso].map((o) => (
              <button
                key={o.texto}
                onClick={() => responder(o.texto, o.valor)}
                className="text-xs font-semibold border border-[#0b192c]/25 text-[#0b192c] bg-white rounded-full px-3 py-1 hover:bg-[#facc15] hover:border-[#facc15] shadow-2xs transition"
              >
                {o.texto}
              </button>
            ))}
          </div>
        )}

        {enviando && <p className="text-slate-500 text-xs"><span className="inline-flex items-center gap-2 text-slate-500">
            <svg
              width="42"
              height="32"
              viewBox="0 0 46 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="Asistente trabajando"
            >
              {/* Antena */}
              <line x1="14" y1="6" x2="14" y2="10" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
              <circle cx="14" cy="5" r="2" fill="#facc15" stroke="#0f172a" strokeWidth="1.2" />
              {/* Cabeza del robot */}
              <rect x="5" y="10" width="18" height="13" rx="3" fill="#0f172a" />
              <circle cx="10.5" cy="16" r="1.7" fill="#facc15" />
              <circle cx="17.5" cy="16" r="1.7" fill="#facc15" />
              {/* Cuerpo */}
              <rect x="7" y="24" width="14" height="8" rx="2" fill="#334155" />
              {/* Soporte de la manivela */}
              <rect x="31" y="29" width="8" height="3" rx="1" fill="#475569" />
              <line x1="35" y1="29" x2="35" y2="22" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
              {/* Rueda base */}
              <circle cx="35" cy="22" r="5" fill="#e2e8f0" stroke="#475569" strokeWidth="1.8" />
              {/* Manivela girando 360 grados */}
              <g>
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  from="0 35 22"
                  to="360 35 22"
                  dur="1.1s"
                  repeatCount="indefinite"
                />
                <line x1="35" y1="22" x2="35" y2="13" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="35" cy="13" r="2.4" fill="#facc15" stroke="#0f172a" strokeWidth="1.2" />
              </g>
              {/* Brazo del robot acompa?ando el giro */}
              <g>
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  values="-16 21 26; 16 21 26; -16 21 26"
                  dur="1.1s"
                  repeatCount="indefinite"
                />
                <line x1="21" y1="26" x2="33" y2="18" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
              </g>
            </svg>
            <span className="text-xs font-medium">Procesando...</span>
          </span></p>}

        {terminado && !enviando && (
          <div className="flex flex-wrap gap-3 text-xs">
            <button onClick={reiniciar} className="text-[#0b192c] font-bold hover:underline">
              Reiniciar asesoría
            </button>
            <Link to="/" className="text-[#0b192c] font-bold hover:underline">Ir al catálogo</Link>
          </div>
        )}
        <div ref={fin} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (texto.trim()) responder(texto, undefined);
        }}
        className="flex gap-2 border-t border-slate-200 bg-white p-3"
      >
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          disabled={enviando}
          placeholder={terminado ? "Haz una pregunta de seguimiento…" : "Escribe tu respuesta…"}
          className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#facc15] focus:border-[#0b192c] disabled:bg-slate-100"
        />
        <button
          type="submit"
          disabled={enviando || !texto.trim()}
          className="bg-[#facc15] text-[#0b192c] text-sm font-bold px-3.5 rounded-xl hover:bg-yellow-400 transition disabled:opacity-50"
        >
          Enviar
        </button>
      </form>
    </div>
  );
}
