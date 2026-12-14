import { Link, NavLink, Outlet } from "react-router-dom";

const enlaces = [
  { nombre: "Resumen", ruta: "/admin", exacto: true },
  { nombre: "Categorías", ruta: "/admin/categorias" },
  { nombre: "Escritores", ruta: "/admin/escritores" },
  { nombre: "Revisar artículos", ruta: "/admin/articulos" },
  { nombre: "Cursos", ruta: "/admin/cursos" },
  { nombre: "Inscripciones", ruta: "/admin/inscripciones" },
  { nombre: "Reportes de asistencia", ruta: "/admin/asistencia" },
  { nombre: "Eventos", ruta: "/admin/eventos" },
  { nombre: "Galería", ruta: "/admin/galeria" },
  { nombre: "Información institucional", ruta: "/admin/informacion" },
];

export default function AdminLayout() {
  return (
    <div className="min-h-screen bg-fatec-marfil">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/images/fatec-logo.jpeg"
              alt="Logo de FATEC"
              className="h-14 w-14 rounded-full border border-slate-200 bg-white object-cover"
            />

            <div>
              <p className="text-xl font-bold text-fatec-azul">FATEC</p>
              <p className="text-sm text-fatec-gris">
                Panel de administración
              </p>
            </div>
          </Link>

          <Link
            to="/"
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-fatec-azul transition hover:bg-fatec-suave"
          >
            Ver sitio web
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="self-start rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="mb-3 px-4 text-xs font-bold uppercase tracking-wider text-fatec-gris">
            Administración
          </p>

          <nav aria-label="Menú del administrador" className="space-y-2">
            {enlaces.map((enlace) => (
              <NavLink
                key={enlace.ruta}
                to={enlace.ruta}
                end={enlace.exacto ?? false}
                className={({ isActive }) =>
                  `block rounded-xl px-4 py-3 font-semibold transition ${
                    isActive
                      ? "bg-fatec-azul text-white"
                      : "text-fatec-azul hover:bg-fatec-suave"
                  }`
                }
              >
                {enlace.nombre}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}