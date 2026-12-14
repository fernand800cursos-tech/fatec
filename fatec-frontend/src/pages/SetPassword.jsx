import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import FormField from "../components/FormField";
import { solicitar } from "../services/api";

export default function SetPassword() {
  const [parametros] = useSearchParams();

  const token = parametros.get("token") || "";
  const email = parametros.get("email") || "";

  const [password, setPassword] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);

  const requisitos = [
    {
      texto: "10 caracteres como mínimo",
      cumple: Array.from(password).length >= 10,
    },
    {
      texto: "una mayúscula",
      cumple: /\p{Lu}/u.test(password),
    },
    {
      texto: "una minúscula",
      cumple: /\p{Ll}/u.test(password),
    },
    {
      texto: "un número",
      cumple: /\p{N}/u.test(password),
    },
  ];

  const cumplidos = requisitos.filter((r) => r.cumple).length;
  const valida = cumplidos === 4;

  const pendientes = requisitos
    .filter((r) => !r.cumple)
    .map((r) => r.texto);

  async function enviar(evento) {
    evento.preventDefault();
    if (enviando) return;

    setError("");

    if (!valida) {
      setError("La contraseña no cumple todos los requisitos.");
      return;
    }

    if (password !== confirmacion) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setEnviando(true);

    try {
      await solicitar("/auth/writer-password", {
        method: "POST",
        datos: {
          token,
          email,
          password,
          password_confirmation: confirmacion,
        },
      });

      setPassword("");
      setConfirmacion("");
      setExito(true);
    } catch (error) {
      const detalle = Object.values(error.errors || {})
        .flat()
        .join(" ");

      setError(detalle || error.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-2xl border border-fatec-gris/20 bg-white p-7 shadow-sm">
        <h1 className="text-3xl font-bold text-fatec-azul">
          Establecer contraseña
        </h1>

        {!token || !email ? (
          <p role="alert" className="mt-5 text-red-700">
            Falta información de la invitación. Abre el enlace
            completo que recibiste.
          </p>
        ) : exito ? (
          <div className="mt-6">
            <p role="status" className="text-emerald-700">
              Contraseña establecida correctamente.
            </p>

            <Link
              to="/login"
              className="mt-6 inline-block rounded-lg bg-fatec-azul px-5 py-3 text-white"
            >
              Iniciar sesión
            </Link>
          </div>
        ) : (
          <>
            <p className="mt-4 break-words text-sm text-fatec-gris">
              Cuenta: {email}
            </p>

            <form onSubmit={enviar} className="mt-6 space-y-5">
              <div>
                <FormField
                  name="password"
                  label="Nueva contraseña"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={10}
                  disabled={enviando}
                  value={password}
                  onChange={(evento) =>
                    setPassword(evento.target.value)
                  }
                />

                {password.length > 0 && (
                  <div className="mt-3">
                    <div
                      role="progressbar"
                      aria-label="Requisitos de contraseña"
                      aria-valuemin={0}
                      aria-valuemax={4}
                      aria-valuenow={cumplidos}
                      className={`h-1.5 overflow-hidden rounded-full ${
                        valida ? "bg-emerald-100" : "bg-red-100"
                      }`}
                    >
                      <div
                        className={`h-full rounded-full ${
                          valida ? "bg-emerald-600" : "bg-red-500"
                        }`}
                        style={{
                          width: `${Math.max((cumplidos / 4) * 100, 8)}%`,
                        }}
                      />
                    </div>

                    <p
                      role="status"
                      className={`mt-2 text-xs ${
                        valida ? "text-emerald-700" : "text-red-700"
                      }`}
                    >
                      {valida
                        ? "La contraseña cumple los requisitos."
                        : `Falta: ${pendientes.join(", ")}.`}
                    </p>
                  </div>
                )}
              </div>

              <FormField
                name="password_confirmation"
                label="Confirmar contraseña"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
                disabled={enviando}
                value={confirmacion}
                onChange={(evento) =>
                  setConfirmacion(evento.target.value)
                }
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
                {enviando ? "Guardando..." : "Guardar contraseña"}
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}