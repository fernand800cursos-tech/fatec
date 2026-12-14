import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const enlaces = [
  { ruta: "/", nombre: "Inicio" },
  { ruta: "/galeria", nombre: "Galería" },
  { ruta: "/articulos", nombre: "Artículos" },
  { ruta: "/cursos", nombre: "Cursos" },
  { ruta: "/eventos", nombre: "Eventos" },
  { ruta: "/acerca-de", nombre: "Acerca de" },
  { ruta: "/contacto", nombre: "Contacto" },
];

export default function Header() {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { usuario, cargando } = useAuth();

  function estiloEnlace({ isActive }) {
    return [
      "rounded-lg px-3 py-2 text-sm font-medium",
      "transition-colors duration-200 motion-reduce:transition-none",
      "focus-visible:outline-2 focus-visible:outline-offset-4",
      "focus-visible:outline-fatec-azul",
      isActive
        ? "bg-fatec-suave text-fatec-azul"
        : "text-fatec-gris hover:bg-fatec-suave hover:text-fatec-azul",
    ].join(" ");
  }

  const rutaAcceso = usuario ? "/mi-cuenta" : "/login";
  const textoAcceso = usuario ? "Mi cuenta" : "Ingresar";

  const estiloAcceso =
    "rounded-lg bg-fatec-azul px-4 py-2 text-center text-sm font-semibold text-white hover:bg-[#193547] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fatec-azul";

  return (
    <header className="border-b border-fatec-azul/10 bg-white text-fatec-azul">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex min-h-24 items-center justify-between gap-4">
          <Link
            to="/"
            className="group flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fatec-azul"
            onClick={() => setMenuAbierto(false)}
          >
            <img
              src="/images/fatec-logo.jpeg"
              alt="Logo de FATEC"
              width="56"
              height="56"
              className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-fatec-cobre/25 transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
            />

            <div>
              <span className="block text-xl font-bold tracking-wider">
                FATEC
              </span>

              <span className="block text-xs text-fatec-gris">
                Faro Teológico en Contexto
              </span>
            </div>
          </Link>

          <nav
            className="hidden items-center gap-1 xl:flex"
            aria-label="Navegación principal"
          >
            {enlaces.map((enlace) => (
              <NavLink
                key={enlace.ruta}
                to={enlace.ruta}
                end={enlace.ruta === "/"}
                className={estiloEnlace}
              >
                {enlace.nombre}
              </NavLink>
            ))}

            {!cargando && (
              <Link
                to={rutaAcceso}
                className={`${estiloAcceso} ml-2`}
              >
                {textoAcceso}
              </Link>
            )}
          </nav>

          <button
            type="button"
            className="shrink-0 rounded-lg border border-fatec-azul/20 px-4 py-2 text-sm hover:bg-fatec-suave focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fatec-azul xl:hidden"
            aria-expanded={menuAbierto}
            aria-controls="menu-movil"
            onClick={() => setMenuAbierto(!menuAbierto)}
          >
            {menuAbierto ? "Cerrar" : "Menú"}
          </button>
        </div>

        <nav
          id="menu-movil"
          hidden={!menuAbierto}
          className={
            menuAbierto
              ? "menu-animado grid gap-1 border-t border-fatec-azul/10 py-4 xl:hidden"
              : "hidden"
          }
          aria-label="Navegación móvil"
        >
          {enlaces.map((enlace) => (
            <NavLink
              key={enlace.ruta}
              to={enlace.ruta}
              end={enlace.ruta === "/"}
              className={estiloEnlace}
              onClick={() => setMenuAbierto(false)}
            >
              {enlace.nombre}
            </NavLink>
          ))}

          {!cargando && (
            <Link
              to={rutaAcceso}
              className={`${estiloAcceso} mt-3`}
              onClick={() => setMenuAbierto(false)}
            >
              {textoAcceso}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}