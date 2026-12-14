import { useEffect, useRef, useState } from "react";
import { solicitar } from "../../services/api";

const ESTADOS = {
  borrador: {
    nombre: "Borrador",
    estilo: "bg-slate-100 text-slate-700",
  },
  pendiente: {
    nombre: "Pendiente de revisión",
    estilo: "bg-amber-100 text-amber-800",
  },
  publicado: {
    nombre: "Publicado",
    estilo: "bg-emerald-100 text-emerald-800",
  },
  archivado: {
    nombre: "Archivado",
    estilo: "bg-gray-100 text-gray-600",
  },
};

export default function Articles() {
  const [articulos, setArticulos] = useState([]);
  const [filtro, setFiltro] = useState("pendiente");
  const [pagina, setPagina] = useState(1);
  const [meta, setMeta] = useState({
    total: 0,
    last_page: 1,
  });

  const [intento, setIntento] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [accion, setAccion] = useState(null);

  const [errorCarga, setErrorCarga] = useState("");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [advertencia, setAdvertencia] = useState(false);

  const [devolviendoId, setDevolviendoId] = useState(null);
  const [observacion, setObservacion] = useState("");
  const [errorObservacion, setErrorObservacion] = useState("");

  const [visor, setVisor] = useState(null);

  const tituloLector = useRef(null);
  const botonLectura = useRef(null);
  const campoObservacion = useRef(null);
  const accionEnCurso = useRef(false);

  const ocupado = accion !== null;

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setErrorCarga("");

      try {
        const respuesta = await solicitar(
          `/admin/articulos?status=${filtro}&page=${pagina}`,
          {
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        setArticulos(respuesta.data ?? []);
        setMeta(
          respuesta.meta ?? {
            total: 0,
            last_page: 1,
          },
        );
      } catch (err) {
        if (!controller.signal.aborted) {
          setErrorCarga(
            err.message || "No se pudieron cargar los artículos.",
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
  }, [filtro, pagina, intento]);

  useEffect(() => {
    const url = visor?.url;

    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [visor]);

  useEffect(() => {
    if (!visor || cargando || errorCarga) return;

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
  }, [visor, cargando, errorCarga]);

  useEffect(() => {
    if (devolviendoId !== null) {
      campoObservacion.current?.focus();
    }
  }, [devolviendoId]);

  function cancelarDevolucion() {
    setDevolviendoId(null);
    setObservacion("");
    setErrorObservacion("");
  }

  function limpiarMensajes() {
    setError("");
    setMensaje("");
    setAdvertencia(false);
  }

  function cambiarFiltro(event) {
    if (ocupado) return;

    setFiltro(event.target.value);
    setPagina(1);
    setVisor(null);
    cancelarDevolucion();
    limpiarMensajes();
  }

  function cambiarPagina(nuevaPagina) {
    if (ocupado) return;

    setPagina(nuevaPagina);
    setVisor(null);
    cancelarDevolucion();
    limpiarMensajes();
  }

  async function leer(articulo, boton) {
    if (accionEnCurso.current) return;

    accionEnCurso.current = true;
    botonLectura.current = boton;

    setAccion({ tipo: "leer", id: articulo.id });
    limpiarMensajes();

    try {
      const archivo = await solicitar(
        `/admin/articulos/${articulo.id}/pdf`,
        {
          respuestaArchivo: true,
        },
      );

      setVisor({
        id: articulo.id,
        titulo: articulo.title,
        url: URL.createObjectURL(archivo),
      });
    } catch (err) {
      setError(err.message || "No se pudo abrir el PDF.");
    } finally {
      accionEnCurso.current = false;
      setAccion(null);
    }
  }

  function cerrarLector() {
    setVisor(null);

    if (botonLectura.current?.isConnected) {
      botonLectura.current.focus();
    }
  }

  function iniciarDevolucion(articulo) {
    if (ocupado || devolviendoId !== null) return;

    setDevolviendoId(articulo.id);
    setObservacion("");
    setErrorObservacion("");
    limpiarMensajes();
  }

  async function decidir(articulo, tipo) {
    if (accionEnCurso.current) return;

    limpiarMensajes();
    setErrorObservacion("");

    const notas = observacion.trim();

    if (tipo === "devolver" && !notas) {
      setErrorObservacion("Escribe qué debe corregir el escritor.");
      campoObservacion.current?.focus();
      return;
    }

    const pregunta =
      tipo === "publicar"
        ? `¿Publicar el artículo "${articulo.title}"?`
        : `¿Devolver "${articulo.title}" a borrador con esta observación?`;

    if (!window.confirm(pregunta)) return;

    accionEnCurso.current = true;
    setAccion({ tipo, id: articulo.id });

    try {
      const respuesta = await solicitar(
        `/admin/articulos/${articulo.id}/${tipo}`,
        {
          method: "POST",
          ...(tipo === "devolver"
            ? { datos: { review_notes: notas } }
            : {}),
        },
      );

      setMensaje(
        respuesta.message || "La decisión se guardó correctamente.",
      );

      cancelarDevolucion();
      setVisor(null);
      setPagina(1);
      setIntento((actual) => actual + 1);
    } catch (err) {
      setError(err.message || "No se pudo guardar la decisión.");
      setErrorObservacion(err.errors?.review_notes?.[0] ?? "");

      if (err.status === 409 || err.status === 404) {
        cancelarDevolucion();
        setPagina(1);
        setIntento((actual) => actual + 1);
      }
    } finally {
      accionEnCurso.current = false;
      setAccion(null);
    }
  }

  async function eliminar(articulo) {
    if (accionEnCurso.current || devolviendoId !== null) return;

    const confirmado = window.confirm(
      `¿Eliminar el artículo "${articulo.title}"?\n\n` +
        `Autor: ${articulo.author?.name ?? "Sin información"}\n\n` +
        "Se eliminarán el artículo y su archivo PDF.\n" +
        "Si estaba publicado, dejará de aparecer en la página pública.\n" +
        "La cuenta del escritor se conservará.\n\n" +
        "Esta acción no se puede deshacer.",
    );

    if (!confirmado) return;

    accionEnCurso.current = true;
    setAccion({ tipo: "eliminar", id: articulo.id });
    limpiarMensajes();

    try {
      const respuesta = await solicitar(
        `/admin/articulos/${articulo.id}`,
        {
          method: "DELETE",
          datos: {
            confirm_delete: true,
          },
        },
      );

      setMensaje(respuesta.message);
      setAdvertencia(respuesta.pdf_deleted === false);

      setVisor(null);
      cancelarDevolucion();
      setPagina(1);
      setIntento((actual) => actual + 1);
    } catch (err) {
      setError(err.message || "No se pudo eliminar el artículo.");

      if (err.status === 404) {
        setVisor(null);
        setPagina(1);
        setIntento((actual) => actual + 1);
      }
    } finally {
      accionEnCurso.current = false;
      setAccion(null);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-fatec-azul">
          Administración de artículos
        </h1>

        <p className="mt-2 text-fatec-gris">
          Lee los trabajos, revisa los pendientes y administra
          los artículos de FATEC.
        </p>
      </header>

      {mensaje && (
        <div
          role="status"
          className={`rounded-xl border p-4 ${
            advertencia
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {mensaje}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <label
            htmlFor="filtro-articulos"
            className="mb-2 block text-sm font-semibold text-fatec-azul"
          >
            Mostrar artículos
          </label>

          <select
            id="filtro-articulos"
            value={filtro}
            onChange={cambiarFiltro}
            disabled={ocupado || cargando || devolviendoId !== null}
            className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-fatec-azul disabled:opacity-50"
          >
            <option value="pendiente">Pendientes de revisión</option>
            <option value="publicado">Publicados</option>
            <option value="borrador">Borradores</option>
            <option value="archivado">Archivados</option>
            <option value="todos">Todos</option>
          </select>
        </div>

        {!cargando && !errorCarga && (
          <p className="text-sm text-fatec-gris">
            {meta.total} {meta.total === 1 ? "artículo" : "artículos"}
          </p>
        )}
      </div>

      {cargando ? (
        <p role="status" className="rounded-2xl bg-white p-6 text-fatec-gris">
          Cargando artículos…
        </p>
      ) : errorCarga ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p role="alert" className="text-red-700">{errorCarga}</p>

          <button
            type="button"
            onClick={() => setIntento((actual) => actual + 1)}
            className="mt-4 rounded-lg bg-fatec-azul px-4 py-2 font-semibold text-white"
          >
            Reintentar
          </button>
        </div>
      ) : (
        <>
          {articulos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-fatec-gris">
              No hay artículos en este estado.
            </div>
          ) : (
            <div className="grid items-start gap-5 lg:grid-cols-2">
              {articulos.map((articulo) => {
                const estado = ESTADOS[articulo.status] ?? {
                  nombre: articulo.status,
                  estilo: "bg-slate-100 text-slate-700",
                };

                const leyendo =
                  accion?.tipo === "leer" && accion.id === articulo.id;

                const publicando =
                  accion?.tipo === "publicar" && accion.id === articulo.id;

                const devolviendo =
                  accion?.tipo === "devolver" && accion.id === articulo.id;

                const eliminando =
                  accion?.tipo === "eliminar" && accion.id === articulo.id;

                const bloqueado = ocupado || devolviendoId !== null;

                return (
                  <article
                    key={articulo.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${estado.estilo}`}
                    >
                      {estado.nombre}
                    </span>

                    <h2 className="mt-3 break-words text-xl font-bold text-fatec-azul">
                      {articulo.title}
                    </h2>

                    <p className="mt-2 text-sm text-fatec-gris">
                      <span className="font-semibold">Autor:</span>{" "}
                      {articulo.author?.name ?? "Sin información"}
                    </p>

                    <p className="mt-1 text-sm font-medium text-fatec-cobre">
                      {articulo.category?.name ?? "Sin categoría"}
                    </p>

                    <p className="mt-4 whitespace-pre-line break-words text-sm leading-relaxed text-fatec-gris">
                      {articulo.summary}
                    </p>

                    {articulo.review_notes && (
                      <div className="mt-4 rounded-xl bg-amber-50 p-4">
                        <p className="text-sm font-semibold text-amber-900">
                          Última observación
                        </p>
                        <p className="mt-1 whitespace-pre-line break-words text-sm text-amber-800">
                          {articulo.review_notes}
                        </p>
                      </div>
                    )}

                    <div className="mt-5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={(event) => leer(articulo, event.currentTarget)}
                        disabled={ocupado}
                        className="rounded-lg border border-fatec-azul px-4 py-2 text-sm font-semibold text-fatec-azul disabled:opacity-50"
                      >
                        {leyendo ? "Abriendo…" : "Leer artículo"}
                      </button>

                      {articulo.status === "pendiente" && (
                        <>
                          <button
                            type="button"
                            onClick={() => decidir(articulo, "publicar")}
                            disabled={bloqueado}
                            className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                          >
                            {publicando ? "Publicando…" : "Publicar"}
                          </button>

                          <button
                            type="button"
                            onClick={() => iniciarDevolucion(articulo)}
                            disabled={bloqueado}
                            className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900 disabled:opacity-50"
                          >
                            Solicitar correcciones
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => eliminar(articulo)}
                        disabled={bloqueado}
                        className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"
                      >
                        {eliminando ? "Eliminando…" : "Eliminar"}
                      </button>
                    </div>

                    {devolviendoId === articulo.id && (
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          decidir(articulo, "devolver");
                        }}
                        className="mt-5 space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4"
                      >
                        <label
                          htmlFor={`observacion-${articulo.id}`}
                          className="block text-sm font-semibold text-amber-900"
                        >
                          ¿Qué debe corregir el escritor?
                        </label>

                        <textarea
                          ref={campoObservacion}
                          id={`observacion-${articulo.id}`}
                          value={observacion}
                          onChange={(event) => {
                            setObservacion(event.target.value);
                            setErrorObservacion("");
                          }}
                          rows={4}
                          maxLength={1500}
                          required
                          disabled={ocupado}
                          aria-invalid={Boolean(errorObservacion)}
                          aria-describedby={
                            errorObservacion
                              ? `observacion-error-${articulo.id}`
                              : undefined
                          }
                          className="w-full rounded-lg border border-amber-300 bg-white p-3 text-sm text-fatec-azul"
                        />

                        <p className="text-right text-xs text-amber-800">
                          {observacion.length}/1500
                        </p>

                        {errorObservacion && (
                          <p
                            id={`observacion-error-${articulo.id}`}
                            role="alert"
                            className="text-sm text-red-700"
                          >
                            {errorObservacion}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            disabled={ocupado}
                            className="rounded-lg bg-fatec-cobre px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                          >
                            {devolviendo ? "Guardando…" : "Devolver a borrador"}
                          </button>

                          <button
                            type="button"
                            onClick={cancelarDevolucion}
                            disabled={ocupado}
                            className="rounded-lg border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-900 disabled:opacity-50"
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {meta.last_page > 1 && (
            <nav
              aria-label="Paginación de artículos"
              className="flex items-center justify-between gap-3"
            >
              <button
                type="button"
                disabled={pagina <= 1 || ocupado || devolviendoId !== null}
                onClick={() => cambiarPagina(pagina - 1)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-fatec-azul disabled:opacity-40"
              >
                Anterior
              </button>

              <span className="text-sm text-fatec-gris">
                Página {pagina} de {meta.last_page}
              </span>

              <button
                type="button"
                disabled={
                  pagina >= meta.last_page || ocupado || devolviendoId !== null
                }
                onClick={() => cambiarPagina(pagina + 1)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-fatec-azul disabled:opacity-40"
              >
                Siguiente
              </button>
            </nav>
          )}
        </>
      )}

      {visor && (
        <section
          aria-labelledby="titulo-lector-admin"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-fatec-cobre">
                Lectura del artículo
              </p>

              <h2
                ref={tituloLector}
                id="titulo-lector-admin"
                tabIndex={-1}
                className="mt-1 scroll-mt-6 break-words text-xl font-bold text-fatec-azul focus:outline-none"
              >
                {visor.titulo}
              </h2>
            </div>

            <button
              type="button"
              onClick={cerrarLector}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-fatec-azul"
            >
              Volver al listado
            </button>
          </div>

          <p className="mb-4 text-sm text-fatec-gris">
            Si el documento no se muestra, puedes{" "}
            <a
              href={visor.url}
              download={`articulo-${visor.id}.pdf`}
              className="font-semibold text-fatec-azul underline"
            >
              descargar el PDF
            </a>
            .
          </p>

          <iframe
            src={visor.url}
            title={`PDF: ${visor.titulo}`}
            className="h-[75vh] min-h-[450px] w-full rounded-xl border border-slate-200"
          />
        </section>
      )}
    </div>
  );
}