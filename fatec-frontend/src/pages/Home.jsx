import { Link } from "react-router-dom";
import HeroCarousel from "../components/HeroCarousel";

const secciones = [
  {
    titulo: "Artículos",
    descripcion:
      "Explora escritos y reflexiones de nuestros autores.",
    ruta: "/articulos",
    numero: "01",
    retardo: "entrada-retardo-1",
  },
  {
    titulo: "Cursos",
    descripcion:
      "Conoce las propuestas de formación y sus inscripciones.",
    ruta: "/cursos",
    numero: "02",
    retardo: "entrada-retardo-2",
  },
  {
    titulo: "Eventos",
    descripcion:
      "Descubre nuestros próximos encuentros y actividades.",
    ruta: "/eventos",
    numero: "03",
    retardo: "entrada-retardo-3",
  },
];

export default function Home() {
  return (
    <>
      <HeroCarousel />

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <span className="text-xs font-bold tracking-widest text-fatec-cobre">
          EXPLORA FATEC
        </span>

        <h2 className="mt-3 text-3xl font-bold text-fatec-azul">
          Formación, lectura y encuentro
        </h2>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {secciones.map((seccion) => (
            <div
              key={seccion.ruta}
              className={`entrada-suave ${seccion.retardo} h-full`}
            >
              <article className="group flex h-full flex-col rounded-2xl border border-fatec-gris/20 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-2 hover:border-fatec-cobre/40 hover:shadow-xl motion-reduce:transform-none motion-reduce:transition-none">
                <span className="text-sm font-bold text-fatec-cobre">
                  {seccion.numero}
                </span>

                <h3 className="mt-4 text-2xl font-bold text-fatec-azul">
                  {seccion.titulo}
                </h3>

                <p className="mt-3 flex-1 leading-relaxed text-fatec-gris">
                  {seccion.descripcion}
                </p>

                <Link
                  to={seccion.ruta}
                  className="mt-6 inline-flex items-center gap-2 self-start rounded-sm font-semibold text-fatec-cobre hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fatec-azul"
                >
                  Ver {seccion.titulo.toLowerCase()}

                  <span
                    aria-hidden="true"
                    className="inline-block transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none"
                  >
                    →
                  </span>
                </Link>
              </article>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}