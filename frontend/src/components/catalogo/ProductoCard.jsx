import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useCotizacion } from "../../context/CotizacionContext";
import { useAuth } from "../../context/AuthContext";

function Fila({ etiqueta, valor }) {
  if (valor === null || valor === undefined || valor === "") return null;
  return (
    <div className="flex justify-between gap-2 py-1.5 border-b border-slate-200/70 last:border-0 text-xs">
      <dt className="text-slate-500">{etiqueta}</dt>
      <dd className="font-semibold text-slate-800 text-right">{valor}</dd>
    </div>
  );
}

export default function ProductoCard({ producto, onEliminar }) {
  const { agregar, maxCantidad = 30 } = useCotizacion();
  const [cantidad, setCantidad] = useState(1);
  const { usuario } = useAuth();
  const [verFicha, setVerFicha] = useState(false);
  const [talla, setTalla] = useState(producto.tallas?.[0] ?? "");
  const [color, setColor] = useState(producto.colores?.[0] ?? "");
  const [agregado, setAgregado] = useState(false);
  const [fotoIdx, setFotoIdx] = useState(0);

  const esAdmin = usuario?.rol === "admin";
  const disponible = producto.activo !== false;
  const f = producto.ficha || {};

  const galeria = (() => {
    const lista = Array.isArray(producto.imagenes) ? producto.imagenes.filter((i) => i?.url) : [];
    if (lista.length > 0) {
      const ordenadas = [...lista].sort((a, b) => Number(b.principal) - Number(a.principal));
      return ordenadas.map((i) => i.url);
    }
    return producto.imagen ? [producto.imagen] : [];
  })();
  const fotoActual = galeria[fotoIdx] ?? galeria[0] ?? null;

  useEffect(() => {
    if (!verFicha) return;
    function manejarEsc(e) {
      if (e.key === "Escape") setVerFicha(false);
    }
    window.addEventListener("keydown", manejarEsc);
    return () => window.removeEventListener("keydown", manejarEsc);
  }, [verFicha]);

  function manejarAgregar() {
    if (!disponible) return;
    agregar(producto, { talla, color, cantidad });
    setAgregado(true);
    setCantidad(1);
    setTimeout(() => setAgregado(false), 1400);
  }

  return (
    <>
      <div
        className={`min-w-0 h-full border rounded-xl p-4 flex flex-col justify-between transition group ${
          disponible
            ? "bg-white border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300"
            : "bg-slate-50/80 border-slate-200/80 opacity-80"
        }`}
      >
        <div>
          {/* Imagen del producto */}
          <div className="relative w-full h-44 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-center p-3 mb-3 overflow-hidden">
            {!disponible && (
              <span className="absolute top-2 left-2 z-10 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                No disponible
              </span>
            )}
            {f.claseDielectrica && (
              <span className="absolute top-2 right-2 z-10 bg-[#0b192c] text-[#facc15] text-[10px] font-bold px-2 py-0.5 rounded">
                Clase {f.claseDielectrica}
              </span>
            )}
            {fotoActual ? (
              <img
                src={fotoActual}
                alt={producto.nombre}
                className={`max-h-full max-w-full object-contain transition duration-200 ${
                  disponible ? "group-hover:scale-105" : "grayscale opacity-60"
                }`}
              />
            ) : (
              <span className="text-4xl text-slate-300">{"\u{1F9E4}"}</span>
            )}
            {galeria.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFotoIdx((i) => (i - 1 + galeria.length) % galeria.length);
                  }}
                  aria-label="Foto anterior"
                  className="absolute left-1.5 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-white/90 hover:bg-white border border-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center shadow-sm"
                >
                  &#8249;
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFotoIdx((i) => (i + 1) % galeria.length);
                  }}
                  aria-label="Foto siguiente"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-white/90 hover:bg-white border border-slate-200 text-slate-700 font-bold text-sm flex items-center justify-center shadow-sm"
                >
                  &#8250;
                </button>
                <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-10 flex gap-1 bg-white/80 px-1.5 py-0.5 rounded-full">
                  {galeria.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFotoIdx(idx);
                      }}
                      aria-label={`Ver foto ${idx + 1}`}
                      className={`w-1.5 h-1.5 rounded-full transition ${
                        idx === fotoIdx ? "bg-[#0b192c] scale-125" : "bg-slate-300"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Categoría */}
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-900/70">
            {producto.categoria || "Protección Eléctrica"}
          </p>

          {/* Nombre del producto */}
          <h3 className="font-bold text-[#0b192c] text-sm mt-1 leading-snug line-clamp-2 min-h-[2.5rem]">
            {producto.nombre}
          </h3>

          {/* Bloque técnico SKU y Normativa */}
          <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500 space-y-0.5">
            <p>
              <span className="font-semibold text-slate-700">SKU:</span>{" "}
              {producto.codigo || "S/C"}
            </p>
            {f.normativa && (
              <p className="truncate">
                <span className="font-semibold text-slate-700">Norma:</span>{" "}
                {f.normativa}
              </p>
            )}
            {(f.tensionMaxUso != null || f.tensionMaxUsoCC != null) && (
              <p className="truncate">
                <span className="font-semibold text-slate-700">Tensión máx.:</span>{" "}
                {[
                  f.tensionMaxUso != null
                    ? `${Number(f.tensionMaxUso).toLocaleString("es-CL")} V CA`
                    : null,
                  f.tensionMaxUsoCC != null
                    ? `${Number(f.tensionMaxUsoCC).toLocaleString("es-CL")} V CC`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" / ")}
              </p>
            )}
          </div>

          {/* Selectores compactos si tiene tallas o colores */}
          {(producto.tallas?.length > 0 || producto.colores?.length > 0) && (
            <div className="grid grid-cols-2 gap-1.5 mt-2.5">
              {producto.tallas?.length > 0 && (
                <select
                  value={talla}
                  onChange={(e) => setTalla(e.target.value)}
                  disabled={!disponible}
                  aria-label="Talla"
                  className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded px-2 py-1 text-[11px] font-medium focus:outline-none focus:ring-1 focus:ring-[#facc15] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {producto.tallas.map((t) => (
                    <option key={t} value={t}>
                      Talla {t}
                    </option>
                  ))}
                </select>
              )}
              {producto.colores?.length > 0 && (
                <select
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  disabled={!disponible}
                  aria-label="Color"
                  className={`w-full bg-slate-50 border border-slate-200 text-slate-700 rounded px-2 py-1 text-[11px] font-medium capitalize focus:outline-none focus:ring-1 focus:ring-[#facc15] disabled:opacity-50 disabled:cursor-not-allowed ${
                    producto.tallas?.length === 0 ? "col-span-2" : ""
                  }`}
                >
                  {producto.colores.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>

        {/* Pie de tarjeta: Estado Disponible / No disponible + Botones */}
        <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
              Bajo cotización
            </span>
            <span
              className={`text-[10px] font-semibold ${
                disponible ? "text-emerald-700" : "text-red-600"
              }`}
            >
              {disponible ? "Disponible" : "No disponible"}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {!esAdmin && disponible && (
              <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                  className="px-2 py-1.5 text-xs font-bold text-[#0b192c] hover:bg-slate-100 transition"
                  aria-label="Disminuir cantidad"
                >
                  -
                </button>
                <span className="w-6 text-center text-xs font-bold text-[#0b192c] select-none">
                  {cantidad}
                </span>
                <button
                  type="button"
                  onClick={() => setCantidad((c) => Math.min(maxCantidad, c + 1))}
                  className="px-2 py-1.5 text-xs font-bold text-[#0b192c] hover:bg-slate-100 transition"
                  aria-label="Aumentar cantidad"
                >
                  +
                </button>
              </div>
            )}
            {!esAdmin && (
              <button
                type="button"
                onClick={manejarAgregar}
                disabled={!disponible}
                className={`flex-1 font-bold text-xs py-2 px-3 rounded-lg transition ${
                  !disponible
                    ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                    : agregado
                    ? "bg-green-600 text-white"
                    : "bg-[#facc15] hover:bg-yellow-300 text-[#0b192c]"
                }`}
              >
                {!disponible
                  ? "No disponible"
                  : agregado
                  ? "\u{2713} Agregado"
                  : "Cotizar"}
              </button>
            )}

            <button
              type="button"
              onClick={() => setVerFicha(true)}
              className={`${esAdmin ? "flex-1" : ""} border border-slate-300 hover:border-[#0b192c] text-[#0b192c] font-bold text-xs py-2 px-3 rounded-lg transition`}
            >
              Ver
            </button>
          </div>

          {esAdmin && (
            <div className="flex gap-2 pt-1">
              <Link
                to={`/admin/productos/editar/${producto.id}`}
                className="flex-1 text-center bg-slate-100 hover:bg-slate-200 text-[#0b192c] text-[11px] font-bold py-1.5 rounded-lg transition"
              >
                {"\u{270F}\u{FE0F}"} Editar
              </Link>
              {onEliminar && (
                <button
                  type="button"
                  onClick={() => onEliminar(producto.id)}
                  title="Eliminar producto"
                  className="bg-red-50 hover:bg-red-100 text-red-600 text-[11px] font-bold px-2.5 py-1.5 rounded-lg transition"
                >
                  {"\u{1F5D1}\u{FE0F}"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal de Ficha Técnica */}
      {verFicha && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]"
          onClick={() => setVerFicha(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-blue-900/70">
                    {producto.categoria || "Protección Eléctrica"}
                  </p>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      disponible
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-600"
                    }`}
                  >
                    {disponible ? "Disponible" : "No disponible"}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#0b192c] leading-snug mt-0.5">
                  {producto.nombre}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  SKU: <span className="font-semibold text-slate-700">{producto.codigo || "S/C"}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVerFicha(false)}
                aria-label="Cerrar ficha"
                className="text-slate-400 hover:text-slate-700 text-xl font-bold leading-none px-2 py-1 rounded-lg hover:bg-slate-100 transition"
              >
                {"\u{00D7}"}
              </button>
            </div>

            {fotoActual && (
              <div className="space-y-2">
                <div className="relative w-full h-56 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center p-4 overflow-hidden">
                  <img
                    src={fotoActual}
                    alt={producto.nombre}
                    className={`max-h-full max-w-full object-contain ${
                      disponible ? "" : "grayscale opacity-60"
                    }`}
                  />
                  {galeria.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setFotoIdx((i) => (i - 1 + galeria.length) % galeria.length)}
                        aria-label="Foto anterior"
                        className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-slate-200 text-slate-700 font-bold text-lg flex items-center justify-center shadow-sm"
                      >
                        &#8249;
                      </button>
                      <button
                        type="button"
                        onClick={() => setFotoIdx((i) => (i + 1) % galeria.length)}
                        aria-label="Foto siguiente"
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-slate-200 text-slate-700 font-bold text-lg flex items-center justify-center shadow-sm"
                      >
                        &#8250;
                      </button>
                      <span className="absolute bottom-2 right-2 bg-[#0b192c]/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {fotoIdx + 1} / {galeria.length}
                      </span>
                    </>
                  )}
                </div>

                {galeria.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {galeria.map((url, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setFotoIdx(idx)}
                        className={`shrink-0 w-14 h-14 rounded-lg border p-1 bg-slate-50 flex items-center justify-center transition ${
                          idx === fotoIdx
                            ? "border-[#0b192c] ring-2 ring-[#facc15]"
                            : "border-slate-200 opacity-70 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={url}
                          alt={`${producto.nombre} ${idx + 1}`}
                          className="max-h-full max-w-full object-contain"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Opciones de Talla y Color visibles */}
            {(producto.tallas?.length > 0 || producto.colores?.length > 0) && (
              <div className="space-y-3 bg-white border border-slate-200 rounded-xl p-3.5">
                {producto.tallas?.length > 0 && (
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Tallas disponibles
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {producto.tallas.map((t) => (
                        <button
                          key={t}
                          type="button"
                          disabled={!disponible}
                          onClick={() => setTalla(t)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition disabled:opacity-50 disabled:cursor-not-allowed ${
                            talla === t && disponible
                              ? "bg-[#0b192c] text-[#facc15] border-[#0b192c]"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {producto.colores?.length > 0 && (
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Colores disponibles
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {producto.colores.map((c) => (
                        <button
                          key={c}
                          type="button"
                          disabled={!disponible}
                          onClick={() => setColor(c)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize border transition disabled:opacity-50 disabled:cursor-not-allowed ${
                            color === c && disponible
                              ? "bg-[#0b192c] text-[#facc15] border-[#0b192c]"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400"
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
              {f.descripcion && (
                <p className="text-xs text-slate-600 leading-relaxed">{f.descripcion}</p>
              )}
              <dl>
                <Fila etiqueta="Normativa" valor={f.normativa} />
                <Fila etiqueta="Clase dieléctrica" valor={f.claseDielectrica} />
                <Fila
                  etiqueta="Tensión máx. uso (CA)"
                  valor={
                    f.tensionMaxUso != null
                      ? `${Number(f.tensionMaxUso).toLocaleString("es-CL")} V`
                      : null
                  }
                />
                <Fila
                  etiqueta="Tensión máx. uso (CC)"
                  valor={
                    f.tensionMaxUsoCC != null
                      ? `${Number(f.tensionMaxUsoCC).toLocaleString("es-CL")} V`
                      : null
                  }
                />
                <Fila
                  etiqueta="Tensión ensayo"
                  valor={
                    f.tensionEnsayo != null
                      ? `${Number(f.tensionEnsayo).toLocaleString("es-CL")} V`
                      : null
                  }
                />
              </dl>
              {producto.fichaImagen && (
                <img
                  src={producto.fichaImagen}
                  alt="Ficha técnica"
                  className="w-full rounded-lg border border-slate-200 mt-2"
                />
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              {!esAdmin && disponible && (
                <div className="inline-flex items-center border border-slate-300 rounded-xl overflow-hidden bg-white shrink-0">
                  <button
                    type="button"
                    onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                    className="px-3 py-2 text-sm font-bold text-[#0b192c] hover:bg-slate-100 transition"
                    aria-label="Disminuir cantidad"
                  >
                    -
                  </button>
                  <span className="w-8 text-center text-sm font-bold text-[#0b192c] select-none">
                    {cantidad}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCantidad((c) => Math.min(maxCantidad, c + 1))}
                    className="px-3 py-2 text-sm font-bold text-[#0b192c] hover:bg-slate-100 transition"
                    aria-label="Aumentar cantidad"
                  >
                    +
                  </button>
                </div>
              )}
              {!esAdmin && (
                <button
                  type="button"
                  onClick={manejarAgregar}
                  disabled={!disponible}
                  className={`flex-1 font-bold text-sm py-2.5 px-4 rounded-xl transition ${
                    !disponible
                      ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                      : agregado
                      ? "bg-green-600 text-white"
                      : "bg-[#facc15] hover:bg-yellow-300 text-[#0b192c]"
                  }`}
                >
                  {!disponible
                    ? "Producto no disponible"
                    : agregado
                    ? "\u{2713} Agregado al carrito"
                    : "Añadir al carrito de cotizaciones"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setVerFicha(false)}
                className={`${esAdmin ? "flex-1" : ""} border border-slate-300 hover:border-[#0b192c] text-[#0b192c] font-bold text-sm py-2.5 px-4 rounded-xl transition`}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
