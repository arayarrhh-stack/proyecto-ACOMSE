import { useEffect, useState } from "react";

export function abrirVisorDocumento({ url, nombre, esPdf = true, esBlobUrl = false }) {
  window.dispatchEvent(
    new CustomEvent("acomse:ver-documento", {
      detail: { url, nombre, esPdf, esBlobUrl },
    })
  );
}

export default function VisorDocumentoGlobal() {
  const [doc, setDoc] = useState(null);

  useEffect(() => {
    function onAbrir(e) {
      setDoc((anterior) => {
        if (anterior?.esBlobUrl && anterior.url) {
          URL.revokeObjectURL(anterior.url);
        }
        return e.detail;
      });
    }
    window.addEventListener("acomse:ver-documento", onAbrir);
    return () => window.removeEventListener("acomse:ver-documento", onAbrir);
  }, []);

  useEffect(() => {
    if (!doc) return;
    function onKeyDown(e) {
      if (e.key === "Escape") cerrar();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [doc]);

  function cerrar() {
    setDoc((anterior) => {
      if (anterior?.esBlobUrl && anterior.url) {
        URL.revokeObjectURL(anterior.url);
      }
      return null;
    });
  }

  async function descargar() {
    if (!doc) return;
    if (doc.esBlobUrl) {
      const a = document.createElement("a");
      a.href = doc.url;
      a.download = doc.nombre || "documento.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    try {
      const resp = await fetch(doc.url);
      if (!resp.ok) throw new Error("No se pudo descargar");
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = doc.nombre || "documento";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(doc.url, "_blank", "noopener,noreferrer");
    }
  }

  if (!doc) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/60 flex items-center justify-center p-4"
      onClick={cerrar}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-slate-200">
          <p className="text-sm font-bold text-[#0b192c] truncate">{doc.nombre}</p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={descargar}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
            >
              Descargar
            </button>
            <button
              type="button"
              onClick={cerrar}
              className="border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold px-3 py-2 rounded-xl transition"
            >
              Cerrar
            </button>
          </div>
        </div>
        <div className="p-4 bg-slate-100 overflow-auto flex-1 flex items-center justify-center">
          {doc.esPdf ? (
            <iframe
              src={doc.url}
              title={doc.nombre}
              className="w-full h-[75vh] rounded-lg border border-slate-200 bg-white"
            />
          ) : (
            <img
              src={doc.url}
              alt={doc.nombre}
              className="max-h-[75vh] max-w-full rounded-lg shadow object-contain"
            />
          )}
        </div>
      </div>
    </div>
  );
}