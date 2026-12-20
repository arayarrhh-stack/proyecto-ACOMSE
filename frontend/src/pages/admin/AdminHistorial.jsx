import { useEffect, useMemo, useState } from "react";
import { pedir } from "../../services/api";

const POR_PAGINA = 10;

const BADGE_ACCION = {
  CREAR: "bg-emerald-100 text-emerald-800 border-emerald-200",
  EDITAR: "bg-amber-100 text-amber-800 border-amber-200",
  ELIMINAR: "bg-red-100 text-red-800 border-red-200",
};

function normalizar(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function formatearFecha(iso) {
  try {
    return new Date(iso).toLocaleString("es-CL", {
      dateStyle: "short",
      timeStyle: "medium",
    });
  } catch {
    return iso || "";
  }
}

function separarMotivo(detalle) {
  const texto = String(detalle || "");
  const separador = " | Motivo: ";
  const idx = texto.indexOf(separador);
  if (idx === -1) return { resumen: texto || "Acción registrada", motivo: "" };
  return {
    resumen: texto.slice(0, idx),
    motivo: texto.slice(idx + separador.length).trim(),
  };
}

export default function AdminHistorial() {
  const [registros, setRegistros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [paginaActual, setPaginaActual] = useState(1);
  const [motivoSeleccionado, setMotivoSeleccionado] = useState(null);

  async function cargarHistorial() {
    setCargando(true);
    setError("");
    try {
      const data = await pedir("/api/usuarios/historial/");
      setRegistros(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Error al consultar el historial.");
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarHistorial();
  }, []);

  const registrosFiltrados = useMemo(() => {
    const palabras = normalizar(busqueda.trim()).split(/\s+/).filter(Boolean);
    if (palabras.length === 0) return registros;

    return registros.filter((r) => {
      const textoFila = [
        formatearFecha(r.fecha),
        r.fecha,
        r.usuario_nombre,
        r.accion,
        r.modulo,
        r.detalle,
      ]
        .map(normalizar)
        .join(" ");

      return palabras.every((palabra) => textoFila.includes(palabra));
    });
  }, [registros, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(registrosFiltrados.length / POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas);
  const indiceInicio = (paginaSegura - 1) * POR_PAGINA;
  const registrosPagina = registrosFiltrados.slice(indiceInicio, indiceInicio + POR_PAGINA);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0b192c]">Historial de Acciones</h1>
          <p className="text-sm text-slate-600">
            Registro automático de todas las acciones realizadas por administradores en la plataforma.
          </p>
        </div>
        <button
          type="button"
          onClick={cargarHistorial}
          className="bg-[#0b192c] hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition self-start"
        >
          Actualizar
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={busqueda}
          onChange={(e) => { setBusqueda(e.target.value); setPaginaActual(1); }}
          placeholder="Buscar por fecha, administrador, acción, módulo o detalle..."
          className="flex-1 border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#0b192c]"
        />
        {busqueda && (
          <button
            type="button"
            onClick={() => { setBusqueda(""); setPaginaActual(1); }}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold px-4 py-2 rounded-xl transition"
          >
            Limpiar
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-4">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3 px-4">Fecha y Hora</th>
                <th className="py-3 px-4">Administrador</th>
                <th className="py-3 px-4">Acción</th>
                <th className="py-3 px-4">Módulo</th>
                <th className="py-3 px-4">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {cargando ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Cargando historial...
                  </td>
                </tr>
              ) : registrosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    {busqueda.trim()
                      ? "No se encontraron coincidencias para tu búsqueda."
                      : "Aún no hay cambios registrados. Realiza una acción en el panel para verla aquí."}
                  </td>
                </tr>
              ) : (
                registrosPagina.map((r) => {
                  const { resumen, motivo } = separarMotivo(r.detalle);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600">
                        {formatearFecha(r.fecha)}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#0b192c]">
                        {r.usuario_nombre}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                            BADGE_ACCION[r.accion] || "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {r.accion}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700 font-medium">{r.modulo}</td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm text-slate-800 font-medium">
                            {resumen}
                          </span>
                          {motivo && (
                            <button
                              type="button"
                              onClick={() =>
                                setMotivoSeleccionado({
                                  resumen,
                                  motivo,
                                  administrador: r.usuario_nombre,
                                  fecha: formatearFecha(r.fecha),
                                })
                              }
                              className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition"
                            >
                              Ver motivo
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!cargando && registrosFiltrados.length > POR_PAGINA && (
          <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <span>
              Mostrando{" "}
              <strong className="text-slate-800">{indiceInicio + 1}</strong>?
              <strong className="text-slate-800">
                {Math.min(indiceInicio + POR_PAGINA, registrosFiltrados.length)}
              </strong>{" "}
              de{" "}
              <strong className="text-slate-800">
                {registrosFiltrados.length}
              </strong>{" "}
              cambios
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

      {motivoSeleccionado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-[#0b192c]">
                Motivo de eliminación
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {motivoSeleccionado.fecha} • Por{" "}
                <span className="font-semibold text-slate-700">
                  {motivoSeleccionado.administrador}
                </span>
              </p>
            </div>

            <p className="text-sm font-semibold text-slate-800">
              {motivoSeleccionado.resumen}
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm text-slate-700 whitespace-pre-wrap">
              {motivoSeleccionado.motivo}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMotivoSeleccionado(null)}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0b192c] hover:bg-slate-800 rounded-xl transition"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
