export default function AdminSection({ titulo, descripcion }) {
  return (
    <section>
      <span className="text-xs font-bold tracking-widest text-fatec-cobre">
        ADMINISTRACIÓN
      </span>

      <h1 className="mt-3 text-3xl font-bold text-fatec-azul">
        {titulo}
      </h1>

      <p className="mt-4 max-w-2xl text-fatec-gris">
        {descripcion}
      </p>

      <div className="mt-8 rounded-2xl border border-dashed border-fatec-gris/30 bg-white p-6">
        <p className="text-sm text-fatec-gris">
          La gestión de esta sección se implementará en
          las siguientes etapas.
        </p>
      </div>
    </section>
  );
}