import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { solicitar } from "../../services/api";

export default function Articles() {
  const [parametros, setParametros] = useSearchParams();

  const busquedaActual = parametros.get("q") ?? "";
  const categoriaActual = parametros.get("category_id") ?? "";

  const numeroPagina = Number(parametros.get("page") ?? 1);
  const pagina =
    Number.isSafeInteger(numeroPagina) && numeroPagina > 0
      ? numeroPagina
      : 1;

  const [busqueda, setBusqueda] = useState(busquedaActual);
  const [categoria, setCategoria] = useState(categoriaActual);

  const [categorias, setCategorias] = useState([]);
  const [articulos, setArticulos] = useState([]);

  const [meta, setMeta] = useState({
    total: 0,
    last_page: 1,
  });

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [errorCategorias, setErrorCategorias] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    setBusqueda(busquedaActual);
    setCategoria(categoriaActual);
  }, [busquedaActual, categoriaActual]);

  useEffect(() => {
    const controller = new AbortController();

    async function cargarCategorias() {
      setErrorCategorias("");

      try {
        const respuesta = await solicitar(
          "/articulos/categorias",
          {
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        setCategorias(respuesta.data ?? []);
      } catch (err) {
        if (controller.signal.aborted) return;

        setErrorCategorias(
          "No se pudieron cargar las categorías.",
        );
      }
    }

    cargarCategorias();

    return () => controller.abort();
  }, [intento]);

  useEffect(() => {
    const controller = new AbortController();

    async function cargarArticulos() {
      setCargando(true);
      setError("");

      const consulta = new URLSearchParams({
        page: String(pagina),
      });

      if (busquedaActual.trim()) {
        consulta.set("q", busquedaActual.trim());
      }

      if (categoriaActual) {
        consulta.set("category_id", categoriaActual);
      }

      try {
        const respuesta = await solicitar(
          `/articulos?${consulta.toString()}`,
          {
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        setArticulos(respuesta.data ?? []);
        setMeta(
          respuesta.meta ?? {
            total: 0,
            last_page: 1,
          },
        );
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err.message || "No se pudieron cargar los artículos.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarArticulos();

    return () => controller.abort();
  }, [busquedaActual, categoriaActual, pagina, intento]);

  function buscar(event) {
    event.preventDefault();

    const nuevosParametros = new URLSearchParams();

    if (busqueda.trim()) {
      nuevosParametros.set("q", busqueda.trim());
    }

    if (categoria) {
      nuevosParametros.set("category_id", categoria);
    }

    setParametros(nuevosParametros);
  }

  function limpiarFiltros() {
    setBusqueda("");
    setCategoria("");
    setParametros({});
  }

  function cambiarPagina(nuevaPagina) {
    const nuevosParametros = new URLSearchParams(parametros);

    nuevosParametros.set("page", String(nuevaPagina));
    setParametros(nuevosParametros);
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="mb-8">
        <p className="font-semibold text-fatec-cobre">
          Faro Teológico en Contexto
        </p>

        <h1 className="mt-2 text-4xl font-bold text-fatec-azul">
          Artículos
        </h1>

        <p className="mt-4 max-w-2xl leading-relaxed text-fatec-gris">
          Explora los escritos de nuestros autores y encuentra
          reflexiones para profundizar en la fe y el conocimiento
          teológico.
        </p>
      </header>

      <form
        onSubmit={buscar}
        className="mb-8 grid items-end gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
      >
        <div>
          <label
            htmlFor="buscar-articulo"
            className="mb-2 block text-sm font-semibold text-fatec-azul"
          >
            Buscar por título
          </label>

          <input
            id="buscar-articulo"
            type="search"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            maxLength={100}
            placeholder="Escribe el título..."
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-fatec-azul outline-none focus:ring-2 focus:ring-fatec-azul/20"
          />
        </div>

        <div>
          <label
            htmlFor="categoria-articulo"
            className="mb-2 block text-sm font-semibold text-fatec-azul"
          >
            Categoría
          </label>

          <select
            id="categoria-articulo"
            value={categoria}
            onChange={(event) => setCategoria(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-fatec-azul outline-none focus:ring-2 focus:ring-fatec-azul/20"
          >
            <option value="">Todas las categorías</option>

            {categorias.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-xl bg-fatec-azul px-5 py-3 font-semibold text-white transition hover:opacity-90"
          >
            Buscar
          </button>

          <button
            type="button"
            onClick={limpiarFiltros}
            className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-fatec-azul transition hover:bg-fatec-suave"
          >
            Limpiar
          </button>
        </div>
      </form>

      {errorCategorias && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {errorCategorias}{" "}
          <button
            type="button"
            onClick={() => setIntento((actual) => actual + 1)}
            className="font-semibold underline"
          >
            Reintentar
          </button>
        </p>
      )}

      {cargando ? (
        <p
          role="status"
          className="rounded-2xl bg-white p-8 text-fatec-gris"
        >
          Cargando artículos…
        </p>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p role="alert" className="text-red-700">
            {error}
          </p>

          <button
            type="button"
            onClick={() => setIntento((actual) => actual + 1)}
            className="mt-4 rounded-lg bg-fatec-azul px-4 py-2 font-semibold text-white"
          >
            Reintentar
          </button>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-fatec-gris">
            {meta.total}{" "}
            {meta.total === 1
              ? "artículo encontrado"
              : "artículos encontrados"}
          </p>

          {articulos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-fatec-gris">
              No hay artículos disponibles con estos filtros.
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {articulos.map((articulo) => (
                <article
                  key={articulo.id}
                  className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-200 motion-safe:hover:-translate-y-1 hover:shadow-md"
                >
                  <span className="self-start rounded-full bg-fatec-suave px-3 py-1 text-xs font-semibold text-fatec-azul">
                    {articulo.category?.name ?? "Artículo"}
                  </span>

                  <h2 className="mt-4 break-words text-xl font-bold text-fatec-azul">
                    {articulo.title}
                  </h2>

                  <p className="mt-3 line-clamp-4 break-words text-sm leading-relaxed text-fatec-gris">
                    {articulo.summary}
                  </p>

                  <div className="mt-5 flex items-center gap-3">
                    {articulo.author?.photo_url ? (
                      <img
                        src={articulo.author.photo_url}
                        alt={`Foto de ${articulo.author.name}`}
                        loading="lazy"
                        className="h-11 w-11 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-fatec-suave font-bold text-fatec-azul"
                      >
                        {articulo.author?.name?.charAt(0) ?? "A"}
                      </div>
                    )}

                    <p className="text-sm font-semibold text-fatec-azul">
                      {articulo.author?.name ?? "Autor"}
                    </p>
                  </div>

                  <div className="mt-auto pt-6">
                    <Link
                      to={`/articulos/${articulo.id}`}
                      className="inline-flex rounded-xl bg-fatec-azul px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                    >
                      Leer artículo
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {meta.last_page > 1 && (
            <nav
              aria-label="Paginación de artículos"
              className="mt-8 flex items-center justify-between gap-3"
            >
              <button
                type="button"
                disabled={pagina <= 1}
                onClick={() => cambiarPagina(pagina - 1)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 font-semibold text-fatec-azul disabled:opacity-40"
              >
                Anterior
              </button>

              <span className="text-sm text-fatec-gris">
                Página {pagina} de {meta.last_page}
              </span>

              <button
                type="button"
                disabled={pagina >= meta.last_page}
                onClick={() => cambiarPagina(pagina + 1)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 font-semibold text-fatec-azul disabled:opacity-40"
              >
                Siguiente
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}