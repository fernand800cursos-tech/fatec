import { useState } from "react";
import {
  Link,
  Navigate,
  useNavigate,
} from "react-router-dom";

import FormField from "../components/FormField";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register, usuario, cargando } = useAuth();
  const navigate = useNavigate();

  const [datos, setDatos] = useState({
    name: "",
    email: "",
    password: "",
    password_confirmation: "",
  });

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [errores, setErrores] = useState({});

  const requisitos = [
    {
      texto: "10 caracteres como mínimo",
      cumple: Array.from(datos.password).length >= 10,
    },
    {
      texto: "una mayúscula",
      cumple: /\p{Lu}/u.test(datos.password),
    },
    {
      texto: "una minúscula",
      cumple: /\p{Ll}/u.test(datos.password),
    },
    {
      texto: "un número",
      cumple: /\p{N}/u.test(datos.password),
    },
  ];

  const cumplidos = requisitos.filter(
    (requisito) => requisito.cumple
  ).length;

  const passwordValida = cumplidos === requisitos.length;
  const porcentaje = (cumplidos / requisitos.length) * 100;
  const escribiendoPassword = datos.password.length > 0;

  const pendientes = requisitos
    .filter((requisito) => !requisito.cumple)
    .map((requisito) => requisito.texto);

  const coinciden =
    datos.password === datos.password_confirmation;

  function actualizar(evento) {
    const { name, value } = evento.target;

    setDatos((actuales) => ({
      ...actuales,
      [name]: value,
    }));

    setErrores((actuales) => ({
      ...actuales,
      [name]: undefined,
    }));

    setError("");
  }

  async function enviar(evento) {
    evento.preventDefault();

    if (enviando) return;

    setError("");
    setErrores({});

    if (!passwordValida) {
      setErrores({
        password: [
          "La contraseña todavía no cumple los requisitos.",
        ],
      });

      return;
    }

    if (!coinciden) {
      setErrores({
        password_confirmation: [
          "Las contraseñas no coinciden.",
        ],
      });

      return;
    }

    setEnviando(true);

    try {
      await register(datos);
      navigate("/mi-cuenta", { replace: true });
    } catch (error) {
      setError(
        error.status === 422
          ? "Revisa los campos del formulario."
          : error.message
      );

      setErrores(error.errors || {});
    } finally {
      setEnviando(false);
    }
  }

  if (cargando) {
    return (
      <p className="py-20 text-center" role="status">
        Comprobando sesión...
      </p>
    );
  }

  if (usuario) {
    return <Navigate to="/mi-cuenta" replace />;
  }

  return (
    <section className="mx-auto max-w-lg px-4 py-14">
      <div className="rounded-2xl border border-fatec-gris/20 bg-white p-6 shadow-sm sm:p-8">
        <span className="text-xs font-bold tracking-widest text-fatec-cobre">
          FORMA PARTE DE FATEC
        </span>

        <h1 className="mt-3 text-3xl font-bold text-fatec-azul">
          Crear una cuenta
        </h1>

        <p className="mt-3 text-sm text-fatec-gris">
          Tu cuenta se registrará como participante.
          El acceso como escritor requiere aprobación.
        </p>

        <form onSubmit={enviar} className="mt-7 space-y-5">
          <FormField
            name="name"
            label="Nombre completo"
            type="text"
            autoComplete="name"
            maxLength={120}
            required
            value={datos.name}
            onChange={actualizar}
            error={errores.name?.[0]}
          />

          <FormField
            name="email"
            label="Correo electrónico"
            type="email"
            autoComplete="email"
            maxLength={255}
            required
            value={datos.email}
            onChange={actualizar}
            error={errores.email?.[0]}
          />

          <div>
            <FormField
              name="password"
              label="Contraseña"
              type="password"
              autoComplete="new-password"
              minLength={10}
              required
              value={datos.password}
              onChange={actualizar}
              error={errores.password?.[0]}
            />

            {escribiendoPassword && (
              <div className="mt-3">
                <div
                  role="progressbar"
                  aria-label="Requisitos de contraseña"
                  aria-valuemin={0}
                  aria-valuemax={4}
                  aria-valuenow={cumplidos}
                  aria-valuetext={
                    passwordValida
                      ? "La contraseña cumple los requisitos"
                      : `${cumplidos} de 4 requisitos cumplidos`
                  }
                  className={`h-1.5 overflow-hidden rounded-full ${
                    passwordValida
                      ? "bg-emerald-100"
                      : "bg-red-100"
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none ${
                      passwordValida
                        ? "bg-emerald-600"
                        : "bg-red-500"
                    }`}
                    style={{
                      width: `${Math.max(porcentaje, 8)}%`,
                    }}
                  />
                </div>

                <p
                  role="status"
                  className={`mt-2 text-xs leading-relaxed ${
                    passwordValida
                      ? "text-emerald-700"
                      : "text-red-700"
                  }`}
                >
                  {passwordValida
                    ? "La contraseña cumple los requisitos."
                    : `Falta: ${pendientes.join(", ")}.`}
                </p>
              </div>
            )}
          </div>

          <div>
            <FormField
              name="password_confirmation"
              label="Confirmar contraseña"
              type="password"
              autoComplete="new-password"
              minLength={10}
              required
              value={datos.password_confirmation}
              onChange={actualizar}
              error={errores.password_confirmation?.[0]}
            />

            {datos.password_confirmation.length > 0 &&
              !errores.password_confirmation?.[0] && (
                <p
                  role="status"
                  className={`mt-2 text-xs ${
                    coinciden
                      ? "text-emerald-700"
                      : "text-red-700"
                  }`}
                >
                  {coinciden
                    ? "Las contraseñas coinciden."
                    : "Las contraseñas no coinciden."}
                </p>
              )}
          </div>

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
            className="w-full rounded-lg bg-fatec-azul px-5 py-3 font-semibold text-white transition-colors hover:bg-[#193547] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fatec-azul disabled:cursor-wait disabled:opacity-60"
          >
            {enviando ? "Creando cuenta..." : "Registrarme"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-fatec-gris">
          ¿Ya tienes una cuenta?{" "}
          <Link
            to="/login"
            className="font-semibold text-fatec-cobre hover:underline"
          >
            Inicia sesión
          </Link>
        </p>
      </div>
    </section>
  );
}