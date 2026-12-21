import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext";

const CotizacionContext = createContext();
const PREFIJO_STORAGE = "acomse_carro_cotizacion";
const CLAVE_INVITADO = `${PREFIJO_STORAGE}_invitado`;
export const MAX_CANTIDAD_PRODUCTO = 30;

function generarClave(id, talla = "", color = "") {
  return `${id}::${talla || ""}::${color || ""}`;
}

function limitarCantidad(valor) {
  const n = Math.floor(Number(valor) || 1);
  return Math.min(MAX_CANTIDAD_PRODUCTO, Math.max(1, n));
}

function obtenerClaveStorage(usuario) {
  if (!usuario) return CLAVE_INVITADO;
  const identificador = usuario.id ?? usuario.email ?? usuario.username ?? "usuario";
  return `${PREFIJO_STORAGE}_${identificador}`;
}

function leerItems(clave) {
  if (!clave) return [];
  try {
    const guardado = localStorage.getItem(clave);
    const parsed = guardado ? JSON.parse(guardado) : [];
    return Array.isArray(parsed)
      ? parsed.map((it) => ({ ...it, cantidad: limitarCantidad(it.cantidad) }))
      : [];
  } catch {
    return [];
  }
}

function fusionarCarritos(base, adicionales) {
  const mapa = new Map();
  for (const it of base) {
    const k = generarClave(it.id, it.talla, it.color);
    mapa.set(k, { ...it, cantidad: limitarCantidad(it.cantidad) });
  }
  for (const it of adicionales) {
    const k = generarClave(it.id, it.talla, it.color);
    if (mapa.has(k)) {
      const actual = mapa.get(k);
      mapa.set(k, {
        ...actual,
        cantidad: limitarCantidad((actual.cantidad || 1) + (it.cantidad || 1)),
      });
    } else {
      mapa.set(k, { ...it, cantidad: limitarCantidad(it.cantidad) });
    }
  }
  return Array.from(mapa.values());
}

export function CotizacionProvider({ children }) {
  const { usuario } = useAuth();
  const claveStorage = obtenerClaveStorage(usuario);
  const claveCargadaRef = useRef(claveStorage);

  const [items, setItems] = useState(() => leerItems(claveStorage));
  const habiaUsuarioRef = useRef(Boolean(usuario));

  useEffect(() => {
    if (habiaUsuarioRef.current && !usuario) {
      setItems([]);
      try {
        localStorage.removeItem(CLAVE_INVITADO);
        Object.keys(localStorage).forEach((k) => {
          if (k.toLowerCase().includes("cotizacion") || k.toLowerCase().includes("carrito")) {
            localStorage.removeItem(k);
          }
        });
      } catch {}
    }
    habiaUsuarioRef.current = Boolean(usuario);
  }, [usuario]);

  useEffect(() => {
    if (claveCargadaRef.current !== claveStorage) {
      const claveAnterior = claveCargadaRef.current;
      claveCargadaRef.current = claveStorage;

      const itemsDestino = leerItems(claveStorage);

      // Si el visitante inicia sesion, conserva y fusiona su carrito de invitado (RF-018 / RF-022)
      if (claveAnterior === CLAVE_INVITADO && claveStorage !== CLAVE_INVITADO) {
        const itemsInvitado = leerItems(CLAVE_INVITADO);
        if (itemsInvitado.length > 0) {
          const combinados = fusionarCarritos(itemsDestino, itemsInvitado);
          setItems(combinados);
          try {
            localStorage.setItem(claveStorage, JSON.stringify(combinados));
            localStorage.removeItem(CLAVE_INVITADO);
          } catch {
            // ignora error de almacenamiento
          }
          return;
        }
      }

      setItems(itemsDestino);
      return;
    }

    try {
      localStorage.setItem(claveStorage, JSON.stringify(items));
    } catch {
      // ignora error de almacenamiento
    }
  }, [items, claveStorage]);

  function agregar(producto, { talla = "", color = "", cantidad = 1 } = {}) {
    const cantAgregar = limitarCantidad(cantidad);
    const clave = generarClave(producto.id, talla, color);
    setItems((prev) => {
      const existe = prev.find(
        (it) => generarClave(it.id, it.talla, it.color) === clave
      );
      if (existe) {
        return prev.map((it) =>
          generarClave(it.id, it.talla, it.color) === clave
            ? { ...it, cantidad: limitarCantidad((it.cantidad || 1) + cantAgregar) }
            : it
        );
      }
      return [
        ...prev,
        {
          id: producto.id,
          codigo: producto.codigo || "",
          nombre: producto.nombre,
          imagen: producto.imagen || null,
          talla,
          color,
          cantidad: cantAgregar,
        },
      ];
    });
  }

  function quitar(id, { talla = "", color = "" } = {}) {
    const clave = generarClave(id, talla, color);
    setItems((prev) =>
      prev.filter((it) => generarClave(it.id, it.talla, it.color) !== clave)
    );
  }

  function actualizarCantidad(id, nuevaCantidad, { talla = "", color = "" } = {}) {
    const cantidad = limitarCantidad(nuevaCantidad);
    const clave = generarClave(id, talla, color);
    setItems((prev) =>
      prev.map((it) =>
        generarClave(it.id, it.talla, it.color) === clave
          ? { ...it, cantidad }
          : it
      )
    );
  }

  function vaciar() {
    setItems([]);
  }

  return (
    <CotizacionContext.Provider
      value={{
        items,
        agregar,
        quitar,
        actualizarCantidad,
        vaciar,
        maxCantidad: MAX_CANTIDAD_PRODUCTO,
      }}
    >
      {children}
    </CotizacionContext.Provider>
  );
}

export function useCotizacion() {
  return useContext(CotizacionContext);
}
