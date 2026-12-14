import { useEffect, useRef, useState } from "react";
import { solicitar } from "../../services/api";

const INICIAL = {
  is_free: true,
  investment_amount: "",
  bank_name: "",
  bank_account_type: "",
  bank_account_number: "",
  bank_account_holder: "",
  payment_instructions: "",
  whatsapp_group_url: "",
  title: "",
  description: "",
  modality: "presencial",
  start_date: "",
  end_date: "",
  schedule: "",
  capacity: "",
  is_published: false,
  registration_enabled: false,
  registration_start_date: "",
  registration_end_date: "",
};

const INPUT =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-fatec-azul outline-none focus:ring-2 focus:ring-fatec-azul/20 disabled:opacity-60";

const BOTON =
  "rounded-xl border border-slate-300 px-4 py-2 font-semibold text-fatec-azul disabled:opacity-50";

function Campo({ nombre, titulo, errores, multilinea, ...props }) {
  const error = errores[nombre]?.[0];

  const atributos = {
    id: nombre,
    name: nombre,
    className: INPUT,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${nombre}-error` : undefined,
    ...props,
  };

  return (
    <div>
      <label
        htmlFor={nombre}
        className="mb-2 block text-sm font-semibold text-fatec-azul"
      >
        {titulo}
      </label>

      {multilinea ? <textarea {...atributos} /> : <input {...atributos} />}

      {error && (
        <p id={`${nombre}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export default function Courses() {
  const [datos, setDatos] = useState({ ...INICIAL });
  const [editandoId, setEditandoId] = useState(null);
  const [imagenActual, setImagenActual] = useState(null);
  const [imagen, setImagen] = useState(null);
  const [vistaPrevia, setVistaPrevia] = useState(null);
  const [quitarImagen, setQuitarImagen] = useState(false);

  const [cursos, setCursos] = useState([]);
  const [pagina, setPagina] = useState(1);
  const [meta, setMeta] = useState({ total: 0, last_page: 1 });
  const [intento, setIntento] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [errorCarga, setErrorCarga] = useState("");
  const [error, setError] = useState("");
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");

  const tituloFormulario = useRef(null);
  const inputImagen = useRef(null);
  const accionEnCurso = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setErrorCarga("");

      try {
        const respuesta = await solicitar(`/admin/cursos?page=${pagina}`, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setCursos(respuesta.data ?? []);
        setMeta(respuesta.meta ?? { total: 0, last_page: 1 });
      } catch (err) {
        if (!controller.signal.aborted) {
          setErrorCarga(err.message || "No se pudieron cargar los cursos.");
        }
      } finally {
        if (!controller.signal.aborted) setCargando(false);
      }
    }

    cargar();
    return () => controller.abort();
  }, [pagina, intento]);

  useEffect(() => {
    if (!imagen) {
      setVistaPrevia(null);
      return;
    }

    const url = URL.createObjectURL(imagen);
    setVistaPrevia(url);

    return () => URL.revokeObjectURL(url);
  }, [imagen]);

  useEffect(() => {
    if (editandoId === null) return;

    tituloFormulario.current?.focus({ preventScroll: true });
    tituloFormulario.current?.scrollIntoView({ block: "start" });
  }, [editandoId]);

  function actualizar(event) {
    const { name, type, checked, value } = event.target;

    setDatos((actual) => ({
      ...actual,
      [name]: type === "checkbox" ? checked : value,
    }));

    setErrores((actual) => ({ ...actual, [name]: undefined }));
    setError("");
    setMensaje("");
  }

  function seleccionarImagen(event) {
    const archivo = event.target.files?.[0] ?? null;

    setImagen(null);
    setErrores((actual) => ({ ...actual, image: undefined }));

    if (!archivo) return;

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(archivo.type) ||
      archivo.size > 2 * 1024 * 1024
    ) {
      setErrores((actual) => ({
        ...actual,
        image: ["Selecciona una imagen JPG, PNG o WebP de hasta 2 MB."],
      }));
      event.target.value = "";
      return;
    }

    setImagen(archivo);
    setQuitarImagen(false);
  }

  function limpiar() {
    setDatos({ ...INICIAL });
    setEditandoId(null);
    setImagenActual(null);
    setImagen(null);
    setQuitarImagen(false);
    setErrores({});

    if (inputImagen.current) inputImagen.current.value = "";
  }

  function editar(curso) {
    if (ocupado || editandoId !== null) return;

    setDatos({
      is_free: curso.is_free ?? true,
      investment_amount: curso.is_free
        ? ""
        : String(curso.investment_amount ?? ""),
      bank_name: curso.bank_name ?? "",
      bank_account_type: curso.bank_account_type ?? "",
      bank_account_number: curso.bank_account_number ?? "",
      bank_account_holder: curso.bank_account_holder ?? "",
      payment_instructions: curso.payment_instructions ?? "",
      whatsapp_group_url: curso.whatsapp_group_url ?? "",
      title: curso.title,
      description: curso.description,
      modality: curso.modality,
      start_date: curso.start_date,
      end_date: curso.end_date,
      schedule: curso.schedule,
      capacity: curso.capacity === null ? "" : String(curso.capacity),
      is_published: curso.is_published,
      registration_enabled: curso.registration_enabled,
      registration_start_date: curso.registration_start_date ?? "",
      registration_end_date: curso.registration_end_date ?? "",
    });

    setEditandoId(curso.id);
    setImagenActual(curso.image_url);
    setImagen(null);
    setQuitarImagen(false);
    setError("");
    setErrores({});
    setMensaje("");

    if (inputImagen.current) inputImagen.current.value = "";
  }

  async function guardar(event) {
    event.preventDefault();
    if (accionEnCurso.current) return;

    accionEnCurso.current = true;
    setOcupado(true);
    setError("");
    setErrores({});
    setMensaje("");

    let cursoGuardado = null;

    try {
      const respuesta = await solicitar(
        editandoId === null ? "/admin/cursos" : `/admin/cursos/${editandoId}`,
        {
          method: editandoId === null ? "POST" : "PUT",
          datos: {
            ...datos,
            investment_amount: datos.is_free ? 0 : datos.investment_amount,
            bank_name: datos.is_free ? null : datos.bank_name.trim(),
            bank_account_type: datos.is_free
              ? null
              : datos.bank_account_type.trim(),
            bank_account_number: datos.is_free
              ? null
              : datos.bank_account_number.trim(),
            bank_account_holder: datos.is_free
              ? null
              : datos.bank_account_holder.trim(),
            payment_instructions: datos.is_free
              ? null
              : datos.payment_instructions.trim() || null,
            whatsapp_group_url: datos.whatsapp_group_url.trim() || null,
            title: datos.title.trim(),
            description: datos.description.trim(),
            schedule: datos.schedule.trim(),
            capacity: datos.capacity === "" ? null : Number(datos.capacity),
            registration_start_date: datos.registration_start_date || null,
            registration_end_date: datos.registration_end_date || null,
          },
        },
      );

      cursoGuardado = respuesta.data;

      if (imagen) {
        const formulario = new FormData();
        formulario.append("image", imagen);

        await solicitar(`/admin/cursos/${cursoGuardado.id}/imagen`, {
          method: "POST",
          datos: formulario,
        });
      } else if (quitarImagen) {
        await solicitar(`/admin/cursos/${cursoGuardado.id}/imagen`, {
          method: "DELETE",
        });
      }

      limpiar();
      setMensaje("El curso y su imagen se guardaron correctamente.");
      setPagina(1);
      setIntento((actual) => actual + 1);
    } catch (err) {
      setErrores(err.errors ?? {});

      if (cursoGuardado) {
        // Conserva el ID para que un nuevo intento no cree otro curso.
        setEditandoId(cursoGuardado.id);
        setImagenActual(cursoGuardado.image_url);
        setError(
          `Los datos del curso se guardaron, pero no se pudo actualizar la imagen. ${
            err.message || "Vuelve a intentarlo."
          }`,
        );
        setPagina(1);
        setIntento((actual) => actual + 1);
      } else {
        setError(err.message || "No se pudo guardar el curso.");
      }
    } finally {
      accionEnCurso.current = false;
      setOcupado(false);
    }
  }

  async function eliminar(curso) {
    if (accionEnCurso.current || editandoId !== null) return;

    accionEnCurso.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      const consulta = await solicitar(`/admin/cursos/${curso.id}`);

      const cursoActual = consulta.data;
      const cantidad = Number(cursoActual.registrations_count ?? 0);

      const confirmado = window.confirm(
        `¿Eliminar el curso "${cursoActual.title}"?\n\n` +
          `Actualmente tiene ${cantidad} participantes inscritos.\n\n` +
          "Se eliminarán el curso, su imagen y todas sus inscripciones.\n" +
          "Esta acción no se puede deshacer.",
      );

      if (!confirmado) return;

      const respuesta = await solicitar(`/admin/cursos/${curso.id}`, {
        method: "DELETE",
        datos: {
          confirm_delete: true,
        },
      });

      setMensaje(respuesta.message);
      setPagina(1);
      setIntento((actual) => actual + 1);
    } catch (err) {
      setError(err.message || "No se pudo eliminar el curso.");
    } finally {
      accionEnCurso.current = false;
      setOcupado(false);
    }
  }

  const imagenVisible = vistaPrevia || (!quitarImagen ? imagenActual : null);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-fatec-azul">
        Administración de cursos
      </h1>

      {mensaje && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-4 text-emerald-800"
        >
          {mensaje}
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2
          ref={tituloFormulario}
          tabIndex={-1}
          className="scroll-mt-6 text-xl font-bold text-fatec-azul focus:outline-none"
        >
          {editandoId === null ? "Crear curso" : "Editar curso"}
        </h2>

        <form onSubmit={guardar} className="mt-6">
          <fieldset disabled={ocupado} className="space-y-5">
            <Campo
              nombre="title"
              titulo="Nombre del curso"
              value={datos.title}
              onChange={actualizar}
              required
              maxLength={180}
              errores={errores}
            />

            <Campo
              nombre="description"
              titulo="Descripción"
              multilinea
              rows={4}
              value={datos.description}
              onChange={actualizar}
              required
              maxLength={5000}
              errores={errores}
            />

            <div>
              <label
                htmlFor="modality"
                className="mb-2 block font-semibold text-fatec-azul"
              >
                Modalidad
              </label>

              <select
                id="modality"
                name="modality"
                value={datos.modality}
                onChange={actualizar}
                required
                className={INPUT}
              >
                <option value="presencial">Presencial</option>
                <option value="virtual">Virtual</option>
              </select>

              {errores.modality && (
                <p className="mt-1 text-sm text-red-700">
                  {errores.modality[0]}
                </p>
              )}
            </div>

            <section className="space-y-4 rounded-xl border border-slate-200 bg-fatec-marfil p-4">
              <h3 className="font-bold text-fatec-azul">Inversión del curso</h3>
              <label className="flex items-center gap-3 text-fatec-azul">
                <input
                  type="checkbox"
                  name="is_free"
                  checked={datos.is_free}
                  onChange={actualizar}
                />
                Este curso es gratuito
              </label>
              {errores.is_free && (
                <p className="text-sm text-red-700">{errores.is_free[0]}</p>
              )}
              {!datos.is_free && (
                <>
                  <Campo
                    nombre="investment_amount"
                    titulo="Inversión (USD)"
                    type="number"
                    min="0.01"
                    max="999999.99"
                    step="0.01"
                    value={datos.investment_amount}
                    onChange={actualizar}
                    required
                    errores={errores}
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[
                      ["bank_name", "Banco", 120],
                      ["bank_account_type", "Tipo de cuenta", 80],
                      ["bank_account_number", "Número de cuenta", 80],
                      ["bank_account_holder", "Titular de la cuenta", 180],
                    ].map(([nombre, titulo, max]) => (
                      <Campo
                        key={nombre}
                        nombre={nombre}
                        titulo={titulo}
                        type="text"
                        maxLength={max}
                        value={datos[nombre]}
                        onChange={actualizar}
                        required
                        errores={errores}
                      />
                    ))}
                  </div>
                  <Campo
                    nombre="payment_instructions"
                    titulo="Instrucciones de pago (opcional)"
                    multilinea
                    rows={3}
                    maxLength={2000}
                    value={datos.payment_instructions}
                    onChange={actualizar}
                    errores={errores}
                  />
                  <p className="text-sm text-fatec-gris">
                    El participante deberá adjuntar su comprobante. La revisión
                    del pago será manual.
                  </p>
                </>
              )}
              <Campo
                nombre="whatsapp_group_url"
                titulo="Enlace del grupo de WhatsApp (opcional)"
                type="url"
                placeholder="https://chat.whatsapp.com/..."
                maxLength={500}
                value={datos.whatsapp_group_url}
                onChange={actualizar}
                errores={errores}
              />
              <p className="text-sm text-fatec-gris">
                El botón para unirse aparecerá después de guardar la
                inscripción.
              </p>
            </section>

            <div className="grid gap-5 sm:grid-cols-2">
              <Campo
                nombre="start_date"
                titulo="Fecha de inicio"
                type="date"
                value={datos.start_date}
                onChange={actualizar}
                required
                errores={errores}
              />
              <Campo
                nombre="end_date"
                titulo="Fecha de finalización"
                type="date"
                value={datos.end_date}
                onChange={actualizar}
                min={datos.start_date || undefined}
                required
                errores={errores}
              />
            </div>

            <Campo
              nombre="schedule"
              titulo="Días y horarios"
              value={datos.schedule}
              onChange={actualizar}
              placeholder="Sábados de 18:00 a 20:00, hora de Ecuador"
              required
              maxLength={255}
              errores={errores}
            />

            <Campo
              nombre="capacity"
              titulo="Cupos (vacío significa sin límite)"
              type="number"
              min={1}
              max={100000}
              step={1}
              value={datos.capacity}
              onChange={actualizar}
              errores={errores}
            />

            <div className="space-y-3 rounded-xl bg-fatec-suave p-4">
              <label className="flex items-center gap-3 text-fatec-azul">
                <input
                  type="checkbox"
                  name="is_published"
                  checked={datos.is_published}
                  onChange={actualizar}
                />
                Publicar curso
              </label>

              <label className="flex items-center gap-3 text-fatec-azul">
                <input
                  type="checkbox"
                  name="registration_enabled"
                  checked={datos.registration_enabled}
                  onChange={actualizar}
                />
                Habilitar inscripciones
              </label>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Campo
                nombre="registration_start_date"
                titulo="Inicio de inscripciones"
                type="date"
                value={datos.registration_start_date}
                onChange={actualizar}
                required={datos.registration_enabled}
                errores={errores}
              />
              <Campo
                nombre="registration_end_date"
                titulo="Cierre de inscripciones"
                type="date"
                value={datos.registration_end_date}
                onChange={actualizar}
                min={datos.registration_start_date || undefined}
                max={datos.end_date || undefined}
                required={datos.registration_enabled}
                errores={errores}
              />
            </div>

            <div className="space-y-3">
              <label
                htmlFor="course-image"
                className="block font-semibold text-fatec-azul"
              >
                Imagen del curso (opcional)
              </label>

              {imagenVisible && (
                <img
                  src={imagenVisible}
                  alt="Vista previa de la imagen del curso"
                  className="max-h-72 w-full rounded-xl bg-slate-100 object-contain"
                />
              )}

              <input
                ref={inputImagen}
                id="course-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={seleccionarImagen}
                className={INPUT}
              />

              <p className="text-sm text-fatec-gris">
                JPG, PNG o WebP. Máximo 2 MB.
              </p>

              {errores.image && (
                <p className="text-sm text-red-700">{errores.image[0]}</p>
              )}

              {imagenActual && (
                <label className="flex items-center gap-3 text-sm text-fatec-azul">
                  <input
                    type="checkbox"
                    checked={quitarImagen}
                    onChange={(event) => {
                      setQuitarImagen(event.target.checked);

                      if (event.target.checked) {
                        setImagen(null);
                        if (inputImagen.current) inputImagen.current.value = "";
                      }
                    }}
                  />
                  Quitar la imagen actual al guardar
                </label>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                className="rounded-xl bg-fatec-azul px-5 py-3 font-semibold text-white disabled:opacity-50"
              >
                {ocupado ? "Guardando…" : "Guardar curso"}
              </button>

              {editandoId !== null && (
                <button
                  type="button"
                  className={BOTON}
                  onClick={() => {
                    limpiar();
                    setError("");
                    setMensaje("");
                  }}
                >
                  Cancelar edición
                </button>
              )}
            </div>
          </fieldset>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-fatec-azul">
          Cursos registrados ({meta.total})
        </h2>

        {cargando ? (
          <p role="status">Cargando cursos…</p>
        ) : errorCarga ? (
          <div className="rounded-xl bg-red-50 p-4">
            <p role="alert" className="text-red-700">
              {errorCarga}
            </p>
            <button
              type="button"
              className={`${BOTON} mt-3`}
              onClick={() => setIntento((actual) => actual + 1)}
            >
              Reintentar
            </button>
          </div>
        ) : (
          <>
            {cursos.length === 0 && (
              <p className="rounded-xl bg-white p-6 text-fatec-gris">
                Todavía no hay cursos registrados.
              </p>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
              {cursos.map((curso) => (
                <article
                  key={curso.id}
                  className="overflow-hidden rounded-2xl border bg-white"
                >
                  {curso.image_url && (
                    <img
                      src={curso.image_url}
                      alt={`Imagen del curso ${curso.title}`}
                      loading="lazy"
                      className="h-52 w-full bg-slate-100 object-contain"
                    />
                  )}

                  <div className="space-y-3 p-5">
                    <p className="text-sm font-semibold text-fatec-cobre">
                      {curso.modality === "virtual" ? "Virtual" : "Presencial"}
                      {" · "}
                      {curso.is_published ? "Publicado" : "Sin publicar"}
                    </p>

                    <h3 className="break-words text-xl font-bold text-fatec-azul">
                      {curso.title}
                    </h3>

                    <p className="line-clamp-3 break-words text-sm text-fatec-gris">
                      {curso.description}
                    </p>

                    <p className="text-sm text-fatec-gris">
                      {curso.start_date} — {curso.end_date}
                    </p>

                    <p className="break-words text-sm text-fatec-gris">
                      {curso.schedule}
                    </p>

                    <p className="font-bold text-fatec-azul">
                      {curso.is_free
                        ? "Gratuito"
                        : `Inversión: ${new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(Number(curso.investment_amount))}`}
                    </p>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        className={BOTON}
                        disabled={ocupado || editandoId !== null}
                        onClick={() => editar(curso)}
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        className={`${BOTON} text-red-700`}
                        disabled={ocupado || editandoId !== null}
                        onClick={() => eliminar(curso)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {meta.last_page > 1 && (
              <nav
                aria-label="Paginación de cursos"
                className="flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  className={BOTON}
                  disabled={pagina <= 1 || ocupado || editandoId !== null}
                  onClick={() => setPagina((actual) => actual - 1)}
                >
                  Anterior
                </button>

                <span>
                  {pagina} / {meta.last_page}
                </span>

                <button
                  type="button"
                  className={BOTON}
                  disabled={
                    pagina >= meta.last_page || ocupado || editandoId !== null
                  }
                  onClick={() => setPagina((actual) => actual + 1)}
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
