import { useEffect, useState } from "react";

const EVENTO_TOAST = "acomse:toast";

export function notificarExito(mensaje = "Guardado con \u00e9xito") {
  window.dispatchEvent(
    new CustomEvent(EVENTO_TOAST, { detail: { tipo: "exito", mensaje } })
  );
}

export function notificarError(mensaje = "Ocurri\u00f3 un error al guardar") {
  window.dispatchEvent(
    new CustomEvent(EVENTO_TOAST, { detail: { tipo: "error", mensaje } })
  );
}

export default function ToastGlobal() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const manejar = (e) => {
      const id = Date.now() + Math.random();
      const { tipo = "exito", mensaje = "Guardado con \u00e9xito" } = e.detail || {};
      setToasts((prev) => [...prev, { id, tipo, mensaje }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    };

    window.addEventListener(EVENTO_TOAST, manejar);
    return () => window.removeEventListener(EVENTO_TOAST, manejar);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold transition-all ${
            t.tipo === "error"
              ? "bg-red-600 text-white border-red-500"
              : "bg-slate-900 text-white border-emerald-500/40"
          }`}
        >
          <span
            className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
              t.tipo === "error"
                ? "bg-white/20 text-white"
                : "bg-emerald-500 text-slate-950"
            }`}
          >
            {t.tipo === "error" ? "!" : "\u2713"}
          </span>
          <span>{t.mensaje}</span>
          <button
            type="button"
            onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
            className="ml-2 text-white/60 hover:text-white text-base leading-none"
            aria-label="Cerrar notificaci\u00f3n"
          >
            {"\u00d7"}
          </button>
        </div>
      ))}
    </div>
  );
}
