export default function SectionPage({ titulo, descripcion }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <span className="text-xs font-bold tracking-widest text-[#87502A]">
        FATEC
      </span>

      <h1 className="mt-4 text-4xl font-bold">
        {titulo}
      </h1>

      <p className="mt-5 max-w-2xl text-lg text-slate-600">
        {descripcion}
      </p>

      <div className="mt-10 rounded-2xl border border-dashed border-fatec-gris/40 bg-white p-8">
        <p className="text-slate-600">
          El contenido de esta sección se incorporará
          en las siguientes etapas.
        </p>
      </div>
    </section>
  );
}