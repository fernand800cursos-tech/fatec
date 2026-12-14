import { useState } from "react";
import {
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";

import FormField from "../components/FormField";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login, usuario, cargando } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [datos, setDatos] = useState({
    email: "",
    password: "",
  });

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [errores, setErrores] = useState({});

  const origen = location.state?.from;

  const destino =
    typeof origen === "string" &&
    origen.startsWith("/") &&
    !origen.startsWith("//") &&
    !["/login", "/registro"].includes(origen)
      ? origen
      : "/mi-cuenta";

  function actualizar(evento) {
    const { name, value } = evento.target;

    setDatos((actual) => ({ ...actual, [name]: value }));
    setErrores((actual) => ({ ...actual, [name]: undefined }));
    setError("");
  }

  async function enviar(evento) {
    evento.preventDefault();
    if (enviando) return;

    setEnviando(true);
    setError("");
    setErrores({});

    try {
      await login(datos);
      navigate(destino, { replace: true });
    } catch (error) {
      setError(
        error.status === 422
          ? "Revisa los datos ingresados."
          : error.message
      );

      setErrores(error.errors || {});
    } finally {
      setEnviando(false);
    }
  }

  if (cargando) {
    return (
      <p role="status" className="py-20 text-center">
        Comprobando sesión...
      </p>
    );
  }

  if (usuario) {
    return <Navigate to={destino} replace />;
  }

  return (
    <section className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-2xl border border-fatec-gris/20 bg-white p-7 shadow-sm">
        <span className="text-xs font-bold tracking-widest text-fatec-cobre">
          BIENVENIDO A FATEC
        </span>

        <h1 className="mt-3 text-3xl font-bold text-fatec-azul">
          Iniciar sesión
        </h1>

        <form onSubmit={enviar} className="mt-7 space-y-5">
          <FormField
            name="email"
            label="Correo electrónico"
            type="email"
            autoComplete="username"
            required
            value={datos.email}
            onChange={actualizar}
            error={errores.email?.[0]}
          />

          <FormField
            name="password"
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            required
            value={datos.password}
            onChange={actualizar}
            error={errores.password?.[0]}
          />

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={enviando}
            className="w-full rounded-lg bg-fatec-azul px-5 py-3 font-semibold text-white disabled:opacity-60"
          >
            {enviando ? "Ingresando..." : "Ingresar"}
          </button>
        </form>

        <p className="mt-6 text-sm leading-relaxed text-fatec-gris">
          Los escritores acceden mediante invitación del
          administrador. Las cuentas de participantes se
          habilitarán desde las inscripciones a cursos y eventos.
        </p>
      </div>
    </section>
  );
}