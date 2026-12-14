import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-24 text-center">
      <p className="font-bold text-[#87502A]">404</p>

      <h1 className="mt-4 text-4xl font-bold">
        Página no encontrada
      </h1>

      <p className="mt-5 text-slate-600">
        La dirección que visitaste no existe.
      </p>

      <Link
        to="/"
        className="mt-8 inline-block rounded-lg bg-fatec-azul px-6 py-3 font-semibold text-fatec-marfil"
      >
        Volver al inicio
      </Link>
    </section>
  );
}