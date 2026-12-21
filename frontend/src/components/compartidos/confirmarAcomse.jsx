import { createRoot } from "react-dom/client";

export function confirmarAcomse(mensaje, opciones = {}) {
  const {
    titulo = "Confirmar acción",
    textoConfirmar = "Confirmar",
    textoCancelar = "Cancelar",
    peligroso = true,
  } = opciones;

  return new Promise((resolve) => {
    const contenedor = document.createElement("div");
    document.body.appendChild(contenedor);
    const root = createRoot(contenedor);

    const cerrar = (resultado) => {
      document.removeEventListener("keydown", manejarTecla);
      root.unmount();
      contenedor.remove();
      resolve(resultado);
    };

    const manejarTecla = (e) => {
      if (e.key === "Escape") cerrar(false);
    };
    document.addEventListener("keydown", manejarTecla);

    root.render(
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-[2px] p-4"
        onClick={() => cerrar(false)}
      >
        <div
          className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-[#0b192c] text-white px-6 py-4 border-b-4 border-[#facc15] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="bg-white px-2 py-1 rounded-md flex items-center">
                <img src="/logo-acomse.png" alt="ACOMSE" className="h-5 w-auto object-contain" />
              </div>
              <h3 className="text-sm font-extrabold tracking-wide uppercase">
                {titulo}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => cerrar(false)}
              className="text-slate-300 hover:text-white text-lg leading-none px-1"
              aria-label="Cerrar"
            >
              ×
            </button>
          </div>

          <div className="px-6 py-5">
            <p className="text-sm text-slate-700 leading-relaxed">{mensaje}</p>
          </div>

          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => cerrar(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition"
            >
              {textoCancelar}
            </button>
            <button
              type="button"
              onClick={() => cerrar(true)}
              className={
                peligroso
                  ? "px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 shadow-sm transition"
                  : "px-4 py-2 rounded-xl text-xs font-bold text-[#0b192c] bg-[#facc15] hover:bg-yellow-400 shadow-sm transition"
              }
            >
              {textoConfirmar}
            </button>
          </div>
        </div>
      </div>
    );
  });
}
