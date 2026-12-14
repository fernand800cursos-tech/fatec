import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ roles = [] }) {
  const {
    usuario,
    cargando,
    errorSesion,
    reintentarSesion,
  } = useAuth();

  const location = useLocation();

  if (cargando) {
    return (
      <div
        className="px-4 py-20 text-center text-fatec-gris"
        role="status"
      >
        Comprobando sesión...
      </div>
    );
  }

  if (errorSesion) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p role="alert" className="text-red-700">
          {errorSesion}
        </p>

        <button
          type="button"
          onClick={reintentarSesion}
          className="mt-6 rounded-lg bg-fatec-azul px-5 py-3 text-white"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (!usuario) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from:
            location.pathname +
            location.search +
            location.hash,
        }}
      />
    );
  }

  if (roles.length > 0 && !roles.includes(usuario.role)) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-bold text-fatec-azul">
          Acceso restringido
        </h1>

        <p className="mt-4 text-fatec-gris">
          Tu cuenta no tiene permiso para acceder a esta sección.
        </p>
      </section>
    );
  }

  return <Outlet />;
}