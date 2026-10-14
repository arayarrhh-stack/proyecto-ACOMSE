import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

function VerificarCorreo() {
  const { state } = useLocation();
  const email = state?.email;
  const [reenviado, setReenviado] = useState(false);

  function reenviar() {
    // Cuando exista el backend, aquí se pedirá el reenvío del correo
    console.log("Reenviar correo de activación a:", email);
    setReenviado(true);
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50 p-4">
      <div className="bg-white p-8 rounded-lg shadow w-full max-w-md text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-800">Revisa tu correo</h1>

        <p className="text-slate-600">
          {email ? (
            <>
              Enviamos un enlace de activación a{" "}
              <span className="font-semibold">{email}</span>.
            </>
          ) : (
            "Enviamos un enlace de activación a tu correo."
          )}{" "}
          El enlace es de un solo uso y caduca a las 48 horas.
        </p>

        <p className="text-sm text-slate-500">
          Hasta que actives tu cuenta no podrás enviar solicitudes de cotización.
        </p>

        <button
          onClick={reenviar}
          className="w-full border border-blue-600 text-blue-600 font-medium py-2 rounded-md hover:bg-blue-50 transition"
        >
          Reenviar correo
        </button>
        {reenviado && (
          <p className="text-sm text-green-700">Te enviamos el correo nuevamente.</p>
        )}

        <Link to="/login" className="block text-sm text-blue-600 hover:underline">
          Ir a iniciar sesión
        </Link>
      </div>
    </div>
  );
}

export default VerificarCorreo;