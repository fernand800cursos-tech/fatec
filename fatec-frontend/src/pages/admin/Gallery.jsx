import { useEffect, useRef, useState } from "react";
import { solicitar } from "../../services/api";

const INICIAL = {
  title: "",
  description: "",
  is_published: false,
};

const INPUT =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-fatec-azul outline-none focus:ring-2 focus:ring-fatec-azul/20";

const BOTON =
  "rounded-xl border border-slate-300 px-4 py-2 font-semibold text-fatec-azul disabled:cursor-not-allowed disabled:opacity-50";

export default function Gallery() {
  const [albumes, setAlbumes] = useState([]);
  const [pagina, setPagina] = useState(1);
  const [meta, setMeta] = useState({
    total: 0,
    last_page: 1,
  });

  const [recarga, setRecarga] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");

  const [albumId, setAlbumId] = useState(null);
  const [detalle, setDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [errorDetalle, setErrorDetalle] = useState("");

  const [datos, setDatos] = useState({ ...INICIAL });
  const [archivos, setArchivos] = useState([]);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");

  const bloqueo = useRef(false);
  const formularioRef = useRef(null);
  const fotosRef = useRef(null);
  const inputFotos = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setErrorCarga("");

      try {
        const respuesta = await solicitar(
          `/admin/galeria/albumes?page=${pagina}`,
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
          setErrorCarga(
            err.message || "No se pudieron cargar los álbumes."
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
      setDetalle(null);
      setErrorDetalle("");
      setCargandoDetalle(false);
      return;
    }

    const controller = new AbortController();

    async function cargar() {
      setCargandoDetalle(true);
      setErrorDetalle("");

      try {
        const respuesta = await solicitar(
          `/admin/galeria/albumes/${albumId}`,
          { signal: controller.signal }
        );

        if (!controller.signal.aborted) {
          setDetalle(respuesta.data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setErrorDetalle(
            err.message || "No se pudieron cargar las fotografías."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargandoDetalle(false);
        }
      }
    }

    cargar();

    return () => controller.abort();
  }, [albumId, recarga]);

  function actualizar(event) {
    const { name, type, checked, value } = event.target;

    setDatos((actual) => ({
      ...actual,
      [name]: type === "checkbox" ? checked : value,
    }));

    setErrores((actual) => ({
      ...actual,
      [name]: undefined,
    }));
  }

  function limpiar() {
    setAlbumId(null);
    setDetalle(null);
    setDatos({ ...INICIAL });
    setArchivos([]);
    setErrores({});
    setError("");

    if (inputFotos.current) {
      inputFotos.current.value = "";
    }
  }

  function editar(album) {
    if (bloqueo.current) return;

    setAlbumId(album.id);
    setDetalle(null);
    setDatos({
      title: album.title,
      description: album.description ?? "",
      is_published: Boolean(album.is_published),
    });

    setArchivos([]);
    setError("");
    setErrores({});
    setMensaje("");

    if (inputFotos.current) {
      inputFotos.current.value = "";
    }

    formularioRef.current?.focus({ preventScroll: true });

    formularioRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  async function guardar(event) {
    event.preventDefault();

    if (bloqueo.current) return;

    bloqueo.current = true;
    setOcupado(true);
    setError("");
    setErrores({});
    setMensaje("");

    try {
      const respuesta = await solicitar(
        albumId === null
          ? "/admin/galeria/albumes"
          : `/admin/galeria/albumes/${albumId}`,
        {
          method: albumId === null ? "POST" : "PUT",
          datos: {
            title: datos.title.trim(),
            description: datos.description.trim() || null,
            is_published: datos.is_published,
          },
        }
      );

      setAlbumId(respuesta.data.id);

      setDatos({
        title: respuesta.data.title,
        description: respuesta.data.description ?? "",
        is_published: Boolean(respuesta.data.is_published),
      });

      setMensaje(
        `${respuesta.message} Puedes administrar sus fotografías debajo.`
      );

      setRecarga((valor) => valor + 1);
    } catch (err) {
      setError(err.message || "No se pudo guardar el álbum.");
      setErrores(err.errors ?? {});
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  function seleccionarFotos(event) {
    const seleccion = Array.from(event.target.files ?? []);

    setArchivos([]);
    setError("");

    if (seleccion.length === 0) return;

    if (seleccion.length > 10) {
      setError("Selecciona hasta 10 fotografías por carga.");
      event.target.value = "";
      return;
    }

    const tipos = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    const invalida = seleccion.find(
      (archivo) =>
        !tipos.includes(archivo.type) ||
        archivo.size === 0 ||
        archivo.size > 2 * 1024 * 1024
    );

    if (invalida) {
      setError(
        `"${invalida.name}" no es válida. Usa JPG, PNG o WebP de hasta 2 MB por fotografía.`
      );

      event.target.value = "";
      return;
    }

    if ((detalle?.photos?.length ?? 0) + seleccion.length > 100) {
      setError("El álbum puede contener hasta 100 fotografías.");
      event.target.value = "";
      return;
    }

    setArchivos(seleccion);
  }

  async function subirFotos(event) {
    event.preventDefault();

    if (
      bloqueo.current ||
      albumId === null ||
      archivos.length === 0
    ) {
      return;
    }

    bloqueo.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      const formulario = new FormData();

      archivos.forEach((archivo) => {
        formulario.append("photos[]", archivo);
      });

      const respuesta = await solicitar(
        `/admin/galeria/albumes/${albumId}/fotos`,
        {
          method: "POST",
          datos: formulario,
        }
      );

      setArchivos([]);

      if (inputFotos.current) {
        inputFotos.current.value = "";
      }

      setMensaje(respuesta.message);
      setRecarga((valor) => valor + 1);
    } catch (err) {
      const primerError = Object.values(
        err.errors ?? {}
      ).flat()[0];

      setError(
        primerError ||
          err.message ||
          "No se pudieron subir las fotografías."
      );
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  async function guardarDescripcion(event, foto) {
    event.preventDefault();

    if (bloqueo.current || albumId === null) return;

    const caption = event.currentTarget.elements.caption.value;

    bloqueo.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      const respuesta = await solicitar(
        `/admin/galeria/albumes/${albumId}/fotos/${foto.id}`,
        {
          method: "PUT",
          datos: { caption: caption.trim() || null },
        }
      );

      setMensaje(respuesta.message);
      setRecarga((valor) => valor + 1);
    } catch (err) {
      setError(
        err.errors?.caption?.[0] ||
          err.message ||
          "No se pudo guardar la descripción."
      );
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  async function eliminarFoto(foto) {
    if (bloqueo.current || albumId === null) return;

    if (!window.confirm("¿Eliminar esta fotografía del álbum?")) {
      return;
    }

    bloqueo.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      const respuesta = await solicitar(
        `/admin/galeria/albumes/${albumId}/fotos/${foto.id}`,
        { method: "DELETE" }
      );

      setMensaje(respuesta.message);
      setRecarga((valor) => valor + 1);
    } catch (err) {
      setError(err.message || "No se pudo eliminar la fotografía.");
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  async function eliminarAlbum(album) {
    if (bloqueo.current) return;

    const confirmado = window.confirm(
      `¿Eliminar el álbum "${album.title}"?\n\n` +
        "También se eliminarán todas sus fotografías. " +
        "Esta acción no se puede deshacer."
    );

    if (!confirmado) return;

    bloqueo.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      const respuesta = await solicitar(
        `/admin/galeria/albumes/${album.id}`,
        {
          method: "DELETE",
          datos: { confirm_delete: true },
        }
      );

      if (albumId === album.id) {
        limpiar();
      }

      setMensaje(respuesta.message);
      setRecarga((valor) => valor + 1);
    } catch (err) {
      setError(err.message || "No se pudo eliminar el álbum.");
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-fatec-azul">
          Galería
        </h1>

        <p className="mt-2 text-fatec-gris">
          Organiza las fotografías de FATEC en álbumes.
        </p>
      </header>

      {mensaje && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-4 text-emerald-800"
        >
          {mensaje}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-red-700"
        >
          {error}
        </p>
      )}

      <section className="rounded-2xl border bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            ref={formularioRef}
            tabIndex={-1}
            className="scroll-mt-6 text-xl font-bold text-fatec-azul focus:outline-none"
          >
            {albumId === null ? "Crear álbum" : "Editar álbum"}
          </h2>

          {albumId !== null && (
            <button
              type="button"
              disabled={ocupado}
              className={BOTON}
              onClick={() => {
                limpiar();
                setMensaje("");
              }}
            >
              Crear otro álbum
            </button>
          )}
        </div>

        <form onSubmit={guardar} className="mt-5">
          <fieldset disabled={ocupado} className="space-y-5">
            <div>
              <label
                htmlFor="album-title"
                className="mb-2 block font-semibold text-fatec-azul"
              >
                Título del álbum
              </label>

              <input
                id="album-title"
                name="title"
                value={datos.title}
                onChange={actualizar}
                maxLength={180}
                required
                className={INPUT}
              />

              {errores.title && (
                <p className="mt-1 text-sm text-red-700">
                  {errores.title[0]}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="album-description"
                className="mb-2 block font-semibold text-fatec-azul"
              >
                Descripción — opcional
              </label>

              <textarea
                id="album-description"
                name="description"
                value={datos.description}
                onChange={actualizar}
                rows={4}
                maxLength={3000}
                className={INPUT}
              />

              {errores.description && (
                <p className="mt-1 text-sm text-red-700">
                  {errores.description[0]}
                </p>
              )}
            </div>

            <label className="flex items-center gap-3 rounded-xl bg-fatec-suave p-4 text-fatec-azul">
              <input
                type="checkbox"
                name="is_published"
                checked={datos.is_published}
                onChange={actualizar}
                className="h-5 w-5"
              />
              Publicar álbum
            </label>

            {errores.is_published && (
              <p className="text-sm text-red-700">
                {errores.is_published[0]}
              </p>
            )}

            <p className="text-sm text-fatec-gris">
              El álbum aparecerá en la galería pública cuando esté
              publicado y tenga al menos una fotografía.
            </p>

            <button
              type="submit"
              className="rounded-xl bg-fatec-azul px-5 py-3 font-semibold text-white disabled:opacity-50"
            >
              {ocupado
                ? "Procesando…"
                : albumId === null
                  ? "Crear álbum"
                  : "Guardar cambios"}
            </button>
          </fieldset>
        </form>
      </section>

      {albumId !== null && (
        <section
          ref={fotosRef}
          className="space-y-5 rounded-2xl border bg-white p-6"
        >
          <h2 className="text-xl font-bold text-fatec-azul">
            Fotografías del álbum
          </h2>

          {cargandoDetalle ? (
            <p role="status">Cargando fotografías…</p>
          ) : errorDetalle ? (
            <div>
              <p role="alert" className="text-red-700">
                {errorDetalle}
              </p>

              <button
                type="button"
                disabled={ocupado}
                onClick={() => setRecarga((valor) => valor + 1)}
                className={`${BOTON} mt-3`}
              >
                Reintentar
              </button>
            </div>
          ) : detalle ? (
            <>
              <p className="text-sm text-fatec-gris">
                {detalle.photos.length} de 100 fotografías.
                Puedes cargar hasta 10 a la vez.
              </p>

              <form onSubmit={subirFotos}>
                <fieldset disabled={ocupado} className="space-y-4">
                  <label
                    htmlFor="gallery-files"
                    className="block font-semibold text-fatec-azul"
                  >
                    Seleccionar fotografías
                  </label>

                  <input
                    ref={inputFotos}
                    id="gallery-files"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={seleccionarFotos}
                    className={INPUT}
                  />

                  <p className="text-sm text-fatec-gris">
                    JPG, PNG o WebP. Máximo 2 MB por fotografía.
                  </p>

                  {archivos.length > 0 && (
                    <ul className="space-y-1 text-sm text-fatec-gris">
                      {archivos.map((archivo, indice) => (
                        <li key={`${archivo.name}-${indice}`}>
                          {archivo.name}
                        </li>
                      ))}
                    </ul>
                  )}

                  <button
                    type="submit"
                    disabled={archivos.length === 0 || ocupado}
                    className="rounded-xl bg-fatec-azul px-5 py-3 font-semibold text-white disabled:opacity-50"
                  >
                    {ocupado ? "Procesando…" : "Subir fotografías"}
                  </button>
                </fieldset>
              </form>

              {detalle.photos.length === 0 && (
                <p className="rounded-xl bg-fatec-suave p-5 text-fatec-gris">
                  Este álbum todavía no tiene fotografías.
                </p>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                {detalle.photos.map((foto) => (
                  <article
                    key={foto.id}
                    className="overflow-hidden rounded-xl border"
                  >
                    <img
                      src={foto.image_url}
                      alt={foto.caption || "Fotografía del álbum"}
                      loading="lazy"
                      className="h-56 w-full bg-fatec-suave object-contain"
                    />

                    <div className="space-y-3 p-4">
                      <form
                        onSubmit={(event) =>
                          guardarDescripcion(event, foto)
                        }
                        className="space-y-3"
                      >
                        <label
                          htmlFor={`caption-${foto.id}`}
                          className="block text-sm font-semibold text-fatec-azul"
                        >
                          Descripción de la fotografía
                        </label>

                        <input
                          id={`caption-${foto.id}`}
                          name="caption"
                          defaultValue={foto.caption ?? ""}
                          maxLength={255}
                          disabled={ocupado}
                          className={INPUT}
                        />

                        <button
                          type="submit"
                          disabled={ocupado}
                          className={BOTON}
                        >
                          Guardar descripción
                        </button>
                      </form>

                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => eliminarFoto(foto)}
                        className={`${BOTON} text-red-700`}
                      >
                        Eliminar fotografía
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          ) : null}
        </section>
      )}

      <section className="space-y-5">
        <h2 className="text-xl font-bold text-fatec-azul">
          Álbumes registrados ({meta.total})
        </h2>

        {cargando ? (
          <p role="status">Cargando álbumes…</p>
        ) : errorCarga ? (
          <div className="rounded-xl bg-red-50 p-4">
            <p role="alert" className="text-red-700">
              {errorCarga}
            </p>

            <button
              type="button"
              onClick={() => setRecarga((valor) => valor + 1)}
              className={`${BOTON} mt-3`}
            >
              Reintentar
            </button>
          </div>
        ) : (
          <>
            {albumes.length === 0 && (
              <p className="rounded-xl bg-white p-6 text-fatec-gris">
                Todavía no hay álbumes registrados.
              </p>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              {albumes.map((album) => (
                <article
                  key={album.id}
                  className="space-y-4 rounded-2xl border bg-white p-5"
                >
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                      album.is_published
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {album.is_published
                      ? "Publicado"
                      : "Sin publicar"}
                  </span>

                  <h3 className="break-words text-xl font-bold text-fatec-azul">
                    {album.title}
                  </h3>

                  <p className="line-clamp-3 break-words text-fatec-gris">
                    {album.description}
                  </p>

                  <p className="text-sm text-fatec-gris">
                    {album.photos_count} fotografías
                  </p>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => editar(album)}
                      className={BOTON}
                    >
                      Editar / Fotografías
                    </button>

                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => eliminarAlbum(album)}
                      className={`${BOTON} text-red-700`}
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {meta.last_page > 1 && (
              <nav
                aria-label="Paginación de álbumes"
                className="flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  disabled={pagina <= 1 || ocupado}
                  onClick={() => setPagina((valor) => valor - 1)}
                  className={BOTON}
                >
                  Anterior
                </button>

                <span>
                  {pagina} / {meta.last_page}
                </span>

                <button
                  type="button"
                  disabled={pagina >= meta.last_page || ocupado}
                  onClick={() => setPagina((valor) => valor + 1)}
                  className={BOTON}
                >
                  Siguiente
                </button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}