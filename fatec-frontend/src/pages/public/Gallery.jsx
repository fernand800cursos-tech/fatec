import { useEffect, useRef, useState } from "react";
import { solicitar } from "../../services/api";

export default function Gallery() {
  const [albumes, setAlbumes] = useState([]);
  const [pagina, setPagina] = useState(1);
  const [meta, setMeta] = useState({
    total: 0,
    last_page: 1,
  });

  const [recarga, setRecarga] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [albumId, setAlbumId] = useState(null);
  const [album, setAlbum] = useState(null);
  const [cargandoAlbum, setCargandoAlbum] = useState(false);
  const [errorAlbum, setErrorAlbum] = useState("");

  const [fotoAmpliada, setFotoAmpliada] = useState(null);

  const tituloAlbum = useRef(null);
  const listadoRef = useRef(null);
  const dialogoRef = useRef(null);
  const botonOrigen = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setError("");

      try {
        const respuesta = await solicitar(
          `/galeria/albumes?page=${pagina}`,
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        if (pagina > respuesta.meta.last_page && pagina > 1) {
          setPagina(respuesta.meta.last_page);
          return;
        }

        setAlbumes(respuesta.data);
        setMeta(respuesta.meta);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err.message || "No se pudo cargar la galería."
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
    if (albumId === null) {
      setAlbum(null);
      setErrorAlbum("");
      setCargandoAlbum(false);
      return;
    }

    const controller = new AbortController();

    async function cargar() {
      setCargandoAlbum(true);
      setErrorAlbum("");

      try {
        const respuesta = await solicitar(
          `/galeria/albumes/${albumId}`,
          { signal: controller.signal }
        );

        if (!controller.signal.aborted) {
          setAlbum(respuesta.data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setErrorAlbum(
            err.message || "No se pudo abrir este álbum."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargandoAlbum(false);
        }
      }
    }

    cargar();

    return () => controller.abort();
  }, [albumId, recarga]);

  useEffect(() => {
    if (!albumId) return;

    tituloAlbum.current?.focus({ preventScroll: true });

    tituloAlbum.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [albumId]);

  useEffect(() => {
    const dialogo = dialogoRef.current;

    if (fotoAmpliada && dialogo && !dialogo.open) {
      dialogo.showModal();
    }
  }, [fotoAmpliada]);

  function abrirAlbum(item) {
    setAlbum(null);
    setErrorAlbum("");
    setAlbumId(item.id);
  }

  function cerrarAlbum() {
    setAlbumId(null);
    setAlbum(null);
    setErrorAlbum("");

    listadoRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function ampliar(foto, boton) {
    botonOrigen.current = boton;
    setFotoAmpliada(foto);
  }

    function cambiarFoto(direccion) {
    const fotos = album?.photos ?? [];

    if (fotos.length < 2) return;

    setFotoAmpliada((actual) => {
      if (!actual) return actual;

      const indice = fotos.findIndex(
        (foto) => foto.id === actual.id
      );

      if (indice === -1) return actual;

      const siguienteIndice =
        (indice + direccion + fotos.length) % fotos.length;

      return fotos[siguienteIndice];
    });
  }

  function manejarTeclado(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      cambiarFoto(1);
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      cambiarFoto(-1);
    }
  }
  function cerrarFoto() {
    dialogoRef.current?.close();
  }

  function alCerrarFoto() {
    setFotoAmpliada(null);

    if (botonOrigen.current?.isConnected) {
      botonOrigen.current.focus();
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <header>
        <p className="font-semibold uppercase tracking-widest text-fatec-cobre">
          Nuestra comunidad
        </p>

        <h1 className="mt-3 text-4xl font-bold text-fatec-azul">
          Galería
        </h1>

        <p className="mt-4 max-w-2xl text-lg text-fatec-gris">
          Compartimos momentos de nuestras actividades,
          encuentros y espacios de formación.
        </p>
      </header>

      <section ref={listadoRef} className="scroll-mt-24">
        {cargando ? (
          <p role="status">Cargando álbumes…</p>
        ) : error ? (
          <div className="rounded-xl bg-red-50 p-5">
            <p role="alert" className="text-red-700">
              {error}
            </p>

            <button
              type="button"
              onClick={() => setRecarga((valor) => valor + 1)}
              className="mt-3 font-semibold text-fatec-azul underline"
            >
              Reintentar
            </button>
          </div>
        ) : (
          <>
            {albumes.length === 0 && (
              <p className="rounded-2xl border bg-white p-8 text-fatec-gris">
                Pronto compartiremos fotografías de nuestras
                actividades.
              </p>
            )}

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {albumes.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:shadow-lg motion-safe:hover:-translate-y-1"
                >
                  {item.cover_url ? (
                    <img
                      src={item.cover_url}
                      alt={`Portada de ${item.title}`}
                      loading="lazy"
                      className="h-56 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-56 items-center justify-center bg-fatec-suave font-bold text-fatec-azul">
                      FATEC
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-6">
                    <h2 className="break-words text-2xl font-bold text-fatec-azul">
                      {item.title}
                    </h2>

                    <p className="mt-3 line-clamp-3 break-words text-fatec-gris">
                      {item.description}
                    </p>

                    <p className="mt-4 text-sm text-fatec-cobre">
                      {item.photos_count} fotografías
                    </p>

                    <div className="mt-auto pt-6">
                      <button
                        type="button"
                        onClick={() => abrirAlbum(item)}
                        className="w-full rounded-xl bg-fatec-azul px-5 py-3 font-semibold text-white transition hover:bg-fatec-azul/90"
                      >
                        Ver álbum
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {meta.last_page > 1 && (
              <nav
                aria-label="Paginación de galería"
                className="mt-8 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  disabled={pagina <= 1}
                  onClick={() => setPagina((valor) => valor - 1)}
                  className="rounded-xl border bg-white px-4 py-2 font-semibold text-fatec-azul disabled:opacity-50"
                >
                  Anterior
                </button>

                <span>
                  {pagina} / {meta.last_page}
                </span>

                <button
                  type="button"
                  disabled={pagina >= meta.last_page}
                  onClick={() => setPagina((valor) => valor + 1)}
                  className="rounded-xl border bg-white px-4 py-2 font-semibold text-fatec-azul disabled:opacity-50"
                >
                  Siguiente
                </button>
              </nav>
            )}
          </>
        )}
      </section>

      {albumId !== null && (
        <section className="rounded-2xl border bg-white p-5 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <h2
              ref={tituloAlbum}
              tabIndex={-1}
              className="scroll-mt-24 break-words text-3xl font-bold text-fatec-azul focus:outline-none"
            >
              {album?.title || "Fotografías del álbum"}
            </h2>

            <button
              type="button"
              onClick={cerrarAlbum}
              className="rounded-xl bg-fatec-suave px-4 py-2 font-semibold text-fatec-azul"
            >
              Volver a los álbumes
            </button>
          </div>

          {cargandoAlbum ? (
            <p role="status" className="mt-6">
              Cargando fotografías…
            </p>
          ) : errorAlbum ? (
            <div className="mt-6">
              <p role="alert" className="text-red-700">
                {errorAlbum}
              </p>

              <button
                type="button"
                onClick={() => setRecarga((valor) => valor + 1)}
                className="mt-3 font-semibold text-fatec-azul underline"
              >
                Reintentar
              </button>
            </div>
          ) : album ? (
            <>
              {album.description && (
                <p className="mt-4 whitespace-pre-wrap break-words text-fatec-gris">
                  {album.description}
                </p>
              )}

              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {album.photos.map((foto, indice) => (
                  <figure
                    key={foto.id}
                    className="overflow-hidden rounded-xl border"
                  >
                    <button
                      type="button"
                      onClick={(event) =>
                        ampliar(foto, event.currentTarget)
                      }
                      aria-label={`Ampliar ${
                        foto.caption || `fotografía ${indice + 1}`
                      }`}
                      className="block w-full bg-fatec-suave focus:outline-none focus-visible:ring-4 focus-visible:ring-fatec-cobre"
                    >
                      <img
                        src={foto.image_url}
                        alt={
                          foto.caption ||
                          `Fotografía ${indice + 1} de ${album.title}`
                        }
                        loading="lazy"
                        className="h-64 w-full object-cover transition duration-300 motion-safe:hover:scale-105"
                      />
                    </button>

                    {foto.caption && (
                      <figcaption className="break-words p-4 text-sm text-fatec-gris">
                        {foto.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>

              {album.photos.length === 0 && (
                <p className="mt-6 text-fatec-gris">
                  Este álbum todavía no tiene fotografías.
                </p>
              )}
            </>
          ) : null}
        </section>
      )}

            <dialog
        ref={dialogoRef}
        onClose={alCerrarFoto}
        onKeyDown={manejarTeclado}
        aria-label="Fotografía ampliada"
        className="m-auto max-h-[95vh] w-[95vw] max-w-5xl overflow-auto rounded-2xl bg-white p-4 shadow-xl backdrop:bg-black/80"
      >
        {fotoAmpliada && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <p
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className="font-semibold text-fatec-azul"
              >
                Fotografía{" "}
                {(album?.photos ?? []).findIndex(
                  (foto) => foto.id === fotoAmpliada.id
                ) + 1}{" "}
                de {album?.photos?.length ?? 0}
              </p>

              <button
                type="button"
                autoFocus
                onClick={cerrarFoto}
                className="rounded-xl bg-fatec-azul px-4 py-2 font-semibold text-white"
              >
                Cerrar
              </button>
            </div>

            <img
              src={fotoAmpliada.image_url}
              alt={
                fotoAmpliada.caption ||
                "Fotografía del álbum"
              }
              className="max-h-[65vh] w-full rounded-xl bg-slate-100 object-contain"
            />

            {fotoAmpliada.caption && (
              <p className="break-words text-center text-fatec-gris">
                {fotoAmpliada.caption}
              </p>
            )}

            {(album?.photos?.length ?? 0) > 1 && (
              <>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => cambiarFoto(-1)}
                    aria-label="Ver fotografía anterior"
                    className="rounded-xl bg-fatec-suave px-4 py-3 font-semibold text-fatec-azul transition hover:bg-slate-200"
                  >
                    ← Anterior
                  </button>

                  <button
                    type="button"
                    onClick={() => cambiarFoto(1)}
                    aria-label="Ver fotografía siguiente"
                    className="rounded-xl bg-fatec-suave px-4 py-3 font-semibold text-fatec-azul transition hover:bg-slate-200"
                  >
                    Siguiente →
                  </button>
                </div>

                <p className="text-center text-sm text-fatec-gris">
                  También puedes usar las flechas ← y → del
                  teclado. Presiona Esc para cerrar.
                </p>
              </>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}