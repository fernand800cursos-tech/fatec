import { useEffect, useRef, useState } from "react";
import { solicitar } from "../../services/api";

const formularioInicial = {
  title: "",
  description: "",
  start_date: "",
  schedule: "",
  location: "",
  video_url: "",
  is_published: false,
};

const estiloInput =
  "mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-fatec-azul outline-none focus:border-fatec-cobre focus:ring-2 focus:ring-fatec-cobre/20";

const estiloBoton =
  "rounded-xl px-4 py-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

function fecha(valor) {
  if (!valor) return "";

  return new Intl.DateTimeFormat("es-EC", {
    dateStyle: "medium",
  }).format(new Date(`${valor.slice(0, 10)}T12:00:00`));
}

export default function Events() {
  const [eventos, setEventos] = useState([]);
  const [pagina, setPagina] = useState(1);

  const [meta, setMeta] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
  });

  const [recarga, setRecarga] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);

  const [errorListado, setErrorListado] = useState("");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [errores, setErrores] = useState({});

  const [formulario, setFormulario] = useState({
    ...formularioInicial,
  });

  const [editandoId, setEditandoId] = useState(null);
  const [imagenActual, setImagenActual] = useState("");
  const [archivoImagen, setArchivoImagen] = useState(null);
  const [vistaPrevia, setVistaPrevia] = useState("");
  const [quitarImagen, setQuitarImagen] = useState(false);

  const bloqueo = useRef(false);
  const tituloRef = useRef(null);
  const formularioRef = useRef(null);
  const archivoRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setErrorListado("");

      try {
        const respuesta = await solicitar(
          `/admin/eventos?page=${pagina}`,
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
          setErrorListado(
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
    if (!archivoImagen) {
      setVistaPrevia("");
      return;
    }

    const direccion = URL.createObjectURL(archivoImagen);

    setVistaPrevia(direccion);

    return () => URL.revokeObjectURL(direccion);
  }, [archivoImagen]);

  function cambiar(event) {
    const { name, value, type, checked } = event.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: type === "checkbox" ? checked : value,
    }));

    setErrores((anteriores) => ({
      ...anteriores,
      [name]: undefined,
    }));
  }

  function limpiarFormulario() {
    setFormulario({ ...formularioInicial });
    setEditandoId(null);
    setImagenActual("");
    setArchivoImagen(null);
    setQuitarImagen(false);
    setErrores({});
    setError("");

    if (archivoRef.current) {
      archivoRef.current.value = "";
    }
  }

  function seleccionarImagen(event) {
    const archivo = event.target.files?.[0];

    setErrores((anteriores) => ({
      ...anteriores,
      image: undefined,
    }));

    if (!archivo) {
      setArchivoImagen(null);
      return;
    }

    const tiposPermitidos = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!tiposPermitidos.includes(archivo.type)) {
      setErrores((anteriores) => ({
        ...anteriores,
        image: ["Selecciona una imagen JPG, PNG o WebP."],
      }));

      setArchivoImagen(null);
      event.target.value = "";
      return;
    }

    if (archivo.size > 2 * 1024 * 1024) {
      setErrores((anteriores) => ({
        ...anteriores,
        image: ["La imagen no puede superar los 2 MB."],
      }));

      setArchivoImagen(null);
      event.target.value = "";
      return;
    }

    setArchivoImagen(archivo);
    setQuitarImagen(false);
  }

  function editar(evento) {
    if (bloqueo.current) return;

    // Los eventos antiguos podían tener horarios como texto.
    // Solo precargamos el campo si contiene una hora válida.
    const horaGuardada = evento.schedule ?? "";

    const horaValida = /^([01]\d|2[0-3]):[0-5]\d$/.test(
      horaGuardada
    );

    setEditandoId(evento.id);

    setFormulario({
      title: evento.title ?? "",
      description: evento.description ?? "",
      start_date: evento.start_date?.slice(0, 10) ?? "",
      schedule: horaValida ? horaGuardada : "",
      location: evento.location ?? "",
      video_url: evento.video_url ?? "",
      is_published: Boolean(evento.is_published),
    });

    setImagenActual(evento.image_url ?? "");
    setArchivoImagen(null);
    setQuitarImagen(false);
    setError("");
    setErrores({});

    setMensaje(
      horaGuardada && !horaValida
        ? `El horario anterior era "${horaGuardada}". Selecciona la hora del evento antes de guardar.`
        : ""
    );

    if (archivoRef.current) {
      archivoRef.current.value = "";
    }

    formularioRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });

    tituloRef.current?.focus({ preventScroll: true });
  }

  async function guardar(event) {
    event.preventDefault();

    if (bloqueo.current) return;

    bloqueo.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");
    setErrores({});

    let datosGuardados = false;

    try {
      const datos = {
        ...formulario,
        title: formulario.title.trim(),
        description: formulario.description.trim(),
        location: formulario.location.trim(),
        video_url: formulario.video_url.trim() || null,
      };

      const respuesta = await solicitar(
        editandoId
          ? `/admin/eventos/${editandoId}`
          : "/admin/eventos",
        {
          method: editandoId ? "PUT" : "POST",
          datos,
        }
      );

      const eventoGuardado = respuesta.data;

      datosGuardados = true;

      setEditandoId(eventoGuardado.id);
      setImagenActual(eventoGuardado.image_url ?? "");

      if (archivoImagen) {
        const datosImagen = new FormData();

        datosImagen.append("image", archivoImagen);

        await solicitar(
          `/admin/eventos/${eventoGuardado.id}/imagen`,
          {
            method: "POST",
            datos: datosImagen,
          }
        );
      } else if (quitarImagen && eventoGuardado.image_url) {
        await solicitar(
          `/admin/eventos/${eventoGuardado.id}/imagen`,
          { method: "DELETE" }
        );
      }

      limpiarFormulario();

      setMensaje(
        respuesta.message || "Evento guardado correctamente."
      );

      if (!editandoId && pagina !== 1) {
        setPagina(1);
      }

      setRecarga((valor) => valor + 1);
    } catch (err) {
      setErrores(err.errors || {});

      setError(
        datosGuardados
          ? `El evento quedó guardado, pero no se pudo actualizar la imagen. ${
              err.message || "Intenta nuevamente."
            }`
          : err.message || "No se pudo guardar el evento."
      );

      if (datosGuardados) {
        setRecarga((valor) => valor + 1);
      }
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  async function eliminar(evento) {
    if (bloqueo.current) return;

    const confirmado = window.confirm(
      `¿Eliminar el evento "${evento.title}"?\n\n` +
        "También se eliminará su imagen. Esta acción no se puede deshacer."
    );

    if (!confirmado) return;

    bloqueo.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      const respuesta = await solicitar(
        `/admin/eventos/${evento.id}`,
        {
          method: "DELETE",
          datos: { confirm_delete: true },
        }
      );

      if (editandoId === evento.id) {
        limpiarFormulario();
      }

      setMensaje(respuesta.message || "Evento eliminado.");
      setRecarga((valor) => valor + 1);
    } catch (err) {
      setError(err.message || "No se pudo eliminar el evento.");
    } finally {
      bloqueo.current = false;
      setOcupado(false);
    }
  }

  function errorCampo(nombre) {
    const mensajes = errores[nombre];

    if (!mensajes) return null;

    return (
      <p className="mt-2 text-sm text-red-700">
        {Array.isArray(mensajes) ? mensajes[0] : mensajes}
      </p>
    );
  }

  const imagenVisible =
    vistaPrevia || (!quitarImagen ? imagenActual : "");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-fatec-azul">
          Eventos
        </h1>

        <p className="mt-2 text-fatec-gris">
          Administra los encuentros y actividades de FATEC.
        </p>
      </div>

      {mensaje && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 p-4 text-green-800"
        >
          {mensaje}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800"
        >
          {error}
        </div>
      )}

      <section
        ref={formularioRef}
        className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
      >
        <h2 className="text-xl font-bold text-fatec-azul">
          {editandoId ? "Editar evento" : "Crear evento"}
        </h2>

        <form onSubmit={guardar} className="mt-6">
          <fieldset disabled={ocupado} className="space-y-5">
            <div>
              <label
                htmlFor="event-title"
                className="font-semibold text-fatec-azul"
              >
                Título
              </label>

              <input
                ref={tituloRef}
                id="event-title"
                name="title"
                value={formulario.title}
                onChange={cambiar}
                maxLength={180}
                required
                className={estiloInput}
              />

              {errorCampo("title")}
            </div>

            <div>
              <label
                htmlFor="event-description"
                className="font-semibold text-fatec-azul"
              >
                Descripción
              </label>

              <textarea
                id="event-description"
                name="description"
                value={formulario.description}
                onChange={cambiar}
                rows={5}
                maxLength={5000}
                required
                className={estiloInput}
              />

              {errorCampo("description")}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="event-date"
                  className="font-semibold text-fatec-azul"
                >
                  Fecha del evento
                </label>

                <input
                  id="event-date"
                  type="date"
                  name="start_date"
                  value={formulario.start_date}
                  onChange={cambiar}
                  required
                  className={estiloInput}
                />

                {errorCampo("start_date")}
              </div>

              <div>
                <label
                  htmlFor="event-time"
                  className="font-semibold text-fatec-azul"
                >
                  Hora
                </label>

                <input
                  id="event-time"
                  type="time"
                  name="schedule"
                  value={formulario.schedule}
                  onChange={cambiar}
                  step={60}
                  required
                  className={estiloInput}
                />

                {errorCampo("schedule")}
              </div>
            </div>

            <div>
              <label
                htmlFor="event-location"
                className="font-semibold text-fatec-azul"
              >
                Lugar
              </label>

              <input
                id="event-location"
                name="location"
                value={formulario.location}
                onChange={cambiar}
                placeholder="Nombre del lugar y dirección"
                maxLength={255}
                required
                className={estiloInput}
              />

              {errorCampo("location")}
            </div>

            <div>
              <label
                htmlFor="event-video"
                className="font-semibold text-fatec-azul"
              >
                Enlace de video o publicación — opcional
              </label>

              <input
                id="event-video"
                type="url"
                name="video_url"
                value={formulario.video_url}
                onChange={cambiar}
                placeholder="https://..."
                maxLength={2048}
                className={estiloInput}
              />

              <p className="mt-2 text-sm text-fatec-gris">
                YouTube, Vimeo o TikTok. Para TikTok utiliza
                el enlace completo de la publicación.
              </p>

              {errorCampo("video_url")}
            </div>

            <div>
              <label
                htmlFor="event-image"
                className="font-semibold text-fatec-azul"
              >
                Imagen del evento — opcional
              </label>

              <input
                ref={archivoRef}
                id="event-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={seleccionarImagen}
                className={`${estiloInput} file:mr-4 file:rounded-lg file:border-0 file:bg-fatec-suave file:px-3 file:py-2 file:text-fatec-azul`}
              />

              <p className="mt-2 text-sm text-fatec-gris">
                JPG, PNG o WebP. Máximo 2 MB.
              </p>

              {errorCampo("image")}

              {imagenVisible && (
                <img
                  src={imagenVisible}
                  alt="Vista previa del evento"
                  className="mt-4 max-h-72 w-full rounded-xl border border-slate-200 bg-fatec-suave object-contain"
                />
              )}

              {imagenActual && (
                <label className="mt-4 flex items-center gap-3 text-fatec-gris">
                  <input
                    type="checkbox"
                    checked={quitarImagen}
                    onChange={(event) => {
                      const quitar = event.target.checked;

                      setQuitarImagen(quitar);

                      if (quitar) {
                        setArchivoImagen(null);

                        if (archivoRef.current) {
                          archivoRef.current.value = "";
                        }
                      }
                    }}
                    className="h-4 w-4 accent-fatec-cobre"
                  />

                  Quitar la imagen actual al guardar
                </label>
              )}
            </div>

            <label className="flex items-center gap-3 rounded-xl bg-fatec-suave p-4 font-semibold text-fatec-azul">
              <input
                type="checkbox"
                name="is_published"
                checked={formulario.is_published}
                onChange={cambiar}
                className="h-5 w-5 accent-fatec-cobre"
              />

              Publicar evento en la página web
            </label>

            {errorCampo("is_published")}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                className={`${estiloBoton} bg-fatec-azul text-white hover:bg-fatec-azul/90`}
              >
                {ocupado
                  ? "Procesando..."
                  : editandoId
                    ? "Guardar cambios"
                    : "Crear evento"}
              </button>

              {editandoId && (
                <button
                  type="button"
                  onClick={() => {
                    limpiarFormulario();
                    setMensaje("");
                  }}
                  className={`${estiloBoton} border border-slate-300 text-fatec-azul hover:bg-fatec-suave`}
                >
                  Cancelar edición
                </button>
              )}
            </div>
          </fieldset>
        </form>
      </section>

      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-fatec-azul">
            Eventos registrados
          </h2>

          <span className="text-sm text-fatec-gris">
            Total: {meta.total}
          </span>
        </div>

        {errorListado && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 p-4"
          >
            <p className="text-red-800">{errorListado}</p>

            <button
              type="button"
              disabled={ocupado}
              onClick={() => setRecarga((valor) => valor + 1)}
              className="mt-3 font-semibold text-fatec-azul underline"
            >
              Intentar nuevamente
            </button>
          </div>
        )}

        {cargando ? (
          <p role="status" className="text-fatec-gris">
            Cargando eventos...
          </p>
        ) : !errorListado && eventos.length === 0 ? (
          <p className="rounded-xl bg-white p-6 text-fatec-gris">
            Todavía no hay eventos registrados.
          </p>
        ) : !errorListado ? (
          <div className="grid gap-5 md:grid-cols-2">
            {eventos.map((evento) => (
              <article
                key={evento.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                {evento.image_url && (
                  <img
                    src={evento.image_url}
                    alt={evento.title}
                    loading="lazy"
                    className="h-56 w-full bg-fatec-suave object-contain"
                  />
                )}

                <div className="space-y-4 p-5">
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                      evento.is_published
                        ? "bg-green-100 text-green-800"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {evento.is_published
                      ? "Publicado"
                      : "Sin publicar"}
                  </span>

                  <h3 className="break-words text-xl font-bold text-fatec-azul">
                    {evento.title}
                  </h3>

                  <p className="line-clamp-3 break-words text-fatec-gris">
                    {evento.description}
                  </p>

                  <div className="space-y-2 text-sm text-fatec-gris">
                    <p>
                      <strong>Fecha:</strong>{" "}
                      {fecha(evento.start_date)}
                    </p>

                    <p>
                      <strong>Hora:</strong> {evento.schedule}
                    </p>

                    <p>
                      <strong>Lugar:</strong> {evento.location}
                    </p>

                    {evento.video_url && (
                      <p className="font-semibold text-fatec-cobre">
                        Incluye video o publicación
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => editar(evento)}
                      className={`${estiloBoton} bg-fatec-suave text-fatec-azul hover:bg-slate-200`}
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => eliminar(evento)}
                      className={`${estiloBoton} bg-red-50 text-red-700 hover:bg-red-100`}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : null}

        {!cargando && !errorListado && meta.last_page > 1 && (
          <nav
            aria-label="Paginación de eventos"
            className="flex flex-wrap items-center justify-center gap-4"
          >
            <button
              type="button"
              disabled={pagina <= 1 || ocupado}
              onClick={() => setPagina((valor) => valor - 1)}
              className={`${estiloBoton} border border-slate-300 bg-white text-fatec-azul`}
            >
              Anterior
            </button>

            <span className="text-sm text-fatec-gris">
              Página {meta.current_page} de {meta.last_page}
            </span>

            <button
              type="button"
              disabled={pagina >= meta.last_page || ocupado}
              onClick={() => setPagina((valor) => valor + 1)}
              className={`${estiloBoton} border border-slate-300 bg-white text-fatec-azul`}
            >
              Siguiente
            </button>
          </nav>
        )}
      </section>
    </div>
  );
}