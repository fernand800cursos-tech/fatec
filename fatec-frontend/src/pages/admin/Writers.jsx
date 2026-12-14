import { useEffect, useRef, useState } from "react";
import FormField from "../../components/FormField";
import { solicitar } from "../../services/api";

const INICIAL = {
  name: "",
  email: "",
};

export default function Writers() {
  const [datos, setDatos] = useState({ ...INICIAL });
  const [editandoId, setEditandoId] = useState(null);
  const [usuarios, setUsuarios] = useState([]);

  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState("");
  const [pagina, setPagina] = useState(1);
  const [meta, setMeta] = useState({
    last_page: 1,
    total: 0,
  });

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [reenviandoId, setReenviandoId] = useState(null);
  const [eliminandoId, setEliminandoId] = useState(null);

  const [error, setError] = useState("");
  const [errorCarga, setErrorCarga] = useState("");
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [advertencia, setAdvertencia] = useState(false);
  const [intento, setIntento] = useState(0);

  const tituloFormulario = useRef(null);
  const accionEnCurso = useRef(false);

  const ocupado =
    guardando ||
    reenviandoId !== null ||
    eliminandoId !== null;

  const listadoBloqueado =
    ocupado || editandoId !== null;

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setErrorCarga("");

      const parametros = new URLSearchParams({
        page: String(pagina),
        search: filtro,
      });

      try {
        const respuesta = await solicitar(
          `/admin/writers?${parametros.toString()}`,
          {
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        setUsuarios(respuesta.data ?? []);
        setMeta(
          respuesta.meta ?? {
            last_page: 1,
            total: 0,
          },
        );
      } catch (err) {
        if (!controller.signal.aborted) {
          setErrorCarga(
            err.message || "No se pudieron cargar los escritores.",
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
  }, [pagina, filtro, intento]);

  useEffect(() => {
    if (editandoId === null) return;

    const elemento = tituloFormulario.current;

    if (!elemento) return;

    elemento.focus({ preventScroll: true });

    const reducirMovimiento = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    elemento.scrollIntoView({
      behavior: reducirMovimiento ? "auto" : "smooth",
      block: "start",
    });
  }, [editandoId]);

  function actualizar(evento) {
    const { name, value } = evento.target;

    setDatos((actual) => ({
      ...actual,
      [name]: value,
    }));

    setErrores((actual) => ({
      ...actual,
      [name]: undefined,
    }));

    setError("");
    setMensaje("");
  }

  function limpiarFormulario() {
    setDatos({ ...INICIAL });
    setEditandoId(null);
    setErrores({});
  }

  function editar(usuario) {
    if (listadoBloqueado || accionEnCurso.current) return;

    setDatos({
      name: usuario.name,
      email: usuario.email,
    });

    setEditandoId(usuario.id);
    setError("");
    setErrores({});
    setMensaje("");
    setAdvertencia(false);
  }

  function cancelarEdicion() {
    if (ocupado) return;

    limpiarFormulario();
    setError("");
    setMensaje("");
    setAdvertencia(false);
  }

  function actualizarListado(limpiarBusqueda = false) {
    if (limpiarBusqueda) {
      setBusqueda("");
      setFiltro("");
    }

    setPagina(1);
    setIntento((valor) => valor + 1);
  }

  async function guardar(evento) {
    evento.preventDefault();

    if (accionEnCurso.current) return;

    accionEnCurso.current = true;
    setGuardando(true);
    setError("");
    setErrores({});
    setMensaje("");
    setAdvertencia(false);

    const esEdicion = editandoId !== null;

    try {
      const respuesta = await solicitar(
        esEdicion
          ? `/admin/writers/${editandoId}`
          : "/admin/writers",
        {
          method: esEdicion ? "PUT" : "POST",
          datos: {
            name: datos.name.trim(),
            email: datos.email.trim().toLowerCase(),
          },
        },
      );

      limpiarFormulario();

      setMensaje(
        respuesta.message ||
          (esEdicion
            ? "Escritor actualizado correctamente."
            : "Escritor creado correctamente."),
      );

      setAdvertencia(
        !esEdicion && respuesta.invitation_sent === false,
      );

      actualizarListado(true);
    } catch (err) {
      setError(
        err.status === 422
          ? "Revisa los campos del formulario."
          : err.message || "No se pudieron guardar los datos.",
      );

      setErrores(err.errors ?? {});
    } finally {
      accionEnCurso.current = false;
      setGuardando(false);
    }
  }

  async function reenviar(usuario) {
    if (listadoBloqueado || accionEnCurso.current) return;

    const confirmado = window.confirm(
      `¿Enviar un nuevo enlace para establecer la contraseña a ${usuario.email}?`,
    );

    if (!confirmado) return;

    accionEnCurso.current = true;
    setReenviandoId(usuario.id);
    setError("");
    setMensaje("");
    setAdvertencia(false);

    try {
      const respuesta = await solicitar(
        `/admin/writers/${usuario.id}/invite`,
        {
          method: "POST",
        },
      );

      setMensaje(respuesta.message);
    } catch (err) {
      setError(
        err.message || "No se pudo reenviar la invitación.",
      );
    } finally {
      accionEnCurso.current = false;
      setReenviandoId(null);
    }
  }

  async function eliminar(usuario) {
    if (listadoBloqueado || accionEnCurso.current) return;

    const confirmado = window.confirm(
      `¿Eliminar la cuenta de "${usuario.name}"?\n\n` +
        `Correo: ${usuario.email}\n\n` +
        "Se eliminará su cuenta y fotografía, y perderá el acceso.\n" +
        "La eliminación estará bloqueada si tiene artículos.\n\n" +
        "Esta acción no se puede deshacer.",
    );

    if (!confirmado) return;

    accionEnCurso.current = true;
    setEliminandoId(usuario.id);
    setError("");
    setMensaje("");
    setAdvertencia(false);

    try {
      const respuesta = await solicitar(
        `/admin/writers/${usuario.id}`,
        {
          method: "DELETE",
        },
      );

      setMensaje(
        respuesta.message || "La cuenta se eliminó correctamente.",
      );

      actualizarListado();
    } catch (err) {
      setError(
        err.message || "No se pudo eliminar el escritor.",
      );
    } finally {
      accionEnCurso.current = false;
      setEliminandoId(null);
    }
  }

  function buscar(evento) {
    evento.preventDefault();

    if (listadoBloqueado || cargando) return;

    setPagina(1);
    setFiltro(busqueda.trim());
    setIntento((valor) => valor + 1);
  }

  return (
    <section>
      <span className="text-xs font-bold tracking-widest text-fatec-cobre">
        CUENTAS DE AUTORES
      </span>

      <h1 className="mt-3 text-3xl font-bold text-fatec-azul">
        Escritores
      </h1>

      <p className="mt-3 text-fatec-gris">
        Crea cuentas, corrige los datos de los escritores y
        administra sus invitaciones.
      </p>

      {mensaje && (
        <p
          role="status"
          className={`mt-6 rounded-lg p-4 text-sm ${
            advertencia
              ? "bg-amber-50 text-amber-900"
              : "bg-emerald-50 text-emerald-800"
          }`}
        >
          {mensaje}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="mt-8 grid items-start gap-8 xl:grid-cols-[340px_minmax(0,1fr)]">
        <div className="rounded-2xl border border-fatec-gris/20 bg-white p-6">
          <h2
            ref={tituloFormulario}
            tabIndex={-1}
            className="scroll-mt-6 text-xl font-bold text-fatec-azul focus:outline-none"
          >
            {editandoId !== null
              ? "Editar escritor"
              : "Nuevo escritor"}
          </h2>

          <form onSubmit={guardar} className="mt-6 space-y-5">
            <FormField
              id="writer-name"
              name="name"
              label="Nombre completo"
              type="text"
              required
              maxLength={120}
              disabled={ocupado}
              value={datos.name}
              onChange={actualizar}
              error={errores.name?.[0]}
            />

            <FormField
              id="writer-email"
              name="email"
              label="Correo electrónico"
              type="email"
              required
              maxLength={255}
              disabled={ocupado}
              value={datos.email}
              onChange={actualizar}
              error={errores.email?.[0]}
            />

            <p className="text-xs leading-relaxed text-fatec-gris">
              {editandoId !== null
                ? "La contraseña se conserva. Si cambias el correo, el escritor deberá iniciar sesión nuevamente y sus enlaces de invitación anteriores dejarán de ser válidos."
                : "El escritor elegirá su contraseña desde el enlace de invitación."}
            </p>

            <button
              type="submit"
              disabled={ocupado}
              className="w-full rounded-lg bg-fatec-azul px-5 py-3 font-semibold text-white disabled:opacity-60"
            >
              {guardando
                ? "Guardando…"
                : editandoId !== null
                  ? "Guardar cambios"
                  : "Crear e invitar"}
            </button>

            {editandoId !== null && (
              <button
                type="button"
                disabled={ocupado}
                onClick={cancelarEdicion}
                className="w-full rounded-lg border border-slate-300 px-5 py-3 font-semibold text-fatec-azul disabled:opacity-60"
              >
                Cancelar edición
              </button>
            )}
          </form>
        </div>

        <div className="min-w-0 rounded-2xl border border-fatec-gris/20 bg-white p-6">
          <h2 className="text-xl font-bold text-fatec-azul">
            Escritores registrados
          </h2>

          {editandoId !== null && (
            <p className="mt-4 rounded-lg bg-fatec-suave p-3 text-sm text-fatec-azul">
              Guarda los cambios o cancela la edición para
              continuar con las acciones del listado.
            </p>
          )}

          <form
            onSubmit={buscar}
            className="mt-5 flex flex-wrap gap-3"
          >
            <label htmlFor="writer-search" className="sr-only">
              Buscar por nombre o correo
            </label>

            <input
              id="writer-search"
              type="search"
              maxLength={120}
              placeholder="Nombre o correo"
              disabled={listadoBloqueado}
              value={busqueda}
              onChange={(evento) =>
                setBusqueda(evento.target.value)
              }
              className="min-w-0 flex-1 rounded-lg border border-fatec-gris/30 px-4 py-2 disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={listadoBloqueado || cargando}
              className="rounded-lg bg-fatec-suave px-4 py-2 font-semibold text-fatec-azul disabled:opacity-60"
            >
              Buscar
            </button>
          </form>

          {cargando ? (
            <p role="status" className="mt-6 text-fatec-gris">
              Cargando escritores…
            </p>
          ) : errorCarga ? (
            <div className="mt-6">
              <p role="alert" className="text-red-700">
                {errorCarga}
              </p>

              <button
                type="button"
                disabled={ocupado}
                onClick={() => setIntento((valor) => valor + 1)}
                className="mt-3 text-fatec-cobre underline disabled:opacity-60"
              >
                Reintentar
              </button>
            </div>
          ) : (
            <>
              <p className="mt-5 text-sm text-fatec-gris">
                Total: {meta.total}
              </p>

              {usuarios.length === 0 && (
                <p className="mt-5 rounded-lg bg-fatec-suave p-4 text-sm">
                  No hay escritores para mostrar.
                </p>
              )}

              <ul className="mt-5 space-y-4">
                {usuarios.map((usuario) => {
                  const cantidadArticulos = Number(
                    usuario.articles_count ?? 0,
                  );

                  return (
                    <li
                      key={usuario.id}
                      className={`rounded-xl border p-4 ${
                        editandoId === usuario.id
                          ? "border-fatec-azul bg-fatec-suave/40"
                          : "border-fatec-gris/20"
                      }`}
                    >
                      <h3 className="break-words font-semibold text-fatec-azul">
                        {usuario.name}
                      </h3>

                      <p className="mt-1 break-words text-sm text-fatec-gris">
                        {usuario.email}
                      </p>

                      <p className="mt-2 text-xs text-fatec-gris">
                        {cantidadArticulos}{" "}
                        {cantidadArticulos === 1
                          ? "artículo registrado"
                          : "artículos registrados"}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={listadoBloqueado}
                          onClick={() => editar(usuario)}
                          className="rounded-lg border border-fatec-azul px-4 py-2 text-sm font-semibold text-fatec-azul disabled:opacity-60"
                        >
                          {editandoId === usuario.id
                            ? "Editando"
                            : "Editar"}
                        </button>

                        <button
                          type="button"
                          disabled={listadoBloqueado}
                          onClick={() => reenviar(usuario)}
                          className="rounded-lg bg-fatec-suave px-4 py-2 text-sm font-semibold text-fatec-azul disabled:opacity-60"
                        >
                          {reenviandoId === usuario.id
                            ? "Procesando…"
                            : "Reenviar invitación"}
                        </button>

                        <button
                          type="button"
                          disabled={listadoBloqueado}
                          onClick={() => eliminar(usuario)}
                          className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-60"
                        >
                          {eliminandoId === usuario.id
                            ? "Eliminando…"
                            : "Eliminar"}
                        </button>
                      </div>

                      {cantidadArticulos > 0 && (
                        <p className="mt-3 text-xs text-amber-800">
                          Esta cuenta tiene artículos y está
                          protegida contra la eliminación.
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>

              {meta.last_page > 1 && (
                <nav
                  aria-label="Paginación de escritores"
                  className="mt-6 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    disabled={listadoBloqueado || pagina <= 1}
                    onClick={() => setPagina((valor) => valor - 1)}
                    className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
                  >
                    Anterior
                  </button>

                  <span className="text-sm">
                    {pagina} / {meta.last_page}
                  </span>

                  <button
                    type="button"
                    disabled={
                      listadoBloqueado ||
                      pagina >= meta.last_page
                    }
                    onClick={() => setPagina((valor) => valor + 1)}
                    className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
                  >
                    Siguiente
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}