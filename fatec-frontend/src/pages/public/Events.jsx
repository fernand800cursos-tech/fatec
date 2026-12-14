import { useEffect, useRef, useState } from "react";
import { solicitar } from "../../services/api";

function fecha(valor) {
  if (!valor) return "";

  return new Intl.DateTimeFormat("es-EC", {
    dateStyle: "long",
  }).format(new Date(`${valor.slice(0, 10)}T12:00:00`));
}

function estadoEvento(evento) {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guayaquil",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const obtener = (tipo) =>
    partes.find((parte) => parte.type === tipo)?.value;

  const hoy =
    `${obtener("year")}-${obtener("month")}-${obtener("day")}`;

  const fechaEvento = evento.start_date?.slice(0, 10);

  if (!fechaEvento) return "Evento";

  if (hoy < fechaEvento) return "Próximo evento";
  if (hoy > fechaEvento) return "Evento pasado";

  return "Hoy";
}

function videoPermitido(direccion) {
  if (!direccion) return null;

  try {
    const url = new URL(direccion);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      (url.port && url.port !== "443")
    ) {
      return null;
    }

    if (
      url.hostname === "www.youtube.com" &&
      /^\/embed\/[A-Za-z0-9_-]{11}$/.test(url.pathname)
    ) {
      return { url: url.href, plataforma: "YouTube" };
    }

    if (
      url.hostname === "player.vimeo.com" &&
      /^\/video\/[0-9]+$/.test(url.pathname)
    ) {
      return { url: url.href, plataforma: "Vimeo" };
    }

    if (
      url.hostname === "www.tiktok.com" &&
      /^\/player\/v1\/[0-9]+$/.test(url.pathname)
    ) {
      return { url: url.href, plataforma: "TikTok" };
    }
  } catch {
    return null;
  }

  return null;
}

function enlaceOriginalPermitido(direccion) {
  if (!direccion) return null;

  try {
    const url = new URL(direccion);

    const hosts = [
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "youtu.be",
      "www.youtu.be",
      "vimeo.com",
      "www.vimeo.com",
      "tiktok.com",
      "www.tiktok.com",
    ];

    if (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      (!url.port || url.port === "443") &&
      hosts.includes(url.hostname)
    ) {
      return url.href;
    }
  } catch {
    return null;
  }

  return null;
}

export default function Events() {
  const [eventos, setEventos] = useState([]);
  const [pagina, setPagina] = useState(1);

  const [meta, setMeta] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
  });

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [recarga, setRecarga] = useState(0);
  const [seleccionado, setSeleccionado] = useState(null);

  const detalleRef = useRef(null);
  const tituloDetalleRef = useRef(null);
  const listadoRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setError("");

      try {
        const respuesta = await solicitar(
          `/eventos?page=${pagina}`,
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        if (pagina > respuesta.meta.last_page && pagina > 1) {
          setPagina(respuesta.meta.last_page);
          return;
        }

        setEventos(respuesta.data);
        setMeta(respuesta.meta);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(
            err.message || "No se pudieron cargar los eventos."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargar();

    return () => controller.abort();
  }, [pagina, recarga]);

  useEffect(() => {
    if (!seleccionado) return;

    detalleRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });

    tituloDetalleRef.current?.focus({ preventScroll: true });
  }, [seleccionado]);

  function cambiarPagina(nuevaPagina) {
    setSeleccionado(null);
    setPagina(nuevaPagina);

    listadoRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function cerrarDetalle() {
    setSeleccionado(null);

    listadoRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  const video = videoPermitido(
    seleccionado?.video_embed_url
  );

  const enlaceOriginal = enlaceOriginalPermitido(
    seleccionado?.video_url
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="mb-10">
        <p className="font-semibold uppercase tracking-widest text-fatec-cobre">
          Encuentros y actividades
        </p>

        <h1 className="mt-3 text-4xl font-bold text-fatec-azul">
          Eventos de FATEC
        </h1>

        <p className="mt-4 max-w-2xl text-lg text-fatec-gris">
          Conoce nuestros espacios de formación, reflexión y
          encuentro.
        </p>
      </header>

      <section ref={listadoRef} className="scroll-mt-24">
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-6"
          >
            <p className="text-red-800">{error}</p>

            <button
              type="button"
              onClick={() => setRecarga((valor) => valor + 1)}
              className="mt-4 font-semibold text-fatec-azul underline"
            >
              Intentar nuevamente
            </button>
          </div>
        )}

        {cargando ? (
          <p role="status" className="text-fatec-gris">
            Cargando eventos...
          </p>
        ) : !error && eventos.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-fatec-gris">
            Pronto publicaremos nuestros próximos eventos.
          </div>
        ) : !error ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {eventos.map((evento) => (
              <article
                key={evento.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg motion-reduce:transform-none motion-reduce:transition-none"
              >
                {evento.image_url ? (
                  <img
                    src={evento.image_url}
                    alt={evento.title}
                    loading="lazy"
                    className="h-60 w-full bg-fatec-suave object-contain"
                  />
                ) : (
                  <div className="flex h-60 items-center justify-center bg-fatec-suave">
                    <span className="text-2xl font-bold text-fatec-azul">
                      FATEC · Eventos
                    </span>
                  </div>
                )}

                <div className="flex flex-1 flex-col p-6">
                  <span className="self-start rounded-full bg-fatec-suave px-3 py-1 text-xs font-semibold text-fatec-azul">
                    {estadoEvento(evento)}
                  </span>

                  <h2 className="mt-4 break-words text-2xl font-bold text-fatec-azul">
                    {evento.title}
                  </h2>

                  <p className="mt-3 line-clamp-3 break-words text-fatec-gris">
                    {evento.description}
                  </p>

                  <div className="mt-5 space-y-2 text-sm text-fatec-gris">
                    <p>
                      <strong>Fecha:</strong>{" "}
                      {fecha(evento.start_date)}
                    </p>

                    <p>
                      <strong>Hora:</strong> {evento.schedule}
                    </p>

                    {evento.location && (
                      <p>
                        <strong>Lugar:</strong> {evento.location}
                      </p>
                    )}
                  </div>

                  <div className="mt-auto pt-6">
                    <button
                      type="button"
                      onClick={() => setSeleccionado(evento)}
                      aria-controls="detalle-evento"
                      className="w-full rounded-xl bg-fatec-azul px-5 py-3 font-semibold text-white transition hover:bg-fatec-azul/90"
                    >
                      Ver detalles
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : null}

        {!cargando && !error && meta.last_page > 1 && (
          <nav
            aria-label="Paginación de eventos"
            className="mt-10 flex flex-wrap items-center justify-center gap-4"
          >
            <button
              type="button"
              disabled={pagina <= 1}
              onClick={() => cambiarPagina(pagina - 1)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 font-semibold text-fatec-azul disabled:cursor-not-allowed disabled:opacity-50"
            >
              Anterior
            </button>

            <span className="text-sm text-fatec-gris">
              Página {meta.current_page} de {meta.last_page}
            </span>

            <button
              type="button"
              disabled={pagina >= meta.last_page}
              onClick={() => cambiarPagina(pagina + 1)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 font-semibold text-fatec-azul disabled:cursor-not-allowed disabled:opacity-50"
            >
              Siguiente
            </button>
          </nav>
        )}
      </section>

      {seleccionado && (
        <section
          ref={detalleRef}
          id="detalle-evento"
          aria-labelledby="titulo-detalle-evento"
          className="mt-12 scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <h2
              ref={tituloDetalleRef}
              id="titulo-detalle-evento"
              tabIndex={-1}
              className="break-words text-3xl font-bold text-fatec-azul outline-none"
            >
              {seleccionado.title}
            </h2>

            <button
              type="button"
              onClick={cerrarDetalle}
              className="rounded-xl bg-fatec-suave px-4 py-2 font-semibold text-fatec-azul"
            >
              Volver al listado
            </button>
          </div>

          <div className="mt-6 grid gap-8 lg:grid-cols-2">
            {seleccionado.image_url && (
              <div>
                <img
                  src={seleccionado.image_url}
                  alt={seleccionado.title}
                  className="max-h-[600px] w-full rounded-2xl bg-fatec-suave object-contain"
                />
              </div>
            )}

            <div
              className={
                seleccionado.image_url ? "" : "lg:col-span-2"
              }
            >
              <span className="inline-block rounded-full bg-fatec-suave px-3 py-1 text-sm font-semibold text-fatec-azul">
                {estadoEvento(seleccionado)}
              </span>

              <p className="mt-5 whitespace-pre-wrap break-words leading-relaxed text-fatec-gris">
                {seleccionado.description}
              </p>

              <dl className="mt-6 space-y-4 rounded-2xl bg-fatec-marfil p-5 text-fatec-gris">
                <div>
                  <dt className="font-bold text-fatec-azul">
                    Fecha del evento
                  </dt>

                  <dd>{fecha(seleccionado.start_date)}</dd>
                </div>

                <div>
                  <dt className="font-bold text-fatec-azul">
                    Hora
                  </dt>

                  <dd>{seleccionado.schedule}</dd>
                </div>

                {seleccionado.location && (
                  <div>
                    <dt className="font-bold text-fatec-azul">
                      Lugar
                    </dt>

                    <dd>{seleccionado.location}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          {video && (
            <div className="mt-10 border-t border-slate-200 pt-8">
              <h3 className="mb-5 text-xl font-bold text-fatec-azul">
                Video o publicación del evento
              </h3>

              <div
                className={
                  video.plataforma === "TikTok"
                    ? "mx-auto aspect-[9/16] w-full max-w-sm overflow-hidden rounded-2xl bg-black"
                    : "aspect-video w-full overflow-hidden rounded-2xl bg-black"
                }
              >
                <iframe
                  key={`${seleccionado.id}-${video.url}`}
                  src={video.url}
                  title={`Publicación de ${seleccionado.title}`}
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>

              <p className="mt-4 text-sm text-fatec-gris">
                Si el reproductor no está disponible, puedes
                abrir la publicación en su plataforma.
              </p>
            </div>
          )}

          {enlaceOriginal && (
            <a
              href={enlaceOriginal}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-block rounded-xl border border-fatec-cobre px-5 py-3 font-semibold text-fatec-cobre transition hover:bg-fatec-cobre hover:text-white"
            >
              Abrir publicación
              {video ? ` en ${video.plataforma}` : ""}
            </a>
          )}
        </section>
      )}
    </div>
  );
}