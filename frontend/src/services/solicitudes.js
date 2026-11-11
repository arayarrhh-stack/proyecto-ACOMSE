import { pedir } from "./api";

// items = los de CotizacionContext: { id, talla, color, cantidad, ... }
export async function enviarSolicitud(items, observaciones = "") {
  return pedir("/api/cotizaciones/solicitudes/", {
    metodo: "POST",
    cuerpo: {
      items: items.map((i) => ({
        producto_id: i.id,
        talla: i.talla ?? "",
        color: i.color ?? "",
        cantidad: i.cantidad,
      })),
      observaciones,
    },
  });
}

export async function listarSolicitudes() {
  return pedir("/api/cotizaciones/solicitudes/");
}