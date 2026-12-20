const KEY = "acomse_admin_vistos_v1";
export const EVENTO_BADGES_ADMIN = "acomse:admin-badges";

export function leerVistosAdmin() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      cotizaciones: Array.isArray(parsed.cotizaciones) ? parsed.cotizaciones.map(String) : [],
      pedidos: Array.isArray(parsed.pedidos) ? parsed.pedidos.map(String) : [],
    };
  } catch {
    return { cotizaciones: [], pedidos: [] };
  }
}

export function marcarVistoAdmin(clave, id) {
  const vistos = leerVistosAdmin();
  const strId = String(id);
  if (!vistos[clave].includes(strId)) {
    vistos[clave] = [...vistos[clave], strId];
    try {
      localStorage.setItem(KEY, JSON.stringify(vistos));
    } catch {}
    notificarCambioBadgesAdmin();
  }
  return vistos;
}

export function notificarCambioBadgesAdmin() {
  window.dispatchEvent(new Event(EVENTO_BADGES_ADMIN));
}
