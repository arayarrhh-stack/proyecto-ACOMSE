import { createContext, useContext, useState } from "react";

const CotizacionContext = createContext();

export function CotizacionProvider({ children }) {
  const [items, setItems] = useState([]);

  function agregar(producto) {
    setItems((actuales) => {
      const existe = actuales.find((i) => i.id === producto.id);
      if (existe) {
        return actuales.map((i) =>
          i.id === producto.id ? { ...i, cantidad: i.cantidad + 1 } : i
        );
      }
      return [...actuales, { ...producto, cantidad: 1 }];
    });
  }

  function quitar(id) {
    setItems((actuales) => actuales.filter((i) => i.id !== id));
  }

  function cambiarCantidad(id, cantidad) {
    if (cantidad < 1) return;
    setItems((actuales) =>
      actuales.map((i) => (i.id === id ? { ...i, cantidad } : i))
    );
  }

  const totalProductos = items.reduce((suma, i) => suma + i.cantidad, 0);

  return (
    <CotizacionContext.Provider
      value={{ items, agregar, quitar, cambiarCantidad, totalProductos }}
    >
      {children}
    </CotizacionContext.Provider>
  );
}

export function useCotizacion() {
  return useContext(CotizacionContext);
}