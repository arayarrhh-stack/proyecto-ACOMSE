import { createContext, useContext, useState } from "react";

const AuthContext = createContext();

// Usuarios de prueba: se reemplazan por el backend más adelante
const usuariosDePrueba = [
  { email: "cliente@acomse.cl", password: "Cliente123", nombre: "Juan Pérez", rol: "cliente" },
  { email: "admin@acomse.cl", password: "Admin123", nombre: "Administradora", rol: "admin" },
];

function leerUsuarioGuardado() {
  try {
    const guardado = localStorage.getItem("usuario");
    return guardado ? JSON.parse(guardado) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(leerUsuarioGuardado);

  function login(email, password) {
    const encontrado = usuariosDePrueba.find(
      (u) => u.email === email && u.password === password
    );
    if (!encontrado) return null;

    const sesion = {
      email: encontrado.email,
      nombre: encontrado.nombre,
      rol: encontrado.rol,
    };
    setUsuario(sesion);
    try {
      localStorage.setItem("usuario", JSON.stringify(sesion));
    } catch {
      // si el navegador no permite guardar, la sesión dura hasta recargar
    }
    return sesion;
  }

  function logout() {
    setUsuario(null);
    try {
      localStorage.removeItem("usuario");
    } catch {
      // nada que hacer
    }
  }

  return (
    <AuthContext.Provider value={{ usuario, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}