import { useEffect, useRef, useState } from "react";
import { solicitar } from "../../services/api";

export default function Profile() {
  const [perfil, setPerfil] = useState(null);
  const [biografia, setBiografia] = useState("");
  const [foto, setFoto] = useState(null);
  const [vistaPrevia, setVistaPrevia] = useState("");

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState("");
  const [error, setError] = useState("");
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [intento, setIntento] = useState(0);

  const inputFoto = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    let activo = true;

    async function cargarPerfil() {
      setCargando(true);
      setErrorCarga("");

      try {
        const respuesta = await solicitar("/escritor/perfil", {
          signal: controller.signal,
        });

        if (activo) {
          setPerfil(respuesta.data);
          setBiografia(respuesta.data.biography || "");
        }
      } catch (error) {
        if (activo && error.name !== "AbortError") {
          setErrorCarga(error.message);
        }
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargarPerfil();

    return () => {
      activo = false;
      controller.abort();
    };
  }, [intento]);

  useEffect(() => {
    if (!foto) {
      setVistaPrevia("");
      return;
    }

    const url = URL.createObjectURL(foto);
    setVistaPrevia(url);

    return () => URL.revokeObjectURL(url);
  }, [foto]);

  function seleccionarFoto(evento) {
    const archivo = evento.target.files?.[0];

    setMensaje("");
    setError("");
    setErrores((actual) => ({ ...actual, photo: undefined }));

    if (!archivo) {
      setFoto(null);
      return;
    }

    const tiposPermitidos = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!tiposPermitidos.includes(archivo.type)) {
      setErrores((actual) => ({
        ...actual,
        photo: ["Selecciona una fotografía JPG, PNG o WebP."],
      }));

      evento.target.value = "";
      setFoto(null);
      return;
    }

    if (archivo.size > 2 * 1024 * 1024) {
      setErrores((actual) => ({
        ...actual,
        photo: ["La fotografía no puede superar los 2 MB."],
      }));

      evento.target.value = "";
      setFoto(null);
      return;
    }

    setFoto(archivo);
  }

  function descartarFoto() {
    setFoto(null);
    setErrores((actual) => ({ ...actual, photo: undefined }));

    if (inputFoto.current) {
      inputFoto.current.value = "";
    }
  }

  async function guardar(evento) {
    evento.preventDefault();
    if (guardando) return;

    setGuardando(true);
    setError("");
    setErrores({});
    setMensaje("");

    const datos = new FormData();
    datos.append("biography", biografia);

    if (foto) {
      datos.append("photo", foto);
    }

    try {
      const respuesta = await solicitar("/escritor/perfil", {
        method: "POST",
        datos,
      });

      setPerfil(respuesta.data);
      setBiografia(respuesta.data.biography || "");
      descartarFoto();
      setMensaje(respuesta.message);
    } catch (error) {
      setError(
        error.status === 422
          ? "Revisa la información del perfil."
          : error.message
      );

      setErrores(error.errors || {});
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) {
    return (
      <p role="status" className="text-fatec-gris">
        Cargando perfil...
      </p>
    );
  }

  if (errorCarga) {
    return (
      <div className="rounded-xl bg-white p-6">
        <p role="alert" className="text-red-700">
          {errorCarga}
        </p>

        <button
          type="button"
          onClick={() => setIntento((valor) => valor + 1)}
          className="mt-4 font-semibold text-fatec-cobre underline"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const imagen = vistaPrevia || perfil.photo_url;

  return (
    <div className="rounded-2xl border border-fatec-gris/20 bg-white p-6 sm:p-8">
      <h2 className="text-2xl font-bold">Mi perfil</h2>

      <p className="mt-3 text-sm text-fatec-gris">
        Tu nombre, fotografía y biografía se utilizarán
        en la presentación pública de tus artículos.
        El correo permanecerá privado.
      </p>

      <form onSubmit={guardar} className="mt-8">
        <div className="grid items-start gap-8 md:grid-cols-[220px_minmax(0,1fr)]">
          <div>
            {imagen ? (
              <img
                src={imagen}
                alt={`Fotografía de ${perfil.name}`}
                className="h-40 w-40 rounded-full border border-fatec-gris/20 object-cover"
              />
            ) : (
              <div
                aria-label="Sin fotografía de perfil"
                className="flex h-40 w-40 items-center justify-center rounded-full bg-fatec-suave text-5xl font-bold text-fatec-azul"
              >
                {perfil.name.charAt(0).toUpperCase()}
              </div>
            )}

            <label
              htmlFor="writer-photo"
              className="mt-5 block text-sm font-semibold"
            >
              Fotografía
            </label>

            <input
              ref={inputFoto}
              id="writer-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={guardando}
              onChange={seleccionarFoto}
              aria-invalid={Boolean(errores.photo)}
              aria-describedby="photo-help photo-error"
              className="mt-3 block w-full text-xs text-fatec-gris file:mr-2 file:rounded-lg file:border-0 file:bg-fatec-suave file:px-3 file:py-2 file:text-fatec-azul"
            />

            <p
              id="photo-help"
              className="mt-3 text-xs leading-relaxed text-fatec-gris"
            >
              JPG, PNG o WebP. Máximo 2 MB y 4000 píxeles
              de ancho o alto. Preferiblemente cuadrada.
            </p>

            <p id="photo-error" className="mt-2 text-xs text-red-700">
              {errores.photo?.[0]}
            </p>

            {foto && (
              <button
                type="button"
                disabled={guardando}
                onClick={descartarFoto}
                className="mt-3 text-xs font-semibold text-fatec-cobre underline"
              >
                Descartar nueva fotografía
              </button>
            )}
          </div>

          <div className="min-w-0">
            <dl className="space-y-4">
              <div>
                <dt className="text-sm text-fatec-gris">
                  Nombre
                </dt>
                <dd className="break-words font-semibold">
                  {perfil.name}
                </dd>
              </div>

              <div>
                <dt className="text-sm text-fatec-gris">
                  Correo de acceso
                </dt>
                <dd className="break-words font-semibold">
                  {perfil.email}
                </dd>
              </div>
            </dl>

            <label
              htmlFor="writer-biography"
              className="mt-6 mb-2 block text-sm font-semibold"
            >
              Biografía
            </label>

            <textarea
              id="writer-biography"
              rows={7}
              maxLength={2000}
              disabled={guardando}
              value={biografia}
              onChange={(evento) => {
                setBiografia(evento.target.value);
                setMensaje("");
                setErrores((actual) => ({
                  ...actual,
                  biography: undefined,
                }));
              }}
              placeholder="Presenta tu formación, experiencia e intereses."
              aria-invalid={Boolean(errores.biography)}
              aria-describedby="biography-help biography-error"
              className="w-full rounded-lg border border-fatec-gris/30 p-4 outline-none focus:ring-2 focus:ring-fatec-azul/25"
            />

            <p
              id="biography-help"
              className="mt-2 text-xs text-fatec-gris"
            >
              {biografia.length} / 2000 caracteres
            </p>

            <p
              id="biography-error"
              className="mt-2 text-sm text-red-700"
            >
              {errores.biography?.[0]}
            </p>

            {error && (
              <p
                role="alert"
                className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            {mensaje && (
              <p
                role="status"
                className="mt-5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"
              >
                {mensaje}
              </p>
            )}

            <button
              type="submit"
              disabled={guardando}
              className="mt-6 rounded-lg bg-fatec-azul px-6 py-3 font-semibold text-white hover:bg-[#193547] disabled:opacity-60"
            >
              {guardando ? "Guardando..." : "Guardar perfil"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}