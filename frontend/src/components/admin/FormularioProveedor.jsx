import { useEffect, useState } from "react";
import { listarProveedores } from "../../services/catalogo";
import { registrarCotizacionProveedor } from "../../services/solicitudes";
import { validarRut } from "../../utils/rut";

const campoBase =
  "w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2";

function hoy() {
  return new Date().toLocaleDateString("en-CA"); // AAAA-MM-DD en hora local
}

function describirVariante(p) {
  return [p.talla && `Talla ${p.talla}`, p.color].filter(Boolean).join(" · ");
}

export default function FormularioProveedor({ solicitud, onRegistrado, onCancelar }) {
  const [proveedoresLista, setProveedoresLista] = useState([]);
  const [proveedorSeleccionadoId, setProveedorSeleccionadoId] = useState("");
  const [proveedor, setProveedor] = useState("");
  const [rut, setRut] = useState("");
  const [vigencia, setVigencia] = useState("");
  const [plazo, setPlazo] = useState("7");
  const [documento, setDocumento] = useState("");
  const [costos, setCostos] = useState({});
  const [errores, setErrores] = useState({});
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    listarProveedores()
      .then((lista) => setProveedoresLista(Array.isArray(lista) ? lista : []))
      .catch(() => setProveedoresLista([]));
  }, []);

  function limpiarError(clave) {
    setErrores((prev) => {
      if (!prev[clave]) return prev;
      const copia = { ...prev };
      delete copia[clave];
      return copia;
    });
  }

  function claseCampo(clave, extra = "") {
    const borde = errores[clave]
      ? "border-red-500 focus:ring-red-400"
      : "border-slate-300 focus:ring-blue-500";
    return `${campoBase} ${borde} ${extra}`.trim();
  }

  function cambiarCosto(id, valor) {
    const limpio = String(valor).replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 8);
    setCostos((c) => ({ ...c, [id]: limpio }));
    limpiarError(`costo_${id}`);
  }

  async function enviar(e) {
    e.preventDefault();
    setError("");

    const errs = {};
    if (!proveedor.trim()) {
      errs.proveedor = "Selecciona un proveedor.";
    }
    if (rut.trim() && !validarRut(rut)) {
      errs.rut = "El RUT del proveedor no es válido.";
    }
    if (!vigencia) {
      errs.vigencia = "Indica hasta cuándo es vigente la cotización.";
    } else if (vigencia < hoy()) {
      errs.vigencia = "La vigencia no puede ser una fecha pasada.";
    }
    const dias = Number(plazo);
    if (!Number.isInteger(dias) || dias <= 0 || dias > 30) {
      errs.plazo = "El plazo de entrega debe ser entre 1 y 30 días.";
    }

    const costos_por_linea = [];
    for (const p of solicitud.productos) {
      const valor = String(costos[p.id] ?? "").replace(",", ".").trim();
      const numCosto = Number(valor);
      if (!valor || Number.isNaN(numCosto) || numCosto <= 0 || numCosto > 50000000) {
        errs[`costo_${p.id}`] = "Ingresa un costo válido entre $1 y $50.000.000.";
      } else {
        costos_por_linea.push({ linea_solicitud_id: p.id, costo_unitario_neto: valor });
      }
    }

    if (Object.keys(errs).length > 0) {
      setErrores(errs);
      return;
    }

    setErrores({});
    setEnviando(true);
    try {
      await registrarCotizacionProveedor({
        solicitud_id: solicitud.id,
        proveedor_nombre: proveedor.trim(),
        proveedor_rut: rut.trim(),
        plazo_entrega_dias: dias,
        fecha_vigencia: vigencia,
        documento_respaldo: documento.trim().slice(0, 20),
        costos_por_linea,
      });
      onRegistrado();
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <h3 className="font-semibold text-slate-800">Cotización del proveedor</h3>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">
            Proveedor <span className="text-red-500">*</span>
          </label>
          <select
            className={claseCampo("proveedor")}
            value={proveedorSeleccionadoId}
            onChange={(e) => {
              const val = e.target.value;
              setProveedorSeleccionadoId(val);
              const encontrado = proveedoresLista.find((p) => String(p.id) === val);
              if (encontrado) {
                setProveedor(encontrado.razon_social || "");
                setRut(encontrado.rut || "");
              } else {
                setProveedor("");
                setRut("");
              }
              limpiarError("proveedor");
              limpiarError("rut");
            }}
          >
            <option value="">
              {proveedoresLista.length > 0
                ? "Selecciona un proveedor..."
                : "No hay proveedores registrados"}
            </option>
            {proveedoresLista.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.razon_social} ({p.rut})
              </option>
            ))}
          </select>
          {errores.proveedor && (
            <p className="text-xs text-red-600 mt-1">{errores.proveedor}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">
            RUT del proveedor (opcional)
          </label>
          <input
            className={claseCampo("rut")}
            value={rut}
            maxLength={12}
            onChange={(e) => {
              setRut(e.target.value.replace(/[^0-9kK.-]/g, "").toUpperCase());
              limpiarError("rut");
            }}
            placeholder="12.345.678-5"
          />
          {errores.rut && (
            <p className="text-xs text-red-600 mt-1">{errores.rut}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">
            Vigente hasta <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            min={hoy()}
            className={claseCampo("vigencia")}
            value={vigencia}
            onChange={(e) => {
              setVigencia(e.target.value);
              limpiarError("vigencia");
            }}
          />
          {errores.vigencia && (
            <p className="text-xs text-red-600 mt-1">{errores.vigencia}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">
            Plazo de entrega (días) <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={2}
            className={claseCampo("plazo")}
            value={plazo}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              setPlazo(v === "" ? "" : String(Math.min(30, Number(v))));
              limpiarError("plazo");
            }}
          />
          {errores.plazo && (
            <p className="text-xs text-red-600 mt-1">{errores.plazo}</p>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-600 mb-1">
          Referencia del respaldo (opcional)
        </label>
        <input
          maxLength={20}
          className={claseCampo("documento")}
          value={documento}
          onChange={(e) => setDocumento(e.target.value.slice(0, 20))}
          placeholder="N° de cotización del proveedor"
        />
        <p className="text-xs text-slate-400 mt-1">{documento.length}/20 caracteres</p>
      </div>

      <div>
        <p className="text-sm font-medium text-slate-600 mb-2">
          Costo unitario neto por producto (CLP) <span className="text-red-500">*</span>
        </p>
        <ul className="space-y-2">
          {solicitud.productos.map((p) => {
            const clave = `costo_${p.id}`;
            return (
              <li key={p.id} className="space-y-1 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-700">
                    {p.nombre} <span className="text-slate-400">x{p.cantidad}</span>
                    {describirVariante(p) && (
                      <span className="block text-xs text-slate-400">{describirVariante(p)}</span>
                    )}
                  </span>
                  <input
                    inputMode="decimal"
                    className={claseCampo(clave, "max-w-[10rem] text-right")}
                    value={costos[p.id] ?? ""}
                    maxLength={8}
                    onChange={(e) => cambiarCosto(p.id, e.target.value)}
                    placeholder="0"
                    aria-label={`Costo de ${p.nombre}`}
                  />
                </div>
                {errores[clave] && (
                  <p className="text-xs text-red-600 text-right">{errores[clave]}</p>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {error && (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md p-3">{error}</p>
      )}

      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCancelar} className="text-sm text-slate-600 px-4 py-2 hover:underline">
          Cancelar
        </button>
        <button
          type="submit"
          disabled={enviando}
          className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-blue-700 transition disabled:opacity-60"
        >
          {enviando ? "Guardando…" : "Registrar cotización"}
        </button>
      </div>
    </form>
  );
}