import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const diapositivas = [
  {
    imagen: "/images/inicio-1.jpg",
    alt: "Actividad de formación de FATEC",
    etiqueta: "FARO TEOLÓGICO EN CONTEXTO",
    titulo: "Un espacio para aprender y reflexionar",
    descripcion:
      "Conoce nuestra organización y sus propuestas de formación.",
    boton: "Conoce FATEC",
    ruta: "/acerca-de",
  },
  {
    imagen: "/images/inicio-2.jpeg",
    alt: "Encuentro de estudio y aprendizaje",
    etiqueta: "FORMACIÓN",
    titulo: "Descubre nuestros cursos",
    descripcion:
      "Encuentra oportunidades para profundizar en la reflexión teológica.",
    boton: "Explorar cursos",
    ruta: "/cursos",
  },
  {
    imagen: "/images/inicio-3.jpg",
    alt: "Encuentro de la comunidad de FATEC",
    etiqueta: "ENCUENTROS",
    titulo: "Participa en nuestros eventos",
    descripcion:
      "Conoce las próximas actividades y espacios de encuentro.",
    boton: "Ver eventos",
    ruta: "/eventos",
  },
];

export default function HeroCarousel() {
  const [actual, setActual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [cursorDentro, setCursorDentro] = useState(false);
  const [focoDentro, setFocoDentro] = useState(false);
  const [movimientoReducido, setMovimientoReducido] = useState(true);
  const [paginaVisible, setPaginaVisible] = useState(true);

  useEffect(() => {
    const consulta = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    function actualizarPreferencia() {
      setMovimientoReducido(consulta.matches);
    }

    function actualizarVisibilidad() {
      setPaginaVisible(!document.hidden);
    }

    actualizarPreferencia();
    actualizarVisibilidad();

    consulta.addEventListener("change", actualizarPreferencia);
    document.addEventListener(
      "visibilitychange",
      actualizarVisibilidad
    );

    return () => {
      consulta.removeEventListener("change", actualizarPreferencia);
      document.removeEventListener(
        "visibilitychange",
        actualizarVisibilidad
      );
    };
  }, []);

  const reproduccionActiva =
    !pausado &&
    !cursorDentro &&
    !focoDentro &&
    !movimientoReducido &&
    paginaVisible;

  useEffect(() => {
    if (!reproduccionActiva) return;

    const temporizador = window.setTimeout(() => {
      setActual((indice) => (indice + 1) % diapositivas.length);
    }, 6000);

    return () => window.clearTimeout(temporizador);
  }, [actual, reproduccionActiva]);

  function anterior() {
    setActual(
      (indice) =>
        (indice - 1 + diapositivas.length) % diapositivas.length
    );
  }

  function siguiente() {
    setActual((indice) => (indice + 1) % diapositivas.length);
  }

  return (
    <section
      className="relative isolate overflow-hidden bg-fatec-azul text-white"
      aria-label="Contenido destacado de FATEC"
      aria-roledescription="carrusel"
      onMouseEnter={() => setCursorDentro(true)}
      onMouseLeave={() => setCursorDentro(false)}
      onFocusCapture={() => setFocoDentro(true)}
      onBlurCapture={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) {
          setFocoDentro(false);
        }
      }}
    >
      <div
        aria-live={reproduccionActiva ? "off" : "polite"}
        aria-atomic="true"
      >
        {diapositivas.map((diapositiva, indice) => (
          <div
            key={diapositiva.imagen}
            hidden={indice !== actual}
            role="group"
            aria-roledescription="diapositiva"
            aria-label={`${indice + 1} de ${diapositivas.length}`}
            className={
              indice === actual
                ? "relative flex min-h-[520px] items-center sm:min-h-[580px] lg:min-h-[620px]"
                : "hidden"
            }
          >
            <img
              src={diapositiva.imagen}
              alt={diapositiva.alt}
              className="absolute inset-0 h-full w-full object-cover"
              loading={indice === 0 ? "eager" : "lazy"}
              fetchPriority={indice === 0 ? "high" : "auto"}
            />

            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/30" />

            <div className="relative mx-auto w-full max-w-7xl px-14 pt-12 pb-28 sm:px-20 lg:px-24">
              <div className="entrada-suave max-w-2xl">
                <span className="text-xs font-bold tracking-[0.2em] text-fatec-marfil sm:text-sm">
                  {diapositiva.etiqueta}
                </span>

                <h1 className="mt-5 text-3xl leading-tight font-bold sm:text-5xl lg:text-6xl">
                  {diapositiva.titulo}
                </h1>

                <p className="mt-6 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
                  {diapositiva.descripcion}
                </p>

                <Link
                  to={diapositiva.ruta}
                  className="mt-8 inline-block rounded-lg bg-white px-6 py-3 font-semibold text-fatec-azul transition-colors hover:bg-fatec-marfil focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none"
                >
                  {diapositiva.boton}
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={anterior}
        aria-label="Diapositiva anterior"
        className="absolute top-1/2 left-2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/40 text-2xl transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none sm:left-5 sm:h-12 sm:w-12"
      >
        <span aria-hidden="true">‹</span>
      </button>

      <button
        type="button"
        onClick={siguiente}
        aria-label="Diapositiva siguiente"
        className="absolute top-1/2 right-2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/40 text-2xl transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none sm:right-5 sm:h-12 sm:w-12"
      >
        <span aria-hidden="true">›</span>
      </button>

      <div className="absolute inset-x-0 bottom-5 flex flex-wrap items-center justify-center gap-3 px-4">
        <div
          className="flex items-center rounded-full bg-black/40 px-2"
          role="group"
          aria-label="Seleccionar diapositiva"
        >
          {diapositivas.map((diapositiva, indice) => (
            <button
              key={diapositiva.imagen}
              type="button"
              onClick={() => setActual(indice)}
              aria-label={`Mostrar diapositiva ${indice + 1}: ${diapositiva.titulo}`}
              aria-pressed={indice === actual}
              className="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-white"
            >
              <span
                aria-hidden="true"
                className={`h-3 w-3 rounded-full ${
                  indice === actual ? "bg-white" : "bg-white/40"
                }`}
              />
            </button>
          ))}
        </div>

        {!movimientoReducido && (
          <button
            type="button"
            onClick={() => setPausado(!pausado)}
            aria-label={
              pausado
                ? "Activar cambio automático"
                : "Pausar cambio automático"
            }
            className="rounded-full border border-white/30 bg-black/40 px-4 py-2 text-sm hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {pausado ? "Reanudar" : "Pausar"}
          </button>
        )}
      </div>
    </section>
  );
}