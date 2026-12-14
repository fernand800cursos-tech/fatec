import { useEffect, useRef, useState } from "react";
import { solicitar } from "../../services/api";

function fechaLegible(valor) {
  if (!valor) return "________________";

  return new Intl.DateTimeFormat("es-EC", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${valor}T12:00:00`));
}

export default function AttendanceReport() {
  const [cursos, setCursos] = useState([]);
  const [cursoId, setCursoId] = useState("");
  const [fechaSesion, setFechaSesion] = useState("");
  const [docente, setDocente] = useState("");

  const [reporte, setReporte] = useState(null);
  const [cargandoCursos, setCargandoCursos] = useState(true);
  const [generando, setGenerando] = useState(false);
  const [errorCursos, setErrorCursos] = useState("");
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  const tituloReporte = useRef(null);
  const accionEnCurso = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function cargarCursos() {
      setCargandoCursos(true);
      setErrorCursos("");

      try {
        const respuesta = await solicitar("/admin/asistencia/cursos", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setCursos(respuesta.data ?? []);
      } catch (err) {
        if (!controller.signal.aborted) {
          setErrorCursos(err.message || "No se pudieron cargar los cursos.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargandoCursos(false);
        }
      }
    }

    cargarCursos();

    return () => controller.abort();
  }, [intento]);

  useEffect(() => {
    if (!reporte) return;

    tituloReporte.current?.focus({ preventScroll: true });
    tituloReporte.current?.scrollIntoView({ block: "start" });
  }, [reporte]);

  async function generar(event) {
    event.preventDefault();

    if (!cursoId || accionEnCurso.current) return;

    accionEnCurso.current = true;
    setGenerando(true);
    setError("");
    setReporte(null);

    try {
      const respuesta = await solicitar(`/admin/asistencia/${cursoId}`);
      setReporte(respuesta.data);
    } catch (err) {
      setError(err.message || "No se pudo generar el reporte de asistencia.");
    } finally {
      accionEnCurso.current = false;
      setGenerando(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-fatec-azul">
          Reportes de asistencia
        </h1>

        <p className="mt-2 text-fatec-gris">
          Genera el listado completo de participantes de un curso para pasar
          asistencia.
        </p>
      </header>

      {errorCursos && (
        <div className="rounded-xl bg-red-50 p-4">
          <p role="alert" className="text-red-700">
            {errorCursos}
          </p>

          <button
            type="button"
            onClick={() => setIntento((actual) => actual + 1)}
            className="mt-3 font-semibold text-fatec-azul underline"
          >
            Reintentar
          </button>
        </div>
      )}

      <form
        onSubmit={generar}
        className="space-y-5 rounded-2xl border bg-white p-6"
      >
        <fieldset
          disabled={generando || cargandoCursos || Boolean(errorCursos)}
          className="space-y-5"
        >
          <div>
            <label
              htmlFor="reporte-curso"
              className="mb-2 block font-semibold text-fatec-azul"
            >
              Curso
            </label>

            <select
              id="reporte-curso"
              value={cursoId}
              required
              onChange={(event) => {
                setCursoId(event.target.value);
                setReporte(null);
                setError("");
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-fatec-azul"
            >
              <option value="">
                {cargandoCursos ? "Cargando cursos…" : "Selecciona un curso"}
              </option>

              {cursos.map((curso) => (
                <option key={curso.id} value={curso.id}>
                  {curso.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reporte-fecha"
                className="mb-2 block font-semibold text-fatec-azul"
              >
                Fecha de la sesión (opcional)
              </label>

              <input
                id="reporte-fecha"
                type="date"
                value={fechaSesion}
                onChange={(event) => setFechaSesion(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3"
              />
            </div>

            <div>
              <label
                htmlFor="reporte-docente"
                className="mb-2 block font-semibold text-fatec-azul"
              >
                Docente (opcional)
              </label>

              <input
                id="reporte-docente"
                type="text"
                value={docente}
                maxLength={150}
                onChange={(event) => setDocente(event.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-3"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={cursos.length === 0}
            className="rounded-xl bg-fatec-azul px-5 py-3 font-semibold text-white disabled:opacity-50"
          >
            {generando ? "Generando…" : "Generar listado"}
          </button>
        </fieldset>

        {!cargandoCursos && !errorCursos && cursos.length === 0 && (
          <p className="text-sm text-fatec-gris">
            Todavía no hay cursos registrados.
          </p>
        )}
      </form>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      {reporte && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-fatec-gris">
              {reporte.total} participantes. El listado incluye todas las
              inscripciones del curso.
            </p>

            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl bg-fatec-azul px-5 py-3 font-semibold text-white"
            >
              Imprimir / Guardar PDF
            </button>
          </div>

          <style>{`
            @media print {
              @page {
                size: A4 portrait;
                margin: 15mm;
              }

              body * {
                visibility: hidden !important;
              }

              #fatec-attendance,
              #fatec-attendance * {
                visibility: visible !important;
              }

              #fatec-attendance {
                position: absolute !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                max-width: none !important;
                margin: 0 !important;
                padding: 0 !important;
                border: 0 !important;
                box-shadow: none !important;
                background: white !important;
                color: black !important;
                font-size: 11pt !important;
              }

              #fatec-attendance .attendance-table-wrapper {
                overflow: visible !important;
              }

              #fatec-attendance table {
                width: 100% !important;
                table-layout: fixed;
              }

              #fatec-attendance thead {
                display: table-header-group;
              }

              #fatec-attendance tr {
                break-inside: avoid;
                page-break-inside: avoid;
              }

              #fatec-attendance th,
              #fatec-attendance td {
                border: 1px solid #555 !important;
              }

              #fatec-attendance h2 {
                color: black !important;
              }
            }
          `}</style>

          <section
            id="fatec-attendance"
            className="rounded-2xl border bg-white p-6 text-slate-900"
          >
            <header className="border-b border-slate-300 pb-5">
              <p className="text-lg font-bold">FATEC</p>
              <p className="text-sm">Faro Teológico en Contexto</p>

              <h2
                ref={tituloReporte}
                tabIndex={-1}
                className="mt-4 scroll-mt-6 text-2xl font-bold focus:outline-none"
              >
                Lista de asistencia
              </h2>

              <p className="mt-3 break-words">
                <strong>Curso:</strong> {reporte.course.title}
              </p>

              <p className="mt-2">
                <strong>Modalidad:</strong>{" "}
                {reporte.course.modality === "virtual"
                  ? "Virtual"
                  : "Presencial"}
              </p>

              <p className="mt-2 break-words">
                <strong>Horario:</strong> {reporte.course.schedule}
              </p>

              <p className="mt-2">
                <strong>Período del curso:</strong>{" "}
                {fechaLegible(reporte.course.start_date)} —{" "}
                {fechaLegible(reporte.course.end_date)}
              </p>

              <p className="mt-2">
                <strong>Fecha de la sesión:</strong> {fechaLegible(fechaSesion)}
              </p>

              <p className="mt-2 break-words">
                <strong>Docente:</strong>{" "}
                {docente.trim() || "________________________________"}
              </p>

              <p className="mt-2">
                <strong>Total de inscritos:</strong> {reporte.total}
              </p>
            </header>

            <div className="attendance-table-wrapper mt-6 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <colgroup>
                  <col style={{ width: "7%" }} />
                  <col style={{ width: "26%" }} />
                  <col style={{ width: "22%" }} />
                  <col style={{ width: "12%" }} />
                  <col style={{ width: "16%" }} />
                  <col style={{ width: "17%" }} />
                </colgroup>

                <thead>
                  <tr>
                    {[
                      "N.º",
                      "Participante",
                      "Iglesia",
                      "Asistencia",
                      "Firma",
                      "Observaciones",
                    ].map((titulo) => (
                      <th
                        key={titulo}
                        scope="col"
                        className="border border-slate-400 px-2 py-3"
                      >
                        {titulo}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {reporte.participants.map((participante, indice) => (
                    <tr key={participante.id}>
                      <td className="border border-slate-400 px-2 py-4">
                        {indice + 1}
                      </td>
                      <td className="break-words border border-slate-400 px-2 py-4">
                        {participante.name}
                      </td>
                      <td className="break-words border border-slate-400 px-2 py-4">
                        {participante.church || "Sin registrar"}
                      </td>
                      <td className="border border-slate-400 px-2 py-4">
                        &nbsp;
                      </td>
                      <td className="border border-slate-400 px-2 py-4">
                        &nbsp;
                      </td>
                      <td className="border border-slate-400 px-2 py-4">
                        &nbsp;
                      </td>
                    </tr>
                  ))}

                  {reporte.participants.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="border border-slate-400 p-5 text-center"
                      >
                        Este curso todavía no tiene participantes inscritos.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="mt-8 text-sm">
              Firma del docente: ________________________________
            </p>
          </section>
        </>
      )}
    </div>
  );
}
