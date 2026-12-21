import { pedir } from "./api";

export function listarClientes(termino = "") {
  const q = termino.trim();
  return pedir(`/api/usuarios/clientes/${q ? `?q=${encodeURIComponent(q)}` : ""}`);
}

export function obtenerCliente(id) {
  return pedir(`/api/usuarios/clientes/${id}/`);
}

export async function listarUsuariosAdmin() {
  const data = await pedir("/api/usuarios/admin/");
  return Array.isArray(data) ? data : data?.results || [];
}

export async function crearAdministrador(datos) {
  return await pedir("/api/usuarios/admin/", { metodo: "POST", cuerpo: datos });
}

export async function cambiarRolUsuario(usuarioId, rol) {
  return await pedir(`/api/usuarios/admin/${usuarioId}/rol/`, { metodo: "PATCH", cuerpo: { rol } });
}

export async function eliminarUsuarioAdmin(usuarioId, motivo) {
  return await pedir(`/api/usuarios/admin/${usuarioId}/eliminar/`, { metodo: "POST", cuerpo: { motivo } });
}

export async function cambiarEstadoUsuario(usuarioId, activo) {
  return await pedir(`/api/usuarios/admin/${usuarioId}/estado/`, { metodo: "PATCH", cuerpo: { activo } });
}

export async function enviarMensajeCliente(clienteId, { asunto, mensaje }) {
  return await pedir(`/api/usuarios/clientes/${clienteId}/mensaje/`, {
    metodo: "POST",
    cuerpo: { asunto, mensaje },
  });
}
