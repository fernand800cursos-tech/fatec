import { useEffect, useRef, useState } from "react";
import { solicitar } from "../../services/api";

const campos = [
  { nombre: "name", etiqueta: "Nombre de la organización", max: 180 },
  { nombre: "about", etiqueta: "Presentación e historia", filas: 6, max: 10000 },
  { nombre: "mission", etiqueta: "Misión", filas: 3, max: 3000 },
  { nombre: "vision", etiqueta: "Visión", filas: 3, max: 3000 },
  { nombre: "email", etiqueta: "Correo electrónico", tipo: "email", max: 254 },
  { nombre: "phone", etiqueta: "Teléfono", tipo: "tel", max: 40 },
  {
    nombre: "whatsapp",
    etiqueta: "WhatsApp",
    tipo: "tel",
    max: 30,
    ayuda: "Incluye el código de país. Ejemplo para Ecuador: +593 99 123 4567.",
  },
  { nombre: "address", etiqueta: "Dirección", max: 500 },
  { nombre: "office_hours", etiqueta: "Horario de atención", max: 255 },
];

function prepararFormulario(datos) {
  return Object.fromEntries(
    campos.map(({ nombre }) => [nombre, datos[nombre] ?? ""])
  );
}

const estiloCampo =
  "mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-fatec-azul focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fatec-azul";

export default function OrganizationSettings() {
  const [datos, setDatos] = useState(null);
  const [intento, setIntento] = useState(0);
  const [errorCarga, setErrorCarga] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState("");
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");
  const bloqueo = useRef(false);

  useEffect(() => {
    const controlador = new AbortController();

    solicitar("/admin/informacion", { signal: controlador.signal })
      .then((respuesta) => {
        if (!controlador.signal.aborted) {
          setDatos(prepararFormulario(respuesta.data));
        }
      })
      .catch((error) => {
        if (!controlador.signal.aborted) {
          setErrorCarga(error.message || "No se pudo cargar la información.");
        }
      });

    return () => controlador.abort();
  }, [intento]);

  function cambiar(evento) {
    const { name, value } = evento.target;

    setDatos((actual) => ({ ...actual, [name]: value }));
    setErrores((actual) => ({ ...actual, [name]: undefined }));
    setMensaje("");
  }

  async function guardar(evento) {
    evento.preventDefault();
    if (!datos || bloqueo.current) return;

    bloqueo.current = true;
    setGuardando(true);
    setErrorGuardado("");
    setErrores({});
    setMensaje("");

    try {
      const respuesta = await solicitar("/admin/informacion", {
        method: "PUT",
        datos: Object.fromEntries(
          campos.map(({ nombre }) => [
            nombre,
            datos[nombre].trim() || null,
          ])
        ),
      });

      setDatos(prepararFormulario(respuesta.data));
      setMensaje(respuesta.message || "Información guardada correctamente.");
    } catch (error) {
      setErrores(error.errors ?? {});
      setErrorGuardado(error.message || "No se pudieron guardar los cambios.");
    } finally {
      bloqueo.current = false;
      setGuardando(false);
    }
  }

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-fatec-azul">
          Información institucional
        </h1>
        <p className="mt-2 text-fatec-gris">
          Edita el contenido de Acerca de y los datos públicos de Contacto.
        </p>
      </header>

      {errorCarga ? (
        <div className="rounded-xl bg-red-50 p-4">
          <p role="alert" className="text-red-800">{errorCarga}</p>
          <button
            type="button"
            className="mt-3 font-semibold text-fatec-azul underline"
            onClick={() => {
              setErrorCarga("");
              setIntento((actual) => actual + 1);
            }}
          >
            Reintentar
          </button>
        </div>
      ) : !datos ? (
        <p role="status">Cargando información…</p>
      ) : (
        <form
          onSubmit={guardar}
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8"
        >
          <fieldset disabled={guardando} className="grid gap-5 sm:grid-cols-2">
            <legend className="mb-5 font-semibold text-fatec-azul">
              Datos de FATEC
            </legend>

            {campos.map(({ nombre, etiqueta, tipo, filas, max, ayuda }) => {
              const id = `institucion-${nombre}`;
              const error = errores[nombre]?.[0];
              const props = {
                id,
                name: nombre,
                value: datos[nombre],
                onChange: cambiar,
                maxLength: max,
                required: nombre === "name",
                className: estiloCampo,
                "aria-invalid": Boolean(error),
                "aria-describedby": [
                  ayuda ? `${id}-ayuda` : "",
                  error ? `${id}-error` : "",
                ].filter(Boolean).join(" ") || undefined,
              };

              return (
                <div
                  key={nombre}
                  className={filas || nombre === "name" ? "sm:col-span-2" : ""}
                >
                  <label htmlFor={id} className="font-semibold text-fatec-azul">
                    {etiqueta}
                  </label>

                  {filas ? (
                    <textarea {...props} rows={filas} />
                  ) : (
                    <input {...props} type={tipo || "text"} />
                  )}

                  {ayuda && (
                    <p id={`${id}-ayuda`} className="mt-1 text-sm text-fatec-gris">
                      {ayuda}
                    </p>
                  )}

                  {error && (
                    <p id={`${id}-error`} className="mt-1 text-sm text-red-800">
                      {error}
                    </p>
                  )}
                </div>
              );
            })}

            <button
              type="submit"
              className="justify-self-start rounded-xl bg-fatec-azul px-5 py-3 font-semibold text-white disabled:opacity-50 sm:col-span-2"
            >
              {guardando ? "Guardando…" : "Guardar cambios"}
            </button>
          </fieldset>

          {mensaje && (
            <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-4 text-emerald-800">
              {mensaje}
            </p>
          )}
          {errorGuardado && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-red-800">
              {errorGuardado}
            </p>
          )}
        </form>
      )}
    </section>
  );
}