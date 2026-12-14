import { useEffect, useRef, useState } from "react";
import { solicitar } from "../../services/api";

const INICIAL = { name: "", email: "", phone: "", church: "" };

const CAMPOS = [
  { nombre: "name", titulo: "Nombre completo", tipo: "text", max: 150 },
  { nombre: "email", titulo: "Correo electrónico", tipo: "email", max: 254 },
  { nombre: "phone", titulo: "Teléfono (opcional)", tipo: "tel", max: 30 },
  {
    nombre: "church",
    titulo: "Iglesia a la que pertenece",
    tipo: "text",
    max: 180,
  },
];

const BOTON =
  "rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-fatec-azul disabled:opacity-50";

function fecha(valor) {
  return new Intl.DateTimeFormat("es-EC", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Guayaquil",
  }).format(new Date(valor));
}

export default function Registrations() {
  const [inscripciones, setInscripciones] = useState([]);
  const [filtro, setFiltro] = useState(null);
  const [pagina, setPagina] = useState(1);
  const [meta, setMeta] = useState({ total: 0, last_page: 1 });
  const [intento, setIntento] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");

  const [editando, setEditando] = useState(null);
  const [datos, setDatos] = useState({ ...INICIAL });
  const [ocupado, setOcupado] = useState(false);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [comprobante, setComprobante] = useState(null);
  const comprobanteRef = useRef(null);

  useEffect(() => {
    if (!comprobante) return;
    comprobanteRef.current?.focus({ preventScroll: true });
    comprobanteRef.current?.scrollIntoView({
      block: "start",
      behavior: "smooth",
    });
    return () => URL.revokeObjectURL(comprobante.url);
  }, [comprobante]);

  const tituloFormulario = useRef(null);
  const accionEnCurso = useRef(false);
  const cursoId = filtro?.id ?? null;

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setErrorCarga("");

      const consulta = new URLSearchParams({ page: String(pagina) });
      if (cursoId !== null) consulta.set("course_id", String(cursoId));

      try {
        const respuesta = await solicitar(`/admin/inscripciones?${consulta}`, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setInscripciones(respuesta.data ?? []);
        setMeta(respuesta.meta ?? { total: 0, last_page: 1 });
      } catch (err) {
        if (!controller.signal.aborted) {
          setErrorCarga(
            err.message || "No se pudieron cargar las inscripciones.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setCargando(false);
      }
    }

    cargar();
    return () => controller.abort();
  }, [pagina, cursoId, intento]);

  useEffect(() => {
    if (!editando) return;

    tituloFormulario.current?.focus({ preventScroll: true });
    tituloFormulario.current?.scrollIntoView({ block: "start" });
  }, [editando]);

  function editar(inscripcion) {
    if (ocupado || editando) return;

    setEditando(inscripcion);
    setDatos({
      name: inscripcion.name,
      email: inscripcion.email,
      phone: inscripcion.phone ?? "",
      church: inscripcion.church ?? "",
    });
    setError("");
    setErrores({});
    setMensaje("");
  }

  function cancelar() {
    if (ocupado) return;

    setEditando(null);
    setDatos({ ...INICIAL });
    setErrores({});
    setError("");
  }

  async function guardar(event) {
    event.preventDefault();
    if (!editando || accionEnCurso.current) return;

    accionEnCurso.current = true;
    setOcupado(true);
    setError("");
    setErrores({});
    setMensaje("");

    try {
      const respuesta = await solicitar(`/admin/inscripciones/${editando.id}`, {
        method: "PUT",
        datos: {
          church: datos.church.trim(),
          name: datos.name.trim(),
          email: datos.email.trim().toLowerCase(),
          phone: datos.phone.trim() || null,
        },
      });

      setEditando(null);
      setDatos({ ...INICIAL });
      setMensaje(respuesta.message || "La inscripción se actualizó.");
      setIntento((actual) => actual + 1);
    } catch (err) {
      setError(err.message || "No se pudo actualizar la inscripción.");
      setErrores(err.errors ?? {});
    } finally {
      accionEnCurso.current = false;
      setOcupado(false);
    }
  }

  async function eliminar(inscripcion) {
    if (accionEnCurso.current || editando) return;

    const confirmado = window.confirm(
      `¿Eliminar la inscripción de "${inscripcion.name}" en "${
        inscripcion.course?.title ?? "este curso"
      }"?\n\nEl registro se eliminará y su cupo quedará disponible.`,
    );

    if (!confirmado) return;

    accionEnCurso.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");

    try {
      const respuesta = await solicitar(
        `/admin/inscripciones/${inscripcion.id}`,
        {
          method: "DELETE",
        },
      );

      setComprobante(null);
      setMensaje(respuesta.message || "La inscripción se eliminó.");
      setPagina(1);
      setIntento((actual) => actual + 1);
    } catch (err) {
      setError(err.message || "No se pudo eliminar la inscripción.");
    } finally {
      accionEnCurso.current = false;
      setOcupado(false);
    }
  }

  async function verComprobante(inscripcion) {
    if (accionEnCurso.current || editando) return;
    accionEnCurso.current = true;
    setOcupado(true);
    setError("");
    try {
      const archivo = await solicitar(
        `/admin/inscripciones/${inscripcion.id}/comprobante`,
        {
          respuestaComprobante: true,
        },
      );
      setComprobante({
        url: URL.createObjectURL(archivo),
        tipo: archivo.type,
        nombre: inscripcion.name,
      });
    } catch (err) {
      setError(err.message || "No se pudo abrir el comprobante.");
    } finally {
      accionEnCurso.current = false;
      setOcupado(false);
    }
  }

  async function revisarPago(inscripcion, estado) {
    if (accionEnCurso.current || editando) return;
    const etiquetas = {
      aprobado: "aprobado",
      rechazado: "rechazado",
      pendiente: "pendiente de revisión",
    };
    if (
      !window.confirm(
        `¿Marcar el pago de ${inscripcion.name} como ${etiquetas[estado]}? La inscripción conservará su cupo.`,
      )
    )
      return;
    accionEnCurso.current = true;
    setOcupado(true);
    setError("");
    setMensaje("");
    try {
      const respuesta = await solicitar(
        `/admin/inscripciones/${inscripcion.id}/pago`,
        {
          method: "PATCH",
          datos: { payment_status: estado },
        },
      );
      setMensaje(respuesta.message);
      setIntento((actual) => actual + 1);
    } catch (err) {
      setError(err.message || "No se pudo revisar el pago.");
    } finally {
      accionEnCurso.current = false;
      setOcupado(false);
    }
  }

  const controlesBloqueados = ocupado || cargando || editando !== null;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-fatec-azul">Inscripciones</h1>
        <p className="mt-2 text-fatec-gris">
          Consulta, corrige o elimina la inscripción de un participante.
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
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      {comprobante && (
        <section className="rounded-2xl border bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2
              ref={comprobanteRef}
              tabIndex={-1}
              className="scroll-mt-6 font-bold text-fatec-azul focus:outline-none"
            >
              Comprobante de {comprobante.nombre}
            </h2>
            <button
              type="button"
              className={BOTON}
              onClick={() => setComprobante(null)}
            >
              Cerrar comprobante
            </button>
          </div>
          {comprobante.tipo.startsWith("image/") ? (
            <img
              src={comprobante.url}
              alt={`Comprobante de ${comprobante.nombre}`}
              className="max-h-[650px] w-full object-contain"
            />
          ) : (
            <iframe
              src={comprobante.url}
              title={`Comprobante de ${comprobante.nombre}`}
              className="h-[600px] w-full border-0"
            />
          )}
          <a
            href={comprobante.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block font-semibold text-fatec-cobre underline"
          >
            Abrir comprobante en otra pestaña
          </a>
        </section>
      )}

      {editando && (
        <section className="rounded-2xl border bg-white p-6">
          <h2
            ref={tituloFormulario}
            tabIndex={-1}
            className="scroll-mt-6 text-xl font-bold text-fatec-azul focus:outline-none"
          >
            Editar inscripción
          </h2>

          <p className="mt-2 text-fatec-cobre">{editando.course?.title}</p>

          <form onSubmit={guardar} className="mt-5">
            <fieldset disabled={ocupado} className="space-y-4">
              {CAMPOS.map((campo) => (
                <div key={campo.nombre}>
                  <label
                    htmlFor={`editar-${campo.nombre}`}
                    className="mb-2 block font-semibold text-fatec-azul"
                  >
                    {campo.titulo}
                  </label>

                  <input
                    id={`editar-${campo.nombre}`}
                    type={campo.tipo}
                    value={datos[campo.nombre]}
                    required={campo.nombre !== "phone"}
                    maxLength={campo.max}
                    onChange={(event) => {
                      setDatos((actual) => ({
                        ...actual,
                        [campo.nombre]: event.target.value,
                      }));
                      setErrores((actual) => ({
                        ...actual,
                        [campo.nombre]: undefined,
                      }));
                    }}
                    aria-invalid={Boolean(errores[campo.nombre])}
                    aria-describedby={
                      errores[campo.nombre]
                        ? `editar-error-${campo.nombre}`
                        : undefined
                    }
                    className="w-full rounded-xl border border-slate-300 px-4 py-3"
                  />

                  {errores[campo.nombre] && (
                    <p
                      id={`editar-error-${campo.nombre}`}
                      className="mt-1 text-sm text-red-700"
                    >
                      {errores[campo.nombre][0]}
                    </p>
                  )}
                </div>
              ))}

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="rounded-xl bg-fatec-azul px-4 py-3 font-semibold text-white disabled:opacity-50"
                >
                  {ocupado ? "Guardando…" : "Guardar cambios"}
                </button>

                <button type="button" className={BOTON} onClick={cancelar}>
                  Cancelar
                </button>
              </div>
            </fieldset>
          </form>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-5">
        <div>
          <p className="font-semibold text-fatec-azul">
            {filtro?.title ?? "Todos los cursos"}
          </p>
          <p className="text-sm text-fatec-gris">{meta.total} inscripciones</p>
        </div>

        <div className="flex gap-2">
          {filtro && (
            <button
              type="button"
              className={BOTON}
              disabled={controlesBloqueados}
              onClick={() => {
                setFiltro(null);
                setPagina(1);
              }}
            >
              Ver todos
            </button>
          )}

          <button
            type="button"
            className={BOTON}
            disabled={controlesBloqueados}
            onClick={() => setIntento((actual) => actual + 1)}
          >
            Actualizar
          </button>
        </div>
      </div>

      {cargando ? (
        <p role="status">Cargando inscripciones…</p>
      ) : errorCarga ? (
        <div className="rounded-xl bg-red-50 p-4">
          <p role="alert" className="text-red-700">
            {errorCarga}
          </p>
          <button
            type="button"
            className={`${BOTON} mt-3`}
            disabled={ocupado}
            onClick={() => setIntento((actual) => actual + 1)}
          >
            Reintentar
          </button>
        </div>
      ) : inscripciones.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-fatec-gris">
          No hay inscripciones en esta selección.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border bg-white">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">
                Inscripciones a cursos de FATEC
              </caption>

              <thead className="bg-fatec-suave text-fatec-azul">
                <tr>
                  {[
                    "Participante",
                    "Iglesia",
                    "Correo",
                    "Teléfono",
                    "Curso",
                    "Pago",
                    "Fecha",
                    "Acciones",
                  ].map((titulo) => (
                    <th key={titulo} scope="col" className="px-4 py-4">
                      {titulo}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {inscripciones.map((inscripcion) => (
                  <tr key={inscripcion.id} className="align-top">
                    <td className="px-4 py-4 font-semibold text-fatec-azul">
                      {inscripcion.name}
                    </td>
                    <td className="px-4 py-4">
                      {inscripcion.church ||
                        "Sin registrar (inscripción anterior)"}
                    </td>
                    <td className="break-all px-4 py-4">{inscripcion.email}</td>
                    <td className="px-4 py-4">
                      {inscripcion.phone || "No registrado"}
                    </td>

                    <td className="px-4 py-4">
                      {inscripcion.course && (
                        <button
                          type="button"
                          disabled={controlesBloqueados}
                          className="text-left font-semibold text-fatec-cobre underline disabled:opacity-50"
                          onClick={() => {
                            setFiltro(inscripcion.course);
                            setPagina(1);
                          }}
                        >
                          {inscripcion.course.title}
                        </button>
                      )}
                    </td>

                    <td className="min-w-48 px-4 py-4">
                      <p className="font-semibold text-fatec-azul">
                        {{
                          no_aplica: "No aplica",
                          pendiente: "Pendiente de revisión",
                          aprobado: "Aprobado",
                          rechazado: "Rechazado",
                        }[inscripcion.payment_status] ?? "Sin registrar"}
                      </p>
                      {Number(inscripcion.investment_amount) > 0 && (
                        <p className="mt-1 text-fatec-gris">
                          Inversión al inscribirse:{" "}
                          {new Intl.NumberFormat("es-EC", {
                            style: "currency",
                            currency: "USD",
                          }).format(Number(inscripcion.investment_amount))}
                        </p>
                      )}
                      {inscripcion.has_receipt && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            className={BOTON}
                            disabled={controlesBloqueados}
                            onClick={() => verComprobante(inscripcion)}
                          >
                            Ver comprobante
                          </button>
                          {[
                            ["aprobado", "Aprobar"],
                            ["rechazado", "Rechazar"],
                            ["pendiente", "Volver a pendiente"],
                          ]
                            .filter(
                              ([estado]) =>
                                estado !== inscripcion.payment_status,
                            )
                            .map(([estado, texto]) => (
                              <button
                                key={estado}
                                type="button"
                                className={BOTON}
                                disabled={controlesBloqueados}
                                onClick={() => revisarPago(inscripcion, estado)}
                              >
                                {texto}
                              </button>
                            ))}
                        </div>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-4">
                      {fecha(inscripcion.created_at)}
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className={BOTON}
                          disabled={controlesBloqueados}
                          onClick={() => editar(inscripcion)}
                        >
                          Editar
                        </button>

                        <button
                          type="button"
                          className={`${BOTON} text-red-700`}
                          disabled={controlesBloqueados}
                          onClick={() => eliminar(inscripcion)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.last_page > 1 && (
            <nav
              aria-label="Paginación de inscripciones"
              className="flex items-center justify-between"
            >
              <button
                type="button"
                className={BOTON}
                disabled={pagina <= 1 || controlesBloqueados}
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
                disabled={pagina >= meta.last_page || controlesBloqueados}
                onClick={() => setPagina((actual) => actual + 1)}
              >
                Siguiente
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
