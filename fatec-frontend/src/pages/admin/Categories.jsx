import { useEffect, useState } from "react";
import { solicitar } from "../../services/api";

const formularioInicial = {
  name: "",
  description: "",
};

export default function Categories() {
  const [categorias, setCategorias] = useState([]);
  const [formulario, setFormulario] = useState(formularioInicial);
  const [editandoId, setEditandoId] = useState(null);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [eliminandoId, setEliminandoId] = useState(null);

  const [errorCarga, setErrorCarga] = useState("");
  const [error, setError] = useState("");
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [intento, setIntento] = useState(0);

  const ocupado = guardando || eliminandoId !== null;

  useEffect(() => {
    const controller = new AbortController();
    let activo = true;

    async function cargarCategorias() {
      setCargando(true);
      setErrorCarga("");

      try {
        const respuesta = await solicitar("/admin/categories", {
          signal: controller.signal,
        });

        if (activo) {
          setCategorias(respuesta.data);
        }
      } catch (error) {
        if (!activo || error.name === "AbortError") return;

        setErrorCarga(error.message);
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    cargarCategorias();

    return () => {
      activo = false;
      controller.abort();
    };
  }, [intento]);

  function actualizar(evento) {
    const { name, value } = evento.target;

    setFormulario((actual) => ({
      ...actual,
      [name]: value,
    }));

    setErrores((actuales) => ({
      ...actuales,
      [name]: undefined,
    }));

    setError("");
    setMensaje("");
  }

  function limpiarFormulario() {
    setFormulario(formularioInicial);
    setEditandoId(null);
    setErrores({});
    setError("");
  }

  function editar(categoria) {
    setEditandoId(categoria.id);

    setFormulario({
      name: categoria.name,
      description: categoria.description || "",
    });

    setErrores({});
    setError("");
    setMensaje("");

    document.getElementById("category-name")?.focus();
  }

  async function guardar(evento) {
    evento.preventDefault();

    if (ocupado) return;

    setGuardando(true);
    setError("");
    setErrores({});
    setMensaje("");

    try {
      const ruta = editandoId
        ? `/admin/categories/${editandoId}`
        : "/admin/categories";

      const respuesta = await solicitar(ruta, {
        method: editandoId ? "PUT" : "POST",
        datos: {
          name: formulario.name.trim(),
          description: formulario.description.trim() || null,
        },
      });

      setCategorias((actuales) => {
        const nuevas = editandoId
          ? actuales.map((categoria) =>
              categoria.id === editandoId
                ? respuesta.data
                : categoria
            )
          : [...actuales, respuesta.data];

        return nuevas.sort((a, b) =>
          a.name.localeCompare(b.name, "es")
        );
      });

      limpiarFormulario();
      setMensaje(respuesta.message);
    } catch (error) {
      setError(
        error.status === 422
          ? "Revisa los campos del formulario."
          : error.message
      );

      setErrores(error.errors || {});
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(categoria) {
    if (ocupado) return;

    const confirmado = window.confirm(
      `¿Deseas eliminar la categoría "${categoria.name}"?`
    );

    if (!confirmado) return;

    setEliminandoId(categoria.id);
    setError("");
    setMensaje("");

    try {
      const respuesta = await solicitar(
        `/admin/categories/${categoria.id}`,
        { method: "DELETE" }
      );

      setCategorias((actuales) =>
        actuales.filter((elemento) => elemento.id !== categoria.id)
      );

      if (editandoId === categoria.id) {
        limpiarFormulario();
      }

      setMensaje(respuesta.message);
    } catch (error) {
      setError(error.message);
    } finally {
      setEliminandoId(null);
    }
  }

  const estiloCampo =
    "w-full rounded-lg border bg-white px-4 py-3 text-fatec-azul outline-none focus:ring-2 focus:ring-fatec-azul/25 disabled:opacity-60";

  return (
    <section>
      <span className="text-xs font-bold tracking-widest text-fatec-cobre">
        ORGANIZACIÓN DE ARTÍCULOS
      </span>

      <h1 className="mt-3 text-3xl font-bold">
        Categorías
      </h1>

      <p className="mt-3 text-fatec-gris">
        Define los temas que los escritores podrán seleccionar
        para sus publicaciones.
      </p>

      {mensaje && (
        <p
          role="status"
          className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          {mensaje}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="mt-8 grid items-start gap-8 xl:grid-cols-[340px_minmax(0,1fr)]">
        <div className="rounded-2xl border border-fatec-gris/20 bg-white p-6">
          <h2 className="text-xl font-bold">
            {editandoId ? "Editar categoría" : "Nueva categoría"}
          </h2>

          <form onSubmit={guardar} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="category-name"
                className="mb-2 block text-sm font-semibold"
              >
                Nombre
              </label>

              <input
                id="category-name"
                name="name"
                type="text"
                required
                maxLength={100}
                disabled={ocupado}
                value={formulario.name}
                onChange={actualizar}
                placeholder="Ej. Estudios bíblicos"
                aria-invalid={Boolean(errores.name)}
                aria-describedby={
                  errores.name ? "category-name-error" : undefined
                }
                className={`${estiloCampo} ${
                  errores.name
                    ? "border-red-500"
                    : "border-fatec-gris/30"
                }`}
              />

              {errores.name && (
                <p
                  id="category-name-error"
                  className="mt-2 text-sm text-red-700"
                >
                  {errores.name[0]}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="category-description"
                className="mb-2 block text-sm font-semibold"
              >
                Descripción opcional
              </label>

              <textarea
                id="category-description"
                name="description"
                rows={4}
                maxLength={1000}
                disabled={ocupado}
                value={formulario.description}
                onChange={actualizar}
                placeholder="Describe qué artículos pertenecen a esta categoría."
                aria-invalid={Boolean(errores.description)}
                aria-describedby={
                  errores.description
                    ? "category-description-error"
                    : undefined
                }
                className={`${estiloCampo} resize-y ${
                  errores.description
                    ? "border-red-500"
                    : "border-fatec-gris/30"
                }`}
              />

              {errores.description && (
                <p
                  id="category-description-error"
                  className="mt-2 text-sm text-red-700"
                >
                  {errores.description[0]}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={ocupado || cargando || Boolean(errorCarga)}
              className="w-full rounded-lg bg-fatec-azul px-5 py-3 font-semibold text-white hover:bg-[#193547] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {guardando
                ? "Guardando..."
                : editandoId
                  ? "Guardar cambios"
                  : "Crear categoría"}
            </button>

            {editandoId && (
              <button
                type="button"
                disabled={ocupado}
                onClick={() => {
                  limpiarFormulario();
                  setMensaje("");
                }}
                className="w-full rounded-lg border border-fatec-gris/30 px-5 py-3 text-sm hover:bg-fatec-suave disabled:opacity-60"
              >
                Cancelar edición
              </button>
            )}
          </form>
        </div>

        <div className="min-w-0 rounded-2xl border border-fatec-gris/20 bg-white p-6">
          <h2 className="text-xl font-bold">
            Categorías registradas
          </h2>

          {cargando ? (
            <p role="status" className="mt-6 text-fatec-gris">
              Cargando categorías...
            </p>
          ) : errorCarga ? (
            <div className="mt-6">
              <p role="alert" className="text-sm text-red-700">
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
          ) : categorias.length === 0 ? (
            <p className="mt-6 rounded-lg bg-fatec-suave p-5 text-sm text-fatec-gris">
              Todavía no hay categorías. Crea la primera
              utilizando el formulario.
            </p>
          ) : (
            <>
              <p className="mt-2 text-sm text-fatec-gris">
                Total: {categorias.length}
              </p>

              <ul className="mt-6 space-y-4">
                {categorias.map((categoria) => (
                  <li
                    key={categoria.id}
                    className="rounded-xl border border-fatec-gris/20 p-4"
                  >
                    <h3 className="break-words font-semibold">
                      {categoria.name}
                    </h3>

                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-fatec-gris">
                      {categoria.description || "Sin descripción."}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => editar(categoria)}
                        aria-label={`Editar ${categoria.name}`}
                        className="rounded-lg bg-fatec-suave px-4 py-2 text-sm font-semibold hover:bg-fatec-azul/15 disabled:opacity-60"
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => eliminar(categoria)}
                        aria-label={`Eliminar ${categoria.name}`}
                        className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                      >
                        {eliminandoId === categoria.id
                          ? "Eliminando..."
                          : "Eliminar"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}