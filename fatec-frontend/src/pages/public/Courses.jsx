import { useEffect, useRef, useState } from "react";
import { solicitar } from "../../services/api";

const INICIAL = {
  name: "",
  email: "",
  phone: "",
  church: "",
};

const CAMPOS = [
  {
    nombre: "name",
    titulo: "Nombre completo para inscribirte",
    tipo: "text",
    max: 150,
  },
  {
    nombre: "email",
    titulo: "Correo electrónico",
    tipo: "email",
    max: 254,
  },
  {
    nombre: "phone",
    titulo: "Teléfono",
    tipo: "tel",
    max: 30,
  },
  {
    nombre: "church",
    titulo: "Iglesia a la que pertenece",
    tipo: "text",
    max: 180,
  },
];

function fecha(valor) {
  if (!valor) return "";

  return new Intl.DateTimeFormat("es-EC", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${valor}T12:00:00`));
}

function inversion(valor) {
  return new Intl.NumberFormat("es-EC", {
    style: "currency",
    currency: "USD",
  }).format(Number(valor));
}

function enfocar(elemento) {
  if (!elemento) return;

  elemento.focus({ preventScroll: true });

  const reducirMovimiento = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  elemento.scrollIntoView({
    block: "start",
    behavior: reducirMovimiento ? "auto" : "smooth",
  });
}

export default function Courses() {
  const [cursos, setCursos] = useState([]);
  const [pagina, setPagina] = useState(1);

  const [meta, setMeta] = useState({
    total: 0,
    last_page: 1,
  });

  const [intento, setIntento] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");

  const [seleccionado, setSeleccionado] = useState(null);
  const [datos, setDatos] = useState({ ...INICIAL });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");

  const [comprobante, setComprobante] = useState(null);
  const [grupoWhatsapp, setGrupoWhatsapp] = useState(null);
  const [confirmado, setConfirmado] = useState(false);

  const inputComprobante = useRef(null);
  const tituloFormulario = useRef(null);
  const mensajeExito = useRef(null);
  const botonOrigen = useRef(null);
  const accionEnCurso = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setErrorCarga("");

      try {
        const respuesta = await solicitar(
          `/cursos?page=${pagina}`,
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        setCursos(respuesta.data ?? []);

        setMeta(
          respuesta.meta ?? {
            total: 0,
            last_page: 1,
          }
        );
      } catch (err) {
        if (!controller.signal.aborted) {
          setErrorCarga(
            err.message || "No se pudieron cargar los cursos."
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
  }, [pagina, intento]);

  useEffect(() => {
    if (seleccionado) {
      enfocar(tituloFormulario.current);
    }
  }, [seleccionado]);

  useEffect(() => {
    if (mensaje) {
      enfocar(mensajeExito.current);
    }
  }, [mensaje]);

  function abrir(curso, boton) {
    if (enviando || !curso.can_register) return;

    botonOrigen.current = boton;

    setSeleccionado(curso);
    setDatos({ ...INICIAL });
    setComprobante(null);
    setGrupoWhatsapp(null);
    setConfirmado(false);
    setError("");
    setErrores({});
    setMensaje("");

    if (inputComprobante.current) {
      inputComprobante.current.value = "";
    }
  }

  function seleccionarComprobante(event) {
    const archivo = event.target.files?.[0] ?? null;

    setComprobante(null);

    setErrores((actual) => ({
      ...actual,
      receipt: undefined,
    }));

    if (!archivo) return;

    const extension = archivo.name
      .split(".")
      .pop()
      ?.toLowerCase();

    const tipoPermitido = [
      "application/pdf",
      "image/jpeg",
      "image/png",
    ].includes(archivo.type);

    const extensionPermitida = [
      "pdf",
      "jpg",
      "jpeg",
      "png",
    ].includes(extension);

    if (
      !tipoPermitido ||
      !extensionPermitida ||
      archivo.size === 0 ||
      archivo.size > 5 * 1024 * 1024
    ) {
      setErrores((actual) => ({
        ...actual,
        receipt: [
          "Selecciona un comprobante JPG, PNG o PDF de hasta 5 MB.",
        ],
      }));

      event.target.value = "";
      return;
    }

    setComprobante(archivo);
  }

  function cancelar() {
    if (enviando) return;

    setSeleccionado(null);
    setDatos({ ...INICIAL });
    setComprobante(null);
    setGrupoWhatsapp(null);
    setConfirmado(false);
    setMensaje("");
    setError("");
    setErrores({});

    if (botonOrigen.current?.isConnected) {
      botonOrigen.current.focus();
    }
  }

  async function enviar(event) {
    event.preventDefault();

    if (
      !seleccionado ||
      accionEnCurso.current ||
      !puedeConfirmar
    ) {
      return;
    }

    accionEnCurso.current = true;

    setEnviando(true);
    setError("");
    setErrores({});
    setMensaje("");

    try {
      const formulario = new FormData();

      formulario.append("name", datos.name.trim());
      formulario.append(
        "email",
        datos.email.trim().toLowerCase()
      );
      formulario.append("phone", datos.phone.trim());
      formulario.append("church", datos.church.trim());

      if (!cursoActual.is_free && comprobante) {
        formulario.append("receipt", comprobante);
      }

      const respuesta = await solicitar(
        `/cursos/${seleccionado.id}/inscripciones`,
        {
          method: "POST",
          datos: formulario,
        }
      );

      setGrupoWhatsapp(
        respuesta.data?.whatsapp_group_url ?? null
      );

      setConfirmado(true);

      setMensaje(
        respuesta.message ||
          "Tu inscripción se registró correctamente."
      );

      setIntento((actual) => actual + 1);
    } catch (err) {
      setError(
        err.message || "No se pudo registrar la inscripción."
      );

      setErrores(err.errors ?? {});

      if (err.status === 409 || err.status === 404) {
        setIntento((actual) => actual + 1);
      }
    } finally {
      accionEnCurso.current = false;
      setEnviando(false);
    }
  }

  const cursoActual = seleccionado
    ? cursos.find((curso) => curso.id === seleccionado.id)
    : null;

  const disponible =
    Boolean(cursoActual?.can_register) &&
    !cargando &&
    !errorCarga;

  const camposCompletos =
    datos.name.trim() &&
    datos.church.trim() &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      datos.email.trim()
    );

  const puedeConfirmar =
    disponible &&
    Boolean(camposCompletos) &&
    (cursoActual?.is_free || Boolean(comprobante)) &&
    !enviando &&
    !confirmado;

  const grupoVisible = confirmado
    ? grupoWhatsapp
    : cursoActual?.whatsapp_group_url;

  const mostrarWhatsapp =
    confirmado ||
    (
      disponible &&
      !cursoActual?.is_free &&
      Boolean(comprobante)
    );

  const enlaceGrupoValido =
    grupoVisible &&
    /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+\/?(?:\?[^\s#]*)?$/.test(
      grupoVisible
    );

  return (
    <section className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6">
      <header>
        <p className="font-semibold text-fatec-cobre">
          Formación en FATEC
        </p>

        <h1 className="mt-2 text-4xl font-bold text-fatec-azul">
          Cursos
        </h1>

        <p className="mt-4 text-fatec-gris">
          Consulta nuestras propuestas de formación y sus
          períodos de inscripción.
        </p>
      </header>

      {cargando ? (
        <p role="status">Cargando cursos…</p>
      ) : errorCarga ? (
        <div className="rounded-xl bg-red-50 p-5">
          <p role="alert" className="text-red-700">
            {errorCarga}
          </p>

          <button
            type="button"
            onClick={() => setIntento((actual) => actual + 1)}
            className="mt-3 font-semibold text-fatec-azul underline"
          >
            Reintentar
          </button>
        </div>
      ) : (
        <>
          {cursos.length === 0 && (
            <p className="rounded-xl bg-white p-8 text-center text-fatec-gris">
              Próximamente publicaremos nuestros cursos.
            </p>
          )}

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {cursos.map((curso) => (
              <article
                key={curso.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition motion-safe:hover:-translate-y-1 hover:shadow-md"
              >
                {curso.image_url ? (
                  <img
                    src={curso.image_url}
                    alt={`Imagen del curso ${curso.title}`}
                    loading="lazy"
                    className="h-56 w-full bg-slate-100 object-contain"
                  />
                ) : (
                  <div className="flex h-40 items-center justify-center bg-fatec-suave font-semibold text-fatec-azul">
                    Formación FATEC
                  </div>
                )}

                <div className="flex flex-1 flex-col p-6">
                  <span className="self-start rounded-full bg-fatec-suave px-3 py-1 text-xs font-bold text-fatec-azul">
                    {curso.modality === "virtual"
                      ? "Virtual"
                      : "Presencial"}
                  </span>

                  <h2 className="mt-4 break-words text-xl font-bold text-fatec-azul">
                    {curso.title}
                  </h2>

                  <p className="mt-4 whitespace-pre-line break-words text-sm leading-relaxed text-fatec-gris">
                    {curso.description}
                  </p>

                  <p className="mt-4 font-bold text-fatec-cobre">
                    {curso.is_free
                      ? "Gratuito"
                      : `Inversión: ${inversion(
                          curso.investment_amount
                        )}`}
                  </p>

                  <dl className="mt-5 space-y-3 text-sm">
                    <div>
                      <dt className="font-semibold text-fatec-azul">
                        Inicio
                      </dt>
                      <dd className="text-fatec-gris">
                        {fecha(curso.start_date)}
                      </dd>
                    </div>

                    <div>
                      <dt className="font-semibold text-fatec-azul">
                        Finalización
                      </dt>
                      <dd className="text-fatec-gris">
                        {fecha(curso.end_date)}
                      </dd>
                    </div>

                    <div>
                      <dt className="font-semibold text-fatec-azul">
                        Horario
                      </dt>
                      <dd className="break-words text-fatec-gris">
                        {curso.schedule}
                      </dd>
                    </div>

                    {curso.remaining_capacity !== null && (
                      <div>
                        <dt className="font-semibold text-fatec-azul">
                          Cupos disponibles
                        </dt>
                        <dd className="text-fatec-gris">
                          {curso.remaining_capacity}
                        </dd>
                      </div>
                    )}
                  </dl>

                  <div className="mt-auto space-y-4 pt-6">
                    <div className="rounded-xl bg-fatec-suave p-4 text-sm text-fatec-azul">
                      <p className="font-semibold">
                        {curso.registration_message}
                      </p>

                      {curso.registration_start_date &&
                        curso.registration_end_date && (
                          <p className="mt-2">
                            Del{" "}
                            {fecha(
                              curso.registration_start_date
                            )}{" "}
                            al{" "}
                            {fecha(
                              curso.registration_end_date
                            )}
                            .
                          </p>
                        )}
                    </div>

                    {curso.can_register && (
                      <button
                        type="button"
                        disabled={
                          enviando || seleccionado !== null
                        }
                        onClick={(event) =>
                          abrir(curso, event.currentTarget)
                        }
                        className="w-full rounded-xl bg-fatec-azul px-5 py-3 font-semibold text-white disabled:opacity-50"
                      >
                        Inscribirme
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {meta.last_page > 1 && (
            <nav
              aria-label="Paginación de cursos"
              className="flex items-center justify-between"
            >
              <button
                type="button"
                disabled={
                  pagina <= 1 ||
                  seleccionado !== null ||
                  enviando
                }
                onClick={() =>
                  setPagina((actual) => actual - 1)
                }
                className="rounded-xl border px-4 py-2 text-fatec-azul disabled:opacity-40"
              >
                Anterior
              </button>

              <span>
                {pagina} / {meta.last_page}
              </span>

              <button
                type="button"
                disabled={
                  pagina >= meta.last_page ||
                  seleccionado !== null ||
                  enviando
                }
                onClick={() =>
                  setPagina((actual) => actual + 1)
                }
                className="rounded-xl border px-4 py-2 text-fatec-azul disabled:opacity-40"
              >
                Siguiente
              </button>
            </nav>
          )}
        </>
      )}

      {seleccionado && (
        <section className="mx-auto max-w-2xl rounded-2xl border bg-white p-6">
          <h2
            ref={tituloFormulario}
            tabIndex={-1}
            className="scroll-mt-6 text-2xl font-bold text-fatec-azul focus:outline-none"
          >
            Inscripción al curso
          </h2>

          <p className="mt-2 font-semibold text-fatec-cobre">
            {seleccionado.title}
          </p>

          <p className="mt-3 text-sm text-fatec-gris">
            Completa tus datos. No necesitas crear una cuenta.
          </p>

          {cursoActual && !cursoActual.is_free && (
            <section
              aria-label="Datos para el pago"
              className="mt-5 space-y-2 rounded-xl bg-fatec-suave p-5 text-fatec-azul"
            >
              <h3 className="font-bold">
                Datos para la transferencia
              </h3>

              <p>
                <strong>Inversión:</strong>{" "}
                {inversion(cursoActual.investment_amount)}
              </p>

              <p>
                <strong>Banco:</strong>{" "}
                {cursoActual.bank_name}
              </p>

              <p>
                <strong>Tipo de cuenta:</strong>{" "}
                {cursoActual.bank_account_type}
              </p>

              <p className="break-all">
                <strong>Número de cuenta:</strong>{" "}
                {cursoActual.bank_account_number}
              </p>

              <p>
                <strong>Titular:</strong>{" "}
                {cursoActual.bank_account_holder}
              </p>

              {cursoActual.payment_instructions && (
                <p className="whitespace-pre-wrap break-words">
                  {cursoActual.payment_instructions}
                </p>
              )}

              <p className="pt-2 text-sm">
                Adjunta tu comprobante para confirmar la
                inscripción. El pago será revisado por el
                administrador.
              </p>
            </section>
          )}

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-red-50 p-4 text-red-700"
            >
              {error}
            </p>
          )}

          {!confirmado &&
            !cargando &&
            !errorCarga &&
            !disponible && (
              <p className="mt-4 text-amber-800">
                {cursoActual?.registration_message ||
                  "Este curso ya no está disponible."}
              </p>
            )}

          <form
            onSubmit={enviar}
            className="mt-6 space-y-4"
          >
            <fieldset
              disabled={
                enviando || !disponible || confirmado
              }
              className="space-y-4"
            >
              {CAMPOS.map((campo) => (
                <div key={campo.nombre}>
                  <label
                    htmlFor={`inscripcion-${campo.nombre}`}
                    className="mb-2 block font-semibold text-fatec-azul"
                  >
                    {campo.titulo}
                  </label>

                  <input
                    id={`inscripcion-${campo.nombre}`}
                    name={campo.nombre}
                    type={campo.tipo}
                    value={datos[campo.nombre]}
                    required={campo.nombre !== "phone"}
                    maxLength={campo.max}
                    autoComplete={
                      campo.nombre === "phone"
                        ? "tel"
                        : campo.nombre === "church"
                          ? "off"
                          : campo.nombre
                    }
                    placeholder={
                      campo.nombre === "church"
                        ? "Si no perteneces a una iglesia, indícalo aquí"
                        : undefined
                    }
                    onChange={(event) => {
                      setDatos((actual) => ({
                        ...actual,
                        [campo.nombre]: event.target.value,
                      }));

                      setErrores((actual) => ({
                        ...actual,
                        [campo.nombre]: undefined,
                      }));

                      setError("");
                    }}
                    aria-invalid={Boolean(
                      errores[campo.nombre]
                    )}
                    aria-describedby={
                      errores[campo.nombre]
                        ? `error-${campo.nombre}`
                        : undefined
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 disabled:opacity-60"
                  />

                  {errores[campo.nombre] && (
                    <p
                      id={`error-${campo.nombre}`}
                      className="mt-1 text-sm text-red-700"
                    >
                      {errores[campo.nombre][0]}
                    </p>
                  )}
                </div>
              ))}

              {cursoActual && !cursoActual.is_free && (
                <div>
                  <label
                    htmlFor="inscripcion-comprobante"
                    className="mb-2 block font-semibold text-fatec-azul"
                  >
                    Comprobante de pago
                  </label>

                  <input
                    ref={inputComprobante}
                    id="inscripcion-comprobante"
                    type="file"
                    required
                    accept="image/jpeg,image/png,application/pdf"
                    onChange={seleccionarComprobante}
                    aria-invalid={Boolean(errores.receipt)}
                    aria-describedby="comprobante-ayuda"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3"
                  />

                  <p
                    id="comprobante-ayuda"
                    className="mt-2 text-sm text-fatec-gris"
                  >
                    JPG, PNG o PDF. Máximo 5 MB.
                  </p>

                  {comprobante && (
                    <p className="mt-2 text-sm text-emerald-800">
                      Archivo seleccionado:{" "}
                      {comprobante.name}.
                      {confirmado
                        ? " Comprobante enviado."
                        : " Se enviará al confirmar."}
                    </p>
                  )}

                  {errores.receipt && (
                    <p
                      role="alert"
                      className="mt-2 text-sm text-red-700"
                    >
                      {errores.receipt[0]}
                    </p>
                  )}
                </div>
              )}

              {!confirmado &&
                !cursoActual?.is_free &&
                !comprobante && (
                  <p className="text-sm text-fatec-gris">
                    Completa tus datos y adjunta el
                    comprobante para habilitar la
                    confirmación.
                  </p>
                )}
            </fieldset>

            {mensaje && (
              <p
                ref={mensajeExito}
                tabIndex={-1}
                role="status"
                className="scroll-mt-6 rounded-xl bg-emerald-50 p-4 text-emerald-800 focus:outline-none"
              >
                {mensaje}
              </p>
            )}

            {mostrarWhatsapp && enlaceGrupoValido && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <a
                  href={grupoVisible}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center rounded-xl bg-emerald-700 px-5 py-3 text-center font-semibold text-white hover:bg-emerald-800"
                >
                  Unirme al grupo de WhatsApp del curso
                </a>

                {!confirmado && (
                  <p className="mt-2 text-sm text-emerald-900">
                    Recuerda pulsar Confirmar inscripción
                    para enviar tus datos y el comprobante.
                  </p>
                )}
              </div>
            )}
            
                        <div className="flex flex-col gap-3">
              <button
                type="submit"
                disabled={!puedeConfirmar}
                className="w-full rounded-xl bg-fatec-azul px-5 py-3 font-semibold text-white transition hover:bg-fatec-azul/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {confirmado
                  ? "Inscripción registrada"
                  : enviando
                    ? "Registrando…"
                    : "Confirmar inscripción"}
              </button>

              <button
                type="button"
                disabled={enviando}
                onClick={cancelar}
                className="w-full rounded-xl border border-slate-300 px-5 py-3 font-semibold text-fatec-azul disabled:opacity-50"
              >
                {confirmado
                  ? "Cerrar formulario"
                  : "Cancelar"}
              </button>
            </div>
          </form>
        </section>
      )}
    </section>
  );
}