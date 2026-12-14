import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { solicitar } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const accesos = [
  {
    titulo: "Artículos",
    descripcion: "Revisar y administrar publicaciones.",
    ruta: "/admin/articulos",
  },
  {
    titulo: "Cursos",
    descripcion: "Administrar la oferta de formación.",
    ruta: "/admin/cursos",
  },
  {
    titulo: "Eventos",
    descripcion: "Organizar encuentros y actividades.",
    ruta: "/admin/eventos",
  },
  {
    titulo: "Escritores",
    descripcion: "Gestionar el acceso de los autores.",
    ruta: "/admin/escritores",
  },
];

export default function Dashboard() {
  const { usuario } = useAuth();

  const [estado, setEstado] = useState({
    cargando: true,
    mensaje: "",
    error: "",
  });

  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let activo = true;

    async function comprobarAcceso() {
      setEstado({
        cargando: true,
        mensaje: "",
        error: "",
      });

      try {
        const respuesta = await solicitar("/admin/resumen", {
          signal: controller.signal,
        });

        if (activo) {
          setEstado({
            cargando: false,
            mensaje: respuesta.message,
            error: "",
          });
        }
      } catch (error) {
        if (!activo || error.name === "AbortError") return;

        setEstado({
          cargando: false,
          mensaje: "",
          error:
            error.status === 403
              ? "Laravel no autorizó el acceso administrativo. Cierra sesión y revisa el rol de tu cuenta."
              : error.message,
        });
      }
    }

    comprobarAcceso();

    return () => {
      activo = false;
      controller.abort();
    };
  }, [intento]);

  return (
    <section>
      <span className="text-xs font-bold tracking-widest text-fatec-cobre">
        PANEL ADMINISTRATIVO
      </span>

      <h1 className="mt-3 text-3xl font-bold">
        Bienvenido, {usuario.name}
      </h1>

      <p className="mt-3 text-fatec-gris">
        Desde este espacio administrarás el contenido de FATEC.
      </p>

      {estado.cargando && (
        <p
          role="status"
          className="mt-6 rounded-xl bg-white p-4 text-sm text-fatec-gris"
        >
          Comprobando permisos con Laravel...
        </p>
      )}

      {estado.error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <p className="text-sm text-red-700">
            {estado.error}
          </p>

          <button
            type="button"
            onClick={() => setIntento((valor) => valor + 1)}
            className="mt-3 text-sm font-semibold text-red-800 underline"
          >
            Reintentar
          </button>
        </div>
      )}

      {estado.mensaje && (
        <>
          <p
            role="status"
            className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
          >
            {estado.mensaje}
          </p>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {accesos.map((acceso) => (
              <Link
                key={acceso.ruta}
                to={acceso.ruta}
                className="rounded-2xl border border-fatec-gris/20 bg-white p-6 shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fatec-azul"
              >
                <h2 className="text-xl font-bold">
                  {acceso.titulo}
                </h2>

                <p className="mt-3 text-sm text-fatec-gris">
                  {acceso.descripcion}
                </p>

                <span className="mt-5 inline-block text-sm font-semibold text-fatec-cobre">
                  Abrir sección →
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </section>
  );
}