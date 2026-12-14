export default function FormField({
  name,
  label,
  error,
  ...props
}) {
  const errorId = `${name}-error`;

  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-semibold text-fatec-azul"
      >
        {label}
      </label>

      <input
        {...props}
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`w-full rounded-lg border bg-white px-4 py-3 text-fatec-azul outline-none focus:ring-2 focus:ring-fatec-azul/25 ${
          error
            ? "border-red-500"
            : "border-fatec-gris/30"
        }`}
      />

      {error && (
        <p
          id={errorId}
          className="mt-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}