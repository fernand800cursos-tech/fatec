import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-fatec-azul text-fatec-marfil">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xl font-bold tracking-wider">
            FATEC
          </p>

          <p className="mt-2 text-sm text-fatec-marfil/70">
            Faro Teológico en Contexto
          </p>
        </div>

        <div className="flex flex-wrap gap-5 text-sm">
          <Link to="/acerca-de" className="hover:underline">
            Acerca de
          </Link>

          <Link to="/contacto" className="hover:underline">
            Contacto
          </Link>
        </div>

        <p className="text-xs text-fatec-marfil/60">
          © {new Date().getFullYear()} FATEC
        </p>
      </div>
    </footer>
  );
}