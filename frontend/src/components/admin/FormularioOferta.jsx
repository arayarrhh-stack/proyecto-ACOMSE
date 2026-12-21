import { useEffect, useState } from "react";
import { listarCotizacionesProveedor, emitirOferta } from "../../services/solicitudes";

const campo =
  "w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400";

const MARGEN_DEFECTO = "13.33";

function hoy() {
  return new Date().toLocaleDateString("en-CA");
}

const MAX_MARGEN = 500;
const MAX_RECARGO = 50000000;

function numero(texto) {
  return Number(String(texto).replace(",", ".").trim());
}

function sanitizarMargen(raw) {
  let v = String(raw).replace(",", ".").replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
  const partes = v.split(".");
  partes[0] = partes[0].replace(/^0+(?=\d)/, "").slice(0, 3);
  if (partes.length > 1) {
    v = `${partes[0] || "0"}.${partes[1].slice(0, 2)}`;
  } else {
    v = partes[0];
  }
  const n = Number(v);
  if (!Number.isNaN(n) && n > MAX_MARGEN) {
    return String(MAX_MARGEN);
  }
  return v;
}

function sanitizarRecargo(raw) {
  const limpio = String(raw).replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 8);
  const n = Number(limpio);
  if (!Number.isNaN(n) && n > MAX_RECARGO) {
    return String(MAX_RECARGO);
  }
  return limpio;
}

function pesos(n) {
  return `$${Math.round(n).toLocaleString("es-CL")}`;
}

function describirVariante(p) {
  return [p.talla && `Talla ${p.talla}`, p.color].filter(Boolean).join(" · ");
}

export default function FormularioOferta({ solicitud, onEmitida, onCancelar }) {
  const [cot, setCot] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");

  const [margenes, setMargenes] = useState({});
  const [recargos, setRecargos] = useState({});
  const [validez, setValidez] = useState("");
  const [plazo, setPlazo] = useState("7");
  const [condiciones, setCondiciones] = useState(
    [
      "Pago mediante transferencia bancaria (CuentaRUT):",
      "- Banco: BancoEstado",
      "- Tipo de cuenta: CuentaRUT",
      "- Titular: ACOMSE SpA",
      "- RUT / N° de Cuenta: 12.345.678-9",
      "- Correo comprobante: pagos@acomse.cl",
      "- Indicar N° de cotizacion u OC en el asunto.",
    ].join("\n")
  );
  const [error, setError] = useState("");
  const [errores, setErrores] = useState({});
  const limpiarError = (k) => setErrores((prev) => (prev[k] ? { ...prev, [k]: "" } : prev));
  const claseCampo = (k) => `${campo} ${errores[k] ? "border-red-500 focus:border-red-500" : ""}`;
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    listarCotizacionesProveedor(solicitud.id)
      .then((lista) => {
        const ultima = lista[0] ?? null; // el backend las entrega de la más nueva a la más antigua
        setCot(ultima);
        if (ultima) setPlazo(String(ultima.plazo_entrega_dias));
      })
      .catch((e) => setErrorCarga(e.message))
      .finally(() => setCargando(false));
  }, [solicitud.id]);

  if (cargando) return <p className="text-sm text-slate-500">Cargando cotización del proveedor…</p>;
  if (errorCarga) return <p className="text-sm text-red-700">{errorCarga}</p>;
  if (!cot) {
    return (
      <p className="text-sm text-slate-600">
        Esta solicitud no tiene una cotización de proveedor registrada.{" "}
        <button onClick={onCancelar} className="underline">Cerrar</button>
      </p>
    );
  }

  const vencida = cot.fecha_vigencia < hoy();
  const diasRestantes = (() => {
    if (!cot.fecha_vigencia) return null;
    const [ay, am, ad] = hoy().split("-").map(Number);
    const [vy, vm, vd] = String(cot.fecha_vigencia).split("-").map(Number);
    if (!vy || !vm || !vd) return null;
    return Math.round((new Date(vy, vm - 1, vd) - new Date(ay, am - 1, ad)) / 86400000);
  })();

  function costoDe(p) {
    const linea = cot.lineas_costo.find((l) => l.linea_solicitud === p.id);
    return linea ? Number(linea.costo_unitario_neto) : null;
  }

  function margenDe(p) {
    return margenes[p.id] ?? MARGEN_DEFECTO;
  }
  function recargoDe(p) {
    return recargos[p.id] ?? "0";
  }

  // Estimación para mostrar en pantalla; el valor oficial lo calcula el servidor
  let neto = 0;
  const filas = solicitud.productos.map((p) => {
    const costo = costoDe(p);
    const m = numero(margenDe(p));
    const r = numero(recargoDe(p));
    const valido = costo !== null && !Number.isNaN(m) && !Number.isNaN(r) && m >= 0 && r >= 0;
    const unitario = valido ? costo * (1 + m / 100) + r : null;
    const subtotal = unitario !== null ? unitario * p.cantidad : null;
    if (subtotal !== null) neto += subtotal;
    return { p, costo, unitario, subtotal };
  });
  const iva = neto * 0.19;

  async function enviar(e) {
    e.preventDefault();
    setError("");
    setErrores({});

    if (vencida) return setError("La cotización del proveedor está vencida. Registra una nueva.");

    const errs = {};
    if (!validez) errs.validez = "Indica hasta cuándo es válida la oferta.";
    else if (validez < hoy()) errs.validez = "La validez no puede ser una fecha pasada.";
    else if (validez > cot.fecha_vigencia) {
      errs.validez = `No puede superar la vigencia del proveedor (${cot.fecha_vigencia}).`;
    }

    const dias = Number(plazo);
    if (!String(plazo).trim()) errs.plazo = "Indica el plazo de entrega.";
    else if (!Number.isInteger(dias) || dias <= 0 || dias > 30) {
      errs.plazo = "Debe ser entre 1 y 30 días.";
    }

    if (!condiciones.trim()) errs.condiciones = "Indica las condiciones comerciales.";

    const parametros_lineas = [];
    for (const p of solicitud.productos) {
      const mRaw = String(margenDe(p) ?? "").trim();
      const rRaw = String(recargoDe(p) ?? "").trim();
      const m = numero(mRaw);
      const r = rRaw === "" ? 0 : numero(rRaw);
      if (costoDe(p) === null) return setError(`Falta el costo del proveedor para "${p.nombre}".`);
      if (mRaw === "" || Number.isNaN(m) || m < 0 || m > MAX_MARGEN) {
        errs[`margen_${p.id}`] = `Margen entre 0% y ${MAX_MARGEN}%.`;
      }
      if (Number.isNaN(r) || r < 0 || r > MAX_RECARGO) {
        errs[`recargo_${p.id}`] = `Recargo entre $0 y $${MAX_RECARGO.toLocaleString("es-CL")}.`;
      }
      parametros_lineas.push({
        linea_solicitud_id: p.id,
        margen_porcentaje: String(m),
        recargo_unitario_neto: String(r),
      });
    }

    if (Object.keys(errs).length > 0) {
      setErrores(errs);
      return;
    }

    setEnviando(true);
    try {
      await emitirOferta({
        solicitud_id: solicitud.id,
        cotizacion_proveedor_id: cot.id,
        validez_hasta: validez,
        plazo_entrega_dias: dias,
        condiciones_comerciales: condiciones.trim(),
        parametros_lineas,
      });
      onEmitida();
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <div>
        <h3 className="font-semibold text-slate-800">Emitir oferta al cliente</h3>
        <p className="text-xs text-slate-500">
          Proveedor: {cot.proveedor_nombre} · vigente hasta {cot.fecha_vigencia}. Los costos y márgenes
          son solo para administración: el cliente verá únicamente el precio final.
        </p>
      </div>

      {vencida ? (
        <p className="text-sm font-medium text-red-800 bg-red-50 border border-red-200 rounded-md p-3">
          La cotización del proveedor está vencida
          {diasRestantes !== null && diasRestantes < 0
            ? ` (hace ${Math.abs(diasRestantes)} ${Math.abs(diasRestantes) === 1 ? "día" : "días"})`
            : ""}
          : no se puede emitir la oferta.
        </p>
      ) : diasRestantes !== null ? (
        <div
          className={`text-xs font-bold rounded-md px-3 py-2 border flex items-center justify-between ${
            diasRestantes <= 2
              ? "bg-amber-50 border-amber-200 text-amber-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          <span>Vigencia de la cotización del proveedor</span>
          <span>
            {diasRestantes === 0
              ? "Vence hoy"
              : diasRestantes === 1
              ? "Queda 1 día para vencer"
              : `Quedan ${diasRestantes} días para vencer`}
          </span>
        </div>
      ) : null}

      <ul className="space-y-3">
        {filas.map(({ p, costo, unitario, subtotal }) => (
          <li key={p.id} className="border border-slate-200 rounded-md p-3 text-sm">
            <p className="font-medium text-slate-700">
              {p.nombre} <span className="text-slate-400">x{p.cantidad}</span>
              {describirVariante(p) && (
                <span className="block text-xs text-slate-400">{describirVariante(p)}</span>
              )}
            </p>
            <div className="grid gap-3 sm:grid-cols-4 mt-2 items-end">
              <div>
                <p className="text-xs text-slate-500 mb-1">Costo neto</p>
                <p className="py-2">{costo !== null ? pesos(costo) : "—"}</p>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Margen (%) <span className="text-red-500">*</span>
                </label>
                <input
                  inputMode="decimal"
                  className={claseCampo(`margen_${p.id}`)}
                  value={margenDe(p)}
                  maxLength={6}
                  onChange={(e) => { const v = sanitizarMargen(e.target.value); setMargenes((m) => ({ ...m, [p.id]: v })); limpiarError(`margen_${p.id}`); }}
                />
                {errores[`margen_${p.id}`] && (
                  <p className="text-xs text-red-600 mt-1">{errores[`margen_${p.id}`]}</p>
                )}
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Recargo unitario ($)</label>
                <input
                  inputMode="decimal"
                  className={campo}
                  value={recargoDe(p)}
                  maxLength={8}
                  onChange={(e) => setRecargos((r) => ({ ...r, [p.id]: sanitizarRecargo(e.target.value) }))}
                />
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500 mb-1">Precio unitario (est.)</p>
                <p className="py-2 font-medium">{unitario !== null ? pesos(unitario) : "—"}</p>
                {subtotal !== null && (
                  <p className="text-xs text-slate-400">Subtotal {pesos(subtotal)}</p>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="text-sm text-right space-y-1">
        <p>Neto (est.): <span className="font-medium">{pesos(neto)}</span></p>
        <p>IVA 19% (est.): <span className="font-medium">{pesos(iva)}</span></p>
        <p className="text-base">Total (est.): <span className="font-bold">{pesos(neto + iva)}</span></p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">
            Oferta válida hasta <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            min={hoy()}
            max={cot.fecha_vigencia}
            className={claseCampo("validez")}
            value={validez}
            onChange={(e) => { setValidez(e.target.value); limpiarError("validez"); }}
          />
          {errores.validez && <p className="text-xs text-red-600 mt-1">{errores.validez}</p>}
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
            onChange={(e) => { const v = e.target.value.replace(/\D/g, ""); setPlazo(v === "" ? "" : String(Math.min(30, Number(v)))); limpiarError("plazo"); }}
          />
          {errores.plazo && <p className="text-xs text-red-600 mt-1">{errores.plazo}</p>}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-600 mb-1">
          Condiciones comerciales <span className="text-red-500">*</span>
        </label>
        <textarea
          rows={Math.max(8, condiciones.split("\n").length + 1)}
          className={claseCampo("condiciones")}
          value={condiciones}
          onChange={(e) => { setCondiciones(e.target.value); limpiarError("condiciones"); }}
        />
        {errores.condiciones && <p className="text-xs text-red-600 mt-1">{errores.condiciones}</p>}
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
          disabled={enviando || vencida}
          className="bg-slate-900 text-yellow-400 text-sm font-medium px-4 py-2 rounded-md hover:bg-slate-800 transition disabled:opacity-60"
        >
          {enviando ? "Emitiendo…" : "Emitir oferta"}
        </button>
      </div>
    </form>
  );
}
