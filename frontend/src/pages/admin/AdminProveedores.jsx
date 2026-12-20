import { useEffect, useState } from "react";
import { listarProveedores, crearProveedor } from "../../services/catalogo";
import { validarRut } from "../../utils/rut";
import { notificarExito } from "../../components/compartidos/ToastGlobal";

const campo =
  "w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#facc15]";

export default function AdminProveedores() {
  const [proveedores, setProveedores] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [razonSocial, setRazonSocial] = useState("");
  const [rut, setRut] = useState("");
  const [contactoNombre, setContactoNombre] = useState("");
  const [contactoCorreo, setContactoCorreo] = useState("");
  const [contactoTelefono, setContactoTelefono] = useState("");
  const [condiciones, setCondiciones] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargar = async () => {
    setCargando(true);
    setErrorCarga("");
    try {
      const lista = await listarProveedores();
      setProveedores(lista);
    } catch (e) {
      setErrorCarga(e.message || "No se pudieron cargar los proveedores.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const enviar = async (e) => {
    e.preventDefault();
    setError("");

    if (!razonSocial.trim()) return setError("Indica la razón social o nombre del proveedor.");
    if (!rut.trim()) return setError("Indica el RUT del proveedor.");
    if (!validarRut(rut)) return setError("El RUT ingresado no es válido.");
    if (contactoTelefono.trim() && contactoTelefono.trim().length !== 9) {
      return setError("El teléfono debe tener exactamente 9 dígitos.");
    }

    setGuardando(true);
    try {
      await crearProveedor({
        razon_social: razonSocial.trim(),
        rut: rut.trim(),
        contacto_nombre: contactoNombre.trim(),
        contacto_correo: contactoCorreo.trim(),
        contacto_telefono: contactoTelefono.trim(),
        condiciones_despacho: condiciones.trim(),
        activo: true,
      });
      setRazonSocial("");
      setRut("");
      setContactoNombre("");
      setContactoCorreo("");
      setContactoTelefono("");
      setCondiciones("");
      notificarExito("Guardado con éxito");
      await cargar();
    } catch (err) {
      setError(err.message || "No se pudo registrar el proveedor.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0b192c]">
          Proveedores
        </h1>
        <div className="h-1 w-14 bg-[#facc15] mt-1 rounded"></div>
        <p className="text-sm text-slate-500 mt-2">
          Registra tus proveedores habituales para seleccionarlos rápidamente con su RUT al cargar cotizaciones.
        </p>
      </div>

      <form
        onSubmit={enviar}
        noValidate
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4"
      >
        <h2 className="text-base font-bold text-[#0b192c]">Registrar nuevo proveedor</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Razón social / Nombre *
            </label>
            <input
              className={campo}
              value={razonSocial}
              onChange={(e) => setRazonSocial(e.target.value)}
              placeholder="Ej: Seguridad Eléctrica Chile SpA"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              RUT *
            </label>
            <input
              className={campo}
              value={rut}
              maxLength={12}
              onChange={(e) =>
                setRut(e.target.value.replace(/[^0-9kK.-]/g, "").toUpperCase())
              }
              placeholder="76.123.456-7"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nombre de contacto (opcional)
            </label>
            <input
              className={campo}
              value={contactoNombre}
              onChange={(e) => setContactoNombre(e.target.value)}
              placeholder="Ej: Juan Pérez"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Correo de contacto (opcional)
            </label>
            <input
              type="email"
              className={campo}
              value={contactoCorreo}
              onChange={(e) => setContactoCorreo(e.target.value)}
              placeholder="ventas@proveedor.cl"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Teléfono (opcional)
            </label>
            <input
              type="tel"
              inputMode="numeric"
              className={campo}
              value={contactoTelefono}
              onChange={(e) =>
                setContactoTelefono(e.target.value.replace(/\D/g, "").slice(0, 9))
              }
              placeholder="Ej: 912345678"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Condiciones de despacho (opcional)
            </label>
            <input
              className={campo}
              value={condiciones}
              onChange={(e) => setCondiciones(e.target.value)}
              placeholder="Ej: Despacho en 48 hrs hábiles"
            />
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
            {guardando ? "Guardando..." : "Registrar proveedor"}
          </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0b192c]">
            Proveedores registrados ({proveedores.length})
          </h2>
        </div>

        {cargando ? (
          <p className="p-5 text-sm text-slate-500">Cargando proveedores...</p>
        ) : errorCarga ? (
          <p className="p-5 text-sm text-red-600">{errorCarga}</p>
        ) : proveedores.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            Aún no hay proveedores registrados.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-5 py-3">Razón social</th>
                  <th className="px-5 py-3">RUT</th>
                  <th className="px-5 py-3">Contacto</th>
                  <th className="px-5 py-3">Teléfono</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {proveedores.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-semibold text-slate-800">
                      {p.razon_social}
                    </td>
                    <td className="px-5 py-3 font-mono text-slate-600">{p.rut}</td>
                    <td className="px-5 py-3 text-slate-600">
                      {p.contacto_nombre || p.contacto_correo || "—"}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {p.contacto_telefono || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
