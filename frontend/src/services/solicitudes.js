import { pedir, descargarArchivo } from "./api";
import { abrirVisorDocumento } from "../components/compartidos/VisorDocumentoGlobal";


// Acepta enviarSolicitud(items, observaciones) o enviarSolicitud({ items, empresa, rut, comentarios, ... })
export async function enviarSolicitud(itemsOObjeto, observaciones = "") {
  let listaItems = itemsOObjeto;
  let textoObs = observaciones;

  if (!Array.isArray(itemsOObjeto) && itemsOObjeto && typeof itemsOObjeto === "object") {
    listaItems = itemsOObjeto.items || itemsOObjeto.productos || [];
    // Solo los comentarios del cliente: sus datos de contacto ya están en su cuenta
    // y no deben viajar en un texto que luego pueda salir en documentos al proveedor.
    textoObs = itemsOObjeto.observaciones || itemsOObjeto.comentarios || "";
  }

  return pedir("/api/cotizaciones/solicitudes/", {
    metodo: "POST",
    cuerpo: {
      items: (Array.isArray(listaItems) ? listaItems : []).map((i) => ({
        producto_id: i.producto_id ?? i.id,
        talla: i.talla ?? "",
        color: i.color ?? "",
        cantidad: Number(i.cantidad) || 1,
      })),
      observaciones: textoObs,
      direccion_despacho:
        (!Array.isArray(itemsOObjeto) && itemsOObjeto?.direccionDespacho) || "",
    },
  });
}

export async function listarSolicitudes() {
  return pedir("/api/cotizaciones/solicitudes/");
}

export async function registrarCotizacionProveedor(datos) {
  return pedir("/api/cotizaciones/proveedor/registrar/", {
    metodo: "POST",
    cuerpo: datos,
  });
}

export async function listarCotizacionesProveedor(solicitudId) {
  return pedir(`/api/cotizaciones/proveedor/registrar/?solicitud_id=${solicitudId}`);
}

export async function emitirOferta(datos) {
  return pedir("/api/cotizaciones/ofertas/", { metodo: "POST", cuerpo: datos });
}

export async function listarOfertas() {
  return pedir("/api/cotizaciones/ofertas/");
}

export async function responderOferta(ofertaId, datos) {
  return pedir(`/api/cotizaciones/ofertas/${ofertaId}/responder/`, {
    metodo: "POST",
    cuerpo: datos,
  });
}

export async function listarPedidos() {
  return pedir("/api/cotizaciones/pedidos/");
}



export async function descargarPdfOferta(ofertaId, folio) {
  const blob = await descargarArchivo(`/api/cotizaciones/ofertas/${ofertaId}/pdf/`);
  const url = URL.createObjectURL(blob);
  abrirVisorDocumento({
    url,
    nombre: `${folio}.pdf`,
    esPdf: true,
    esBlobUrl: true,
  });
}
export async function emitirOrdenCompra(pedidoId, datos) {
  return pedir(`/api/cotizaciones/pedidos/${pedidoId}/orden-compra/`, {
    metodo: "POST",
    cuerpo: datos,
  });
}

export async function registrarDespacho(pedidoId, datos) {
  return pedir(`/api/cotizaciones/pedidos/${pedidoId}/despacho/`, {
    metodo: "POST",
    cuerpo: datos,
  });
}


export async function descargarPdfSolicitud(solicitudId, folio) {
  const blob = await descargarArchivo(`/api/cotizaciones/solicitudes/${solicitudId}/pdf/`);
  const url = URL.createObjectURL(blob);
  abrirVisorDocumento({
    url,
    nombre: `${folio}.pdf`,
    esPdf: true,
    esBlobUrl: true,
  });
}