import { useState } from "react";
import { Link } from "react-router-dom";

function Registro() {
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorPassword, setErrorPassword] = useState("");

  function handleSubmit(e) {
    e.preventDefault();

    const tieneMayuscula = /[A-Z]/.test(password);
    const tieneNumero = /[0-9]/.test(password);
    const largoValido = password.length >= 8;

    if (!tieneMayuscula || !tieneNumero || !largoValido) {
        setErrorPassword(
        "La contraseña debe tener al menos 8 caracteres, una mayúscula y un número."
        );
        return;
    }

    if (password !== confirmPassword) {
        setErrorPassword("Las contraseñas no coinciden");
        return;
    }

    setErrorPassword("");
    console.log("Intento de registro:", { nombre, email, password });
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50">
      <form
        onSubmit={handleSubmit}
        className="bg-white p-8 rounded-lg shadow w-full max-w-sm space-y-4"
      >
        <h1 className="text-2xl font-bold text-slate-800 text-center">
          Crear cuenta
        </h1>

        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">
            Nombre completo
          </label>
          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="w-full border border-slate-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Juan Pérez"
            required
          />
        </div>

        <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">
                Correo
            </label>
            <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-slate-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="correo@empresa.com"
                required
            />
            </div>

        <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">
                Contraseña
            </label>
            <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="••••••••"
                required
            />
            <p className="text-xs text-slate-400 mt-1">
                Mínimo 8 caracteres, con al menos una mayúscula y un número.
            </p>

            {errorPassword && (
                <p className="text-sm text-red-600 mt-1">{errorPassword}</p>
            )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">
            Confirmar contraseña
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full border border-slate-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="••••••••"
            required
          />
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 text-white font-semibold py-2 rounded-md hover:bg-blue-700 transition"
        >
          Registrarse
        </button>

        <p className="text-sm text-slate-500 text-center">
          ¿Ya tienes cuenta?{" "}
          <Link
            to="/login"
            className="text-blue-600 font-medium hover:underline"
          >
            Inicia sesión
          </Link>
        </p>
      </form>
    </div>
  );
}

export default Registro;