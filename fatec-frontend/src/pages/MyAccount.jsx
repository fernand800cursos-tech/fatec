import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const nombresRoles = {
  participante: "Participante",
  escritor: "Escritor",
  administrador: "Administrador",
};

export default function MyAccount() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();

  const [cerrando, setCerrando] = useState(false);
  const [error, setError] = useState("");

  async function salir() {
    if (cerrando) return;

    setCerrando(true);
    setError("");

    try {
      await logout();
      navigate("/", { replace: true });
    } catch (error) {
      setError(error.message);
    } finally {
      setCerrando(false);
    }
  }

  const estiloBoton =
    "mt-8 inline-block rounded-lg bg-fatec-azul px-5 py-3 font-semibold text-white hover:bg-[#193547] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fatec-azul";

  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <span className="text-xs font-bold tracking-widest text-fatec-cobre">
        MI CUENTA
      </span>

      <h1 className="mt-4 text-3xl font-bold">
        Bienvenido, {usuario.name}
      </h1>

      <div className="mt-8 rounded-2xl border border-fatec-gris/20 bg-white p-6">
        <dl className="space-y-5">
          <div>
            <dt className="text-sm text-fatec-gris">Nombre</dt>
            <dd className="font-semibold">{usuario.name}</dd>
          </div>

          <div>
            <dt className="text-sm text-fatec-gris">
              Correo electrónico
            </dt>
            <dd className="break-words font-semibold">
              {usuario.email}
            </dd>
          </div>

          <div>
            <dt className="text-sm text-fatec-gris">
              Tipo de cuenta
            </dt>
            <dd className="font-semibold">
              {nombresRoles[usuario.role] || usuario.role}
            </dd>
          </div>
        </dl>

        {usuario.role === "administrador" && (
          <Link to="/admin" className={estiloBoton}>
            Abrir panel administrativo →
          </Link>
        )}

        {usuario.role === "escritor" && (
          <Link to="/escritor/perfil" className={estiloBoton}>
            Abrir panel del escritor →
          </Link>
        )}

        {usuario.role === "participante" && (
          <p className="mt-8 text-sm text-fatec-gris">
            Aquí podrás consultar tus inscripciones cuando
            implementemos los cursos y eventos.
          </p>
        )}

        {error && (
          <p role="alert" className="mt-5 text-red-700">
            {error}
          </p>
        )}

        <div className="mt-6">
          <button
            type="button"
            onClick={salir}
            disabled={cerrando}
            className="rounded-lg border border-red-200 px-5 py-3 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
          >
            {cerrando ? "Cerrando sesión..." : "Cerrar sesión"}
          </button>
        </div>
      </div>
    </section>
  );
}