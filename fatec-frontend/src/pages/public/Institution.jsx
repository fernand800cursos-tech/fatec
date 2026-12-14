import { useEffect, useState } from "react";
import { solicitar } from "../../services/api";

function PaginaInstitucional({ titulo, children }) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();

    solicitar("/informacion", { signal: controlador.signal })
      .then((respuesta) => {
        if (!controlador.signal.aborted) {
          setDatos(respuesta.data);
        }
      })
      .catch((fallo) => {
        if (!controlador.signal.aborted) {
          setError(fallo.message || "No se pudo cargar la información.");
        }
      });

    return () => controlador.abort();
  }, [intento]);

  return (
    <section className="mx-auto max-w-5xl space-y-6 px-4 py-12 sm:px-6">
      <header>
        <p className="font-semibold text-fatec-cobre">
          {datos?.name || "FATEC"}
        </p>
        <h1 className="mt-2 text-4xl font-bold text-fatec-azul">{titulo}</h1>
      </header>

      {error ? (
        <div className="rounded-xl bg-red-50 p-4">
          <p role="alert" className="text-red-800">{error}</p>
          <button
            type="button"
            className="mt-3 font-semibold text-fatec-azul underline"
            onClick={() => {
              setError("");
              setIntento((actual) => actual + 1);
            }}
          >
            Reintentar
          </button>
        </div>
      ) : !datos ? (
        <p role="status">Cargando información…</p>
      ) : (
        children(datos)
      )}
    </section>
  );
}

const tarjeta =
  "rounded-2xl border border-slate-200 bg-white p-6 shadow-sm";

export function About() {
  return (
    <PaginaInstitucional titulo="Acerca de FATEC">
      {(datos) => {
        const bloques = [
          ["Quiénes somos", datos.about],
          ["Misión", datos.mission],
          ["Visión", datos.vision],
        ].filter(([, texto]) => texto?.trim());

        if (!bloques.length) {
          return <p className={tarjeta}>Pronto compartiremos nuestra historia.</p>;
        }

        return (
          <div className="grid gap-5 sm:grid-cols-2">
            {bloques.map(([titulo, texto]) => (
              <section
                key={titulo}
                className={`${tarjeta} ${titulo === "Quiénes somos" ? "sm:col-span-2" : ""}`}
              >
                <h2 className="text-xl font-bold text-fatec-azul">{titulo}</h2>
                <p className="mt-3 whitespace-pre-wrap break-words leading-relaxed text-fatec-gris">
                  {texto}
                </p>
              </section>
            ))}
          </div>
        );
      }}
    </PaginaInstitucional>
  );
}

export function Contact() {
  return (
    <PaginaInstitucional titulo="Contacto">
      {(datos) => {
        const telefono = datos.phone?.trim();
        const numeroMarcable = telefono?.replace(/[^\d+]/g, "");
        const enlaceTelefono =
          telefono &&
          /^[+\d\s().-]+$/.test(telefono) &&
          /^\+?\d{5,15}$/.test(numeroMarcable)
            ? `tel:${numeroMarcable}`
            : null;

        const enlaceWhatsapp = /^https:\/\/wa\.me\/[1-9]\d{7,14}$/.test(
          datos.whatsapp_url ?? ""
        ) ? datos.whatsapp_url : null;

        const elementos = [
          {
            titulo: "Correo electrónico",
            texto: datos.email,
            href: datos.email ? `mailto:${encodeURIComponent(datos.email).replace(/%40/g, "@")}` : null,
          },
          { titulo: "Teléfono", texto: telefono, href: enlaceTelefono },
          {
            titulo: "WhatsApp",
            texto: enlaceWhatsapp ? "Escribir por WhatsApp" : datos.whatsapp,
            href: enlaceWhatsapp,
            externo: true,
          },
          { titulo: "Dirección", texto: datos.address },
          { titulo: "Horario de atención", texto: datos.office_hours },
        ].filter(({ texto }) => texto?.trim());

        if (!elementos.length) {
          return <p className={tarjeta}>Pronto publicaremos nuestros datos de contacto.</p>;
        }

        return (
          <dl className="grid gap-5 sm:grid-cols-2">
            {elementos.map(({ titulo, texto, href, externo }) => (
              <div key={titulo} className={tarjeta}>
                <dt className="text-lg font-bold text-fatec-azul">{titulo}</dt>
                <dd className="mt-2 whitespace-pre-wrap break-words text-fatec-gris">
                  {href ? (
                    <a
                      href={href}
                      target={externo ? "_blank" : undefined}
                      rel={externo ? "noopener noreferrer" : undefined}
                      className="font-semibold text-fatec-azul underline underline-offset-4"
                    >
                      {texto}
                    </a>
                  ) : texto}
                </dd>
              </div>
            ))}
          </dl>
        );
      }}
    </PaginaInstitucional>
  );
}