import { useEffect, useState } from "react";
import {
  listarTransportistas,
  crearTransportista,
  actualizarTransportista,
} from "../../services/catalogo";

const VACIO = { nombre: "", rut: "", telefono: "", sitio_web: "" };

export default function AdminTransportistas() {
  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(VACIO);
  const [editandoId, setEditandoId] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState("");

  function cargar() {
    setCargando(true);
    return listarTransportistas()
      .then(setLista)
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false));
  }

  useEffect(() => {
    cargar();
  }, []);

  async function guardar(e) {
    e.preventDefault();
    setErrorForm("");
    if (!form.nombre.trim()) {
      return setErrorForm("Ingresa el nombre de la empresa transportista.");
    }
    setGuardando(true);
    try {
      const payload = {
        nombre: form.nombre.trim(),
        rut: form.rut.trim(),
        telefono: form.telefono.trim(),
        sitio_web: form.sitio_web.trim(),
      };
      if (editandoId) {
        await actualizarTransportista(editandoId, payload);
      } else {
        await crearTransportista(payload);
      }
      setForm(VACIO);
      setEditandoId(null);
      await cargar();
    } catch (err) {
      setErrorForm(err.message || "No se pudo guardar el transportista.");
    } finally {
      setGuardando(false);
    }
  }

  async function toggleActivo(item) {
    try {
      await actualizarTransportista(item.id, { activo: !item.activo });
      await cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  function editar(item) {
    setEditandoId(item.id);
    setForm({
      nombre: item.nombre || "",
      rut: item.rut || "",
      telefono: item.telefono || "",
      sitio_web: item.sitio_web || "",
    });
    setErrorForm("");
  }

  const inputCls =
    "w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-slate-900";

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Transportistas</h1>
        <p className="text-sm text-slate-500 mt-1">
          Administra las empresas de paquetería y despacho disponibles para los pedidos.
        </p>
      </div>

      <form
        onSubmit={guardar}
        className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 shadow-sm"
      >
        <h2 className="font-semibold text-slate-800">
          {editandoId ? "Editar transportista" : "Registrar transportista"}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Nombre empresa <span className="text-red-500">*</span>
            </label>
            <input
              className={inputCls}
              placeholder="Ej: Starken, Chilexpress..."
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">RUT (opcional)</label>
            <input
              className={inputCls}
              placeholder="Ej: 76.123.456-7"
              value={form.rut}
              onChange={(e) => setForm({ ...form, rut: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Teléfono (opcional)</label>
            <input
              className={inputCls}
              placeholder="+56 9 ..."
              value={form.telefono}
              onChange={(e) => setForm({ ...form, telefono: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Sitio web (opcional)</label>
            <input
              className={inputCls}
              placeholder="https://..."
              value={form.sitio_web}
              onChange={(e) => setForm({ ...form, sitio_web: e.target.value })}
            />
          </div>
        </div>

        {errorForm && <p className="text-sm text-red-600">{errorForm}</p>}

        <div className="flex justify-end gap-2">
          {editandoId && (
            <button
              type="button"
              onClick={() => {
                setEditandoId(null);
                setForm(VACIO);
                setErrorForm("");
              }}
              className="text-sm px-4 py-2 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            disabled={guardando}
            className="bg-slate-900 text-yellow-400 text-sm font-medium px-4 py-2 rounded-md hover:bg-slate-800 disabled:opacity-50"
          >
            {guardando ? "Guardando..." : editandoId ? "Actualizar" : "Agregar transportista"}
          </button>
        </div>
      </form>

      {error && <p className="text-sm text-red-700 bg-red-50 p-3 rounded-md">{error}</p>}

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
        {cargando ? (
          <p className="p-6 text-sm text-slate-500">Cargando transportistas...</p>
        ) : lista.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No hay transportistas registrados.</p>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-900 text-yellow-400 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Empresa</th>
                <th className="px-4 py-3">RUT</th>
                <th className="px-4 py-3">Teléfono</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {lista.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {t.nombre}
                    {t.sitio_web && (
                      <a
                        href={t.sitio_web}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-xs text-slate-500 hover:underline font-normal"
                      >
                        {t.sitio_web}
                      </a>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{t.rut || "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{t.telefono || "—"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded-full ${
                        t.activo
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {t.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => editar(t)}
                      className="text-xs font-medium text-slate-700 hover:text-slate-900 underline"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActivo(t)}
                      className="text-xs font-medium text-slate-700 hover:text-slate-900 underline"
                    >
                      {t.activo ? "Desactivar" : "Activar"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
