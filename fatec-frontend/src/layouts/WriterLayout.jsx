import { Link, NavLink, Outlet } from "react-router-dom";

export default function WriterLayout() {
  function estiloEnlace({ isActive }) {
    return [
      "rounded-lg px-4 py-3 text-sm font-semibold",
      "focus-visible:outline-2 focus-visible:outline-offset-4",
      "focus-visible:outline-fatec-azul",
      isActive
        ? "bg-fatec-azul text-white"
        : "bg-white text-fatec-azul hover:bg-fatec-suave",
    ].join(" ");
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold tracking-widest text-fatec-cobre">
            ESPACIO DEL AUTOR
          </span>

          <h1 className="mt-3 text-3xl font-bold">
            Panel del escritor
          </h1>
        </div>

        <Link
          to="/mi-cuenta"
          className="text-sm font-semibold text-fatec-cobre hover:underline"
        >
          Mi cuenta →
        </Link>
      </div>

      <nav
        aria-label="Panel del escritor"
        className="mt-8 flex flex-wrap gap-3"
      >
        <NavLink to="/escritor/perfil" className={estiloEnlace}>
          Mi perfil
        </NavLink>

        <NavLink to="/escritor/articulos" className={estiloEnlace}>
          Mis artículos
        </NavLink>
      </nav>

      <div className="mt-8">
        <Outlet />
      </div>
    </section>
  );
}