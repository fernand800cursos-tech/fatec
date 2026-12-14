import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { solicitar } from "../../services/api";

export default function ArticleDetail() {
  const { id } = useParams();

  const [articulo, setArticulo] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  const tituloPagina = useRef(null);
  const tituloLector = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setError("");
      setArticulo(null);

      if (!/^\d+$/.test(id ?? "")) {
        setError("Este artículo no está disponible.");
        setCargando(false);
        return;
      }

      try {
        const respuesta = await solicitar(
          `/articulos/${id}`,
          {
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        setArticulo(respuesta.data);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.status === 404
            ? "Este artículo no está disponible."
            : err.message || "No se pudo cargar el artículo.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargar();

    return () => controller.abort();
  }, [id, intento]);

  useEffect(() => {
    if (!articulo) return;

    tituloPagina.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [articulo]);

  function irAlLector() {
    const elemento = tituloLector.current;

    if (!elemento) return;

    elemento.focus({ preventScroll: true });

    const reducirMovimiento = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    elemento.scrollIntoView({
      behavior: reducirMovimiento ? "auto" : "smooth",
      block: "start",
    });
  }

  if (cargando) {
    return (
      <div
        role="status"
        className="mx-auto max-w-7xl px-4 py-12 text-fatec-gris"
      >
        Cargando artículo…
      </div>
    );
  }

  if (error || !articulo) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <h1 className="text-2xl font-bold text-fatec-azul">
            No pudimos abrir el artículo
          </h1>

          <p role="alert" className="mt-3 text-fatec-gris">
            {error || "Este artículo no está disponible."}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/articulos"
              className="rounded-xl bg-fatec-azul px-4 py-3 font-semibold text-white"
            >
              Ver artículos
            </Link>

            <button
              type="button"
              onClick={() => setIntento((actual) => actual + 1)}
              className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-fatec-azul"
            >
              Reintentar
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <Link
        to="/articulos"
        className="inline-flex font-semibold text-fatec-azul hover:underline"
      >
        ← Ver todos los artículos
      </Link>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <span className="inline-flex rounded-full bg-fatec-suave px-3 py-1 text-sm font-semibold text-fatec-azul">
            {articulo.category?.name ?? "Artículo"}
          </span>

          <h1
            ref={tituloPagina}
            tabIndex={-1}
            className="mt-4 break-words text-3xl font-bold text-fatec-azul focus:outline-none sm:text-4xl"
          >
            {articulo.title}
          </h1>

          <p className="mt-4 text-sm text-fatec-cobre">
            Escrito por{" "}
            <span className="font-semibold">
              {articulo.author?.name ?? "Autor"}
            </span>
          </p>

          <p className="mt-6 whitespace-pre-line break-words leading-relaxed text-fatec-gris">
            {articulo.summary}
          </p>

          <button
            type="button"
            onClick={irAlLector}
            className="mt-6 rounded-xl bg-fatec-azul px-5 py-3 font-semibold text-white transition hover:opacity-90"
          >
            Ir a la lectura
          </button>
        </article>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-fatec-azul">
            Acerca del escritor
          </h2>

          {articulo.author?.photo_url ? (
            <img
              src={articulo.author.photo_url}
              alt={`Foto de ${articulo.author.name}`}
              className="mt-5 h-24 w-24 rounded-full object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="mt-5 flex h-24 w-24 items-center justify-center rounded-full bg-fatec-suave text-3xl font-bold text-fatec-azul"
            >
              {articulo.author?.name?.charAt(0) ?? "A"}
            </div>
          )}

          <p className="mt-4 font-bold text-fatec-azul">
            {articulo.author?.name ?? "Autor"}
          </p>

          <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-fatec-gris">
            {articulo.author?.biography?.trim() ||
              "El escritor todavía no ha agregado una biografía."}
          </p>
        </aside>
      </div>

      <section
        aria-labelledby="titulo-lectura-publica"
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6"
      >
        <h2
          ref={tituloLector}
          id="titulo-lectura-publica"
          tabIndex={-1}
          className="scroll-mt-6 text-xl font-bold text-fatec-azul focus:outline-none"
        >
          Lectura del artículo
        </h2>

        <p className="mb-5 mt-2 text-sm text-fatec-gris">
          Si tu navegador no muestra el documento, puedes{" "}
          <a
            href={articulo.pdf_url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-fatec-azul underline"
          >
            abrir el PDF en otra pestaña
          </a>
          .
        </p>

        <iframe
          key={articulo.id}
          src={articulo.pdf_url}
          title={`PDF: ${articulo.title}`}
          className="h-[80vh] min-h-[450px] w-full rounded-xl border border-slate-200"
        />
      </section>
    </div>
  );
}