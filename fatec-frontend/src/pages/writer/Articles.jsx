import { useEffect, useRef, useState } from "react";
import FormField from "../../components/FormField";
import { solicitar } from "../../services/api";

const FORMULARIO_INICIAL = {
  title: "",
  summary: "",
  category_id: "",
};

const MAX_PDF_BYTES = 10 * 1024 * 1024;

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

function enfocarElemento(elemento) {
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

export default function Articles() {
  const [datos, setDatos] = useState({ ...FORMULARIO_INICIAL });
  const [pdf, setPdf] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [articulos, setArticulos] = useState([]);

  const [pagina, setPagina] = useState(1);
  const [meta, setMeta] = useState({
    total: 0,
    last_page: 1,
  });
  const [intento, setIntento] = useState(0);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [leyendoId, setLeyendoId] = useState(null);
  const [enviandoId, setEnviandoId] = useState(null);
  const [editandoId, setEditandoId] = useState(null);

  const [errorCarga, setErrorCarga] = useState("");
  const [error, setError] = useState("");
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [visor, setVisor] = useState(null);

  const inputPdf = useRef(null);
  const tituloFormulario = useRef(null);
  const tituloLector = useRef(null);
  const botonLectura = useRef(null);
  const accionEnCurso = useRef(false);

  const ocupado =
    guardando || leyendoId !== null || enviandoId !== null;

  useEffect(() => {
    const controller = new AbortController();
    let activo = true;

    async function cargar() {
      setCargando(true);
      setErrorCarga("");

      try {
        const [respuestaCategorias, respuestaArticulos] =
          await Promise.all([
            solicitar("/escritor/categorias", {
              signal: controller.signal,
            }),
            solicitar(`/escritor/articulos?page=${pagina}`, {
              signal: controller.signal,
            }),
          ]);

        if (!activo) return;

        setCategorias(respuestaCategorias.data ?? []);
        setArticulos(respuestaArticulos.data ?? []);
        setMeta(
          respuestaArticulos.meta ?? {
            total: 0,
            last_page: 1,
          },
        );
      } catch (err) {
        if (!activo || err.name === "AbortError") return;

        setErrorCarga(
          err.message || "No se pudieron cargar los artículos.",
        );
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargar();

    return () => {
      activo = false;
      controller.abort();
    };
  }, [pagina, intento]);

  useEffect(() => {
    const url = visor?.url;

    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [visor]);

  useEffect(() => {
    if (visor && !cargando && !errorCarga) {
      enfocarElemento(tituloLector.current);
    }
  }, [visor, cargando, errorCarga]);

  useEffect(() => {
    if (editandoId !== null && !cargando && !errorCarga) {
      enfocarElemento(tituloFormulario.current);
    }
  }, [editandoId, cargando, errorCarga]);

  function actualizar(event) {
    const { name, value } = event.target;

    setDatos((actuales) => ({
      ...actuales,
      [name]: value,
    }));

    setErrores((actuales) => ({
      ...actuales,
      [name]: undefined,
    }));

    setError("");
    setMensaje("");
  }

  function seleccionarPdf(event) {
    const archivo = event.target.files?.[0] ?? null;

    setPdf(null);
    setMensaje("");
    setError("");

    setErrores((actuales) => ({
      ...actuales,
      pdf: undefined,
    }));

    if (!archivo) return;

    if (!archivo.name.toLowerCase().endsWith(".pdf")) {
      setErrores((actuales) => ({
        ...actuales,
        pdf: ["Selecciona un archivo en formato PDF."],
      }));

      event.target.value = "";
      return;
    }

    if (archivo.size > MAX_PDF_BYTES) {
      setErrores((actuales) => ({
        ...actuales,
        pdf: ["El PDF no puede superar los 10 MB."],
      }));

      event.target.value = "";
      return;
    }

    setPdf(archivo);
  }

  function limpiarFormulario() {
    setDatos({ ...FORMULARIO_INICIAL });
    setPdf(null);
    setEditandoId(null);
    setErrores({});

    if (inputPdf.current) {
      inputPdf.current.value = "";
    }
  }

  function editar(articulo) {
    if (ocupado || accionEnCurso.current) return;

    setEditandoId(articulo.id);

    setDatos({
      title: articulo.title,
      summary: articulo.summary,
      category_id: String(articulo.category_id),
    });

    setPdf(null);
    setErrores({});
    setError("");
    setMensaje("");
    setVisor(null);

    if (inputPdf.current) {
      inputPdf.current.value = "";
    }
  }

  function cancelarEdicion() {
    if (ocupado || accionEnCurso.current) return;

    limpiarFormulario();
    setError("");
    setMensaje("");
  }

  async function guardar(event) {
    event.preventDefault();

    if (ocupado || accionEnCurso.current) return;

    setError("");
    setErrores({});
    setMensaje("");

    if (editandoId === null && !pdf) {
      setErrores({
        pdf: ["Selecciona un archivo PDF."],
      });
      return;
    }

    const idEnEdicion = editandoId;
    const esEdicion = idEnEdicion !== null;

    const formulario = new FormData();

    formulario.append("title", datos.title.trim());
    formulario.append("summary", datos.summary.trim());
    formulario.append("category_id", datos.category_id);

    if (pdf) {
      formulario.append("pdf", pdf);
    }

    accionEnCurso.current = true;
    setGuardando(true);

    try {
      const respuesta = await solicitar(
        esEdicion
          ? `/escritor/articulos/${idEnEdicion}`
          : "/escritor/articulos",
        {
          method: "POST",
          datos: formulario,
        },
      );

      limpiarFormulario();
      setVisor(null);

      setMensaje(
        respuesta.message ||
          (esEdicion
            ? "Los cambios se guardaron correctamente."
            : "El borrador se guardó correctamente."),
      );

      if (!esEdicion) {
        setPagina(1);
      }

      setIntento((actual) => actual + 1);
    } catch (err) {
      setError(err.message || "No se pudo guardar el artículo.");
      setErrores(err.errors ?? {});
    } finally {
      accionEnCurso.current = false;
      setGuardando(false);
    }
  }

  async function leer(articulo, boton) {
    if (ocupado || accionEnCurso.current) return;

    botonLectura.current = boton;

    accionEnCurso.current = true;
    setLeyendoId(articulo.id);
    setError("");
    setMensaje("");

    try {
      const archivo = await solicitar(
        `/escritor/articulos/${articulo.id}/pdf`,
        {
          respuestaArchivo: true,
        },
      );

      const url = URL.createObjectURL(archivo);

      setVisor({
        url,
        titulo: articulo.title,
        id: articulo.id,
      });
    } catch (err) {
      setError(err.message || "No se pudo abrir el PDF.");
    } finally {
      accionEnCurso.current = false;
      setLeyendoId(null);
    }
  }

  function cerrarLector() {
    setVisor(null);

    if (botonLectura.current?.isConnected) {
      botonLectura.current.focus();
    }
  }

  async function enviarRevision(articulo) {
    if (
      ocupado ||
      accionEnCurso.current ||
      editandoId !== null
    ) {
      return;
    }

    const confirmado = window.confirm(
      `¿Enviar "${articulo.title}" a revisión?\n\n` +
        "Después de enviarlo no podrás editarlo mientras esté pendiente.",
    );

    if (!confirmado) return;

    accionEnCurso.current = true;
    setEnviandoId(articulo.id);
    setError("");
    setErrores({});
    setMensaje("");

    try {
      const respuesta = await solicitar(
        `/escritor/articulos/${articulo.id}/enviar`,
        {
          method: "POST",
        },
      );

      setMensaje(
        respuesta.message ||
          "El artículo se envió a revisión correctamente.",
      );

      setIntento((actual) => actual + 1);
    } catch (err) {
      setError(
        err.message || "No se pudo enviar el artículo a revisión.",
      );

      if (err.status === 409) {
        setIntento((actual) => actual + 1);
      }
    } finally {
      accionEnCurso.current = false;
      setEnviandoId(null);
    }
  }

  if (cargando) {
    return (
      <div
        className="rounded-2xl border border-slate-200 bg-white p-8 text-fatec-gris"
        role="status"
      >
        Cargando tus artículos…
      </div>
    );
  }

  if (errorCarga) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <p className="text-red-700" role="alert">
          {errorCarga}
        </p>

        <button
          type="button"
          onClick={() => setIntento((actual) => actual + 1)}
          className="mt-4 rounded-xl bg-fatec-azul px-4 py-2 font-semibold text-white transition hover:opacity-90"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-fatec-azul">
          Mis artículos
        </h1>

        <p className="mt-2 text-fatec-gris">
          Prepara tus borradores y envíalos al administrador
          cuando estén listos para su revisión.
        </p>
      </header>

      {mensaje && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800"
        >
          {mensaje}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700"
        >
          {error}
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2
            ref={tituloFormulario}
            tabIndex={-1}
            className="scroll-mt-6 text-xl font-bold text-fatec-azul focus:outline-none"
          >
            {editandoId !== null
              ? "Editar borrador"
              : "Crear un artículo"}
          </h2>

          <p className="mt-2 text-sm text-fatec-gris">
            {editandoId !== null
              ? "Actualiza la información. Si no seleccionas otro PDF, conservaremos el archivo actual."
              : "El artículo se guardará como borrador. Después podrás editarlo o enviarlo a revisión."}
          </p>

          {categorias.length === 0 && (
            <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              El administrador debe crear una categoría antes
              de que puedas guardar artículos.
            </div>
          )}

          <form onSubmit={guardar} className="mt-6 space-y-5">
            <fieldset disabled={ocupado} className="space-y-5">
              <FormField
                label="Título"
                id="title"
                name="title"
                type="text"
                value={datos.title}
                onChange={actualizar}
                maxLength={180}
                required
                error={errores.title?.[0]}
              />

              <div>
                <label
                  htmlFor="summary"
                  className="mb-2 block text-sm font-semibold text-fatec-azul"
                >
                  Descripción breve
                </label>

                <textarea
                  id="summary"
                  name="summary"
                  value={datos.summary}
                  onChange={actualizar}
                  rows={5}
                  maxLength={1500}
                  required
                  aria-invalid={Boolean(errores.summary)}
                  aria-describedby={
                    errores.summary
                      ? "summary-error summary-count"
                      : "summary-count"
                  }
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-fatec-azul outline-none transition focus:border-fatec-azul focus:ring-2 focus:ring-fatec-azul/15 disabled:opacity-60"
                />

                <p
                  id="summary-count"
                  className="mt-1 text-right text-xs text-fatec-gris"
                >
                  {datos.summary.length}/1500
                </p>

                {errores.summary && (
                  <p
                    id="summary-error"
                    className="mt-1 text-sm text-red-600"
                  >
                    {errores.summary[0]}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="category_id"
                  className="mb-2 block text-sm font-semibold text-fatec-azul"
                >
                  Categoría
                </label>

                <select
                  id="category_id"
                  name="category_id"
                  value={datos.category_id}
                  onChange={actualizar}
                  required
                  aria-invalid={Boolean(errores.category_id)}
                  aria-describedby={
                    errores.category_id
                      ? "category-error"
                      : undefined
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-fatec-azul outline-none transition focus:border-fatec-azul focus:ring-2 focus:ring-fatec-azul/15 disabled:opacity-60"
                >
                  <option value="">Selecciona una categoría</option>

                  {categorias.map((categoria) => (
                    <option
                      key={categoria.id}
                      value={categoria.id}
                    >
                      {categoria.name}
                    </option>
                  ))}
                </select>

                {errores.category_id && (
                  <p
                    id="category-error"
                    className="mt-1 text-sm text-red-600"
                  >
                    {errores.category_id[0]}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="pdf"
                  className="mb-2 block text-sm font-semibold text-fatec-azul"
                >
                  {editandoId !== null
                    ? "Reemplazar PDF (opcional)"
                    : "Archivo PDF"}
                </label>

                <input
                  ref={inputPdf}
                  id="pdf"
                  name="pdf"
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={seleccionarPdf}
                  required={editandoId === null}
                  aria-invalid={Boolean(errores.pdf)}
                  aria-describedby={
                    errores.pdf
                      ? "pdf-help pdf-error"
                      : "pdf-help"
                  }
                  className="block w-full rounded-xl border border-slate-300 p-3 text-sm text-fatec-gris file:mr-3 file:rounded-lg file:border-0 file:bg-fatec-suave file:px-3 file:py-2 file:font-semibold file:text-fatec-azul disabled:opacity-60"
                />

                <p
                  id="pdf-help"
                  className="mt-2 text-xs text-fatec-gris"
                >
                  Formato PDF. Tamaño máximo: 10 MB.
                </p>

                {editandoId !== null && !pdf && (
                  <p className="mt-2 text-sm text-fatec-gris">
                    Se conservará el PDF actual.
                  </p>
                )}

                {pdf && (
                  <p className="mt-2 break-all text-sm text-fatec-azul">
                    Seleccionado: {pdf.name}
                  </p>
                )}

                {errores.pdf && (
                  <p
                    id="pdf-error"
                    className="mt-1 text-sm text-red-600"
                  >
                    {errores.pdf[0]}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={ocupado || categorias.length === 0}
                  className="rounded-xl bg-fatec-azul px-5 py-3 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {guardando
                    ? "Guardando…"
                    : editandoId !== null
                      ? "Guardar cambios"
                      : "Guardar borrador"}
                </button>

                {editandoId !== null && (
                  <button
                    type="button"
                    onClick={cancelarEdicion}
                    disabled={ocupado}
                    className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-fatec-azul transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancelar edición
                  </button>
                )}
              </div>
            </fieldset>
          </form>
        </section>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-fatec-azul">
              Artículos guardados
            </h2>

            <span className="text-sm text-fatec-gris">
              {meta.total}{" "}
              {meta.total === 1 ? "artículo" : "artículos"}
            </span>
          </div>

          {editandoId !== null && (
            <p className="rounded-xl bg-fatec-suave p-4 text-sm text-fatec-azul">
              Guarda los cambios o cancela la edición antes
              de enviar un artículo a revisión.
            </p>
          )}

          {articulos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-fatec-gris">
              Todavía no tienes artículos guardados.
            </div>
          ) : (
            articulos.map((articulo) => {
              const estado = ESTADOS[articulo.status] ?? {
                nombre: articulo.status,
                estilo: "bg-slate-100 text-slate-700",
              };

              return (
                <article
                  key={articulo.id}
                  className={`rounded-2xl border bg-white p-5 shadow-sm ${
                    editandoId === articulo.id
                      ? "border-fatec-azul ring-2 ring-fatec-azul/10"
                      : "border-slate-200"
                  }`}
                >
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${estado.estilo}`}
                  >
                    {estado.nombre}
                  </span>

                  <h3 className="mt-3 break-words text-lg font-bold text-fatec-azul">
                    {articulo.title}
                  </h3>

                  <p className="mt-1 text-sm font-medium text-fatec-cobre">
                    {articulo.category?.name ?? "Sin categoría"}
                  </p>

                  <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-fatec-gris">
                    {articulo.summary}
                  </p>

                  {articulo.review_notes && (
                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                      <p className="text-sm font-semibold text-amber-900">
                        Observación del administrador
                      </p>

                      <p className="mt-2 whitespace-pre-line break-words text-sm text-amber-800">
                        {articulo.review_notes}
                      </p>

                      {articulo.status === "borrador" && (
                        <p className="mt-3 text-sm text-amber-900">
                          Corrige el artículo y envíalo nuevamente
                          a revisión.
                        </p>
                      )}
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={(event) =>
                        leer(articulo, event.currentTarget)
                      }
                      disabled={ocupado}
                      className="rounded-lg border border-fatec-azul px-4 py-2 text-sm font-semibold text-fatec-azul transition hover:bg-fatec-suave disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {leyendoId === articulo.id
                        ? "Abriendo…"
                        : "Leer artículo"}
                    </button>

                    {articulo.status === "borrador" && (
                      <>
                        <button
                          type="button"
                          onClick={() => editar(articulo)}
                          disabled={
                            ocupado || editandoId !== null
                          }
                          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-fatec-azul transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {editandoId === articulo.id
                            ? "Editando"
                            : "Editar"}
                        </button>

                        <button
                          type="button"
                          onClick={() => enviarRevision(articulo)}
                          disabled={
                            ocupado || editandoId !== null
                          }
                          className="rounded-lg bg-fatec-cobre px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {enviandoId === articulo.id
                            ? "Enviando…"
                            : "Enviar a revisión"}
                        </button>
                      </>
                    )}
                  </div>

                  {articulo.status === "pendiente" && (
                    <p className="mt-4 text-sm text-amber-800">
                      Este artículo está pendiente de revisión.
                      Podrás volver a editarlo si el administrador
                      lo devuelve a borrador.
                    </p>
                  )}

                  {articulo.status === "publicado" && (
                    <p className="mt-4 text-sm text-emerald-700">
                      Este artículo ya está publicado.
                    </p>
                  )}
                </article>
              );
            })
          )}

          {meta.last_page > 1 && (
            <nav
              aria-label="Paginación de artículos"
              className="flex items-center justify-between gap-3 pt-2"
            >
              <button
                type="button"
                disabled={
                  pagina <= 1 ||
                  ocupado ||
                  editandoId !== null
                }
                onClick={() => setPagina((actual) => actual - 1)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-fatec-azul disabled:cursor-not-allowed disabled:opacity-40"
              >
                Anterior
              </button>

              <span className="text-sm text-fatec-gris">
                Página {pagina} de {meta.last_page}
              </span>

              <button
                type="button"
                disabled={
                  pagina >= meta.last_page ||
                  ocupado ||
                  editandoId !== null
                }
                onClick={() => setPagina((actual) => actual + 1)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-fatec-azul disabled:cursor-not-allowed disabled:opacity-40"
              >
                Siguiente
              </button>
            </nav>
          )}
        </section>
      </div>

      {visor && (
        <section
          aria-labelledby="titulo-lector"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-fatec-cobre">
                Lectura del artículo
              </p>

              <h2
                id="titulo-lector"
                ref={tituloLector}
                tabIndex={-1}
                className="mt-1 scroll-mt-6 break-words text-xl font-bold text-fatec-azul focus:outline-none"
              >
                {visor.titulo}
              </h2>
            </div>

            <button
              type="button"
              onClick={cerrarLector}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-fatec-azul transition hover:bg-slate-50"
            >
              Volver al listado
            </button>
          </div>

          <p className="mb-4 text-sm text-fatec-gris">
            Si tu navegador no muestra el documento, puedes{" "}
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