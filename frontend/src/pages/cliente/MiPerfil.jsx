import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { actualizarPerfil } from "../../services/auth";
import { pedir } from "../../services/api";

function Campo({ etiqueta, children, ayuda, error }) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-slate-600">{etiqueta}</span>
      <div className="mt-1">{children}</div>
      {error && <span className="block text-xs text-red-600 mt-1">{error}</span>}
      {!error && ayuda && <span className="text-[11px] text-slate-400">{ayuda}</span>}
    </label>
  );
}

const ESTILO_BASE =
  "w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2";
const claseInput = (tieneError) =>
  `${ESTILO_BASE} ${
    tieneError
      ? "border-red-500 focus:ring-red-400"
      : "border-slate-300 focus:ring-[#facc15]"
  }`;

const REGEX_TELEFONO = /^\d{9}$/;

export default function MiPerfil() {
  const { usuario, actualizarUsuario } = useAuth();
  const [form, setForm] = useState(null);
  const [erroresCampo, setErroresCampo] = useState({});
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    pedir("/api/usuarios/perfil/")
      .then((p) =>
        setForm({
          nombre: p.first_name || "",
          cargo: p.cargo || "",
          razon_social: p.empresa?.razon_social || "",
          rut: p.empresa?.rut || "",
          direccion: p.empresa?.direccion || "",
          telefono: (p.empresa?.telefono || p.telefono || "").replace(/\D/g, "").slice(0, 9),
          tieneEmpresa: Boolean(p.empresa),
        })
      )
      .catch(() => setError("No se pudo cargar tu perfil. Inténtalo nuevamente."));
  }, []);

  function cambiar(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    setErroresCampo((prev) => ({ ...prev, [campo]: "" }));
  }

  function validar() {
    const errs = {};
    if (!form?.nombre?.trim()) errs.nombre = "Ingresa tu nombre.";
    if (form?.telefono && !REGEX_TELEFONO.test(form.telefono)) {
      errs.telefono = "Ingresa 9 dígitos numéricos.";
    }
    if (form?.tieneEmpresa) {
      if (!form?.razon_social?.trim()) errs.razon_social = "Ingresa la razón social.";
      if (!form?.direccion?.trim()) errs.direccion = "Ingresa la dirección de facturación.";
    }
    setErroresCampo(errs);
    return Object.keys(errs).length === 0;
  }

  async function manejarSubmit(e) {
    e.preventDefault();
    setError("");
    setExito("");
    if (!validar()) return;
    setGuardando(true);
    try {
      const payload = {
        nombre: form.nombre.trim(),
        cargo: form.cargo.trim(),
        telefono: form.telefono.trim(),
      };
      if (form.tieneEmpresa) {
        payload.razon_social = form.razon_social.trim();
        payload.direccion = form.direccion.trim();
      }
      const actualizado = await actualizarPerfil(payload);
      if (actualizarUsuario) {
        actualizarUsuario({ ...usuario, ...actualizado });
      }
      setForm((prev) => ({
        ...prev,
        nombre: actualizado.nombre ?? prev.nombre,
        cargo: actualizado.cargo ?? prev.cargo,
        razon_social: actualizado.empresa?.razon_social ?? prev.razon_social,
        rut: actualizado.empresa?.rut ?? prev.rut,
        direccion: actualizado.empresa?.direccion ?? prev.direccion,
        telefono: (actualizado.empresa?.telefono || actualizado.telefono || prev.telefono || "")
          .replace(/\D/g, "")
          .slice(0, 9),
      }));
      setExito("Perfil actualizado correctamente.");
    } catch (err) {
      setError(err?.message || "No se pudieron guardar los cambios.");
    } finally {
      setGuardando(false);
    }
  }

  if (!form) {
    return (
      <div className="p-6 text-sm text-slate-500">
        Cargando perfil...
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0b192c]">Mi Perfil</h1>
        <div className="h-1 w-14 bg-[#facc15] mt-1 rounded"></div>
        <p className="text-sm text-slate-600 mt-2">
          Actualiza tus datos personales y de empresa.
        </p>
      </div>

      <form onSubmit={manejarSubmit} className="space-y-6">
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-extrabold text-[#0b192c] border-b border-slate-100 pb-3">
            Datos personales
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Campo etiqueta="Nombre completo *" error={erroresCampo.nombre}>
              <input
                className={claseInput(erroresCampo.nombre)}
                value={form.nombre}
                onChange={(e) => cambiar("nombre", e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Cargo">
              <input
                className={claseInput(false)}
                value={form.cargo}
                onChange={(e) => cambiar("cargo", e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Teléfono (9 dígitos)" error={erroresCampo.telefono}>
              <input
                className={claseInput(erroresCampo.telefono)}
                value={form.telefono}
                maxLength={9}
                onChange={(e) => cambiar("telefono", e.target.value.replace(/\D/g, "").slice(0, 9))}
              />
            </Campo>
          </div>
        </section>

        {form.tieneEmpresa && (
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-extrabold text-[#0b192c] border-b border-slate-100 pb-3">
              Datos de empresa
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Campo etiqueta="Razón social o nombre *" error={erroresCampo.razon_social}>
                <input
                  className={claseInput(erroresCampo.razon_social)}
                  value={form.razon_social}
                  onChange={(e) => cambiar("razon_social", e.target.value)}
                />
              </Campo>
              <Campo etiqueta="RUT" ayuda="Para cambiar el RUT, escríbenos desde el formulario de contacto.">
                <input className={`${claseInput(false)} bg-slate-100`} value={form.rut} disabled />
              </Campo>
              <div className="sm:col-span-2">
                <Campo etiqueta="Dirección de facturación *" error={erroresCampo.direccion}>
                  <input
                    className={claseInput(erroresCampo.direccion)}
                    value={form.direccion}
                    onChange={(e) => cambiar("direccion", e.target.value)}
                  />
                </Campo>
              </div>
            </div>
          </section>
        )}

        {error && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}
        {exito && (
          <p className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
            {exito}
          </p>
        )}

        <button
          type="submit"
          disabled={guardando}
          className="bg-[#0b192c] hover:bg-slate-800 disabled:opacity-60 text-[#facc15] text-sm font-bold px-5 py-2.5 rounded-xl transition"
        >
          {guardando ? "Guardando..." : "Guardar cambios"}
        </button>
      </form>
    </div>
  );
}
