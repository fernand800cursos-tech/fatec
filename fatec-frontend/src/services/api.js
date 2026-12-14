const API_URL = import.meta.env.VITE_API_URL;
const TOKEN_KEY = "fatec_token";

export function obtenerToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function guardarToken(token) {
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function eliminarToken() {
  sessionStorage.removeItem(TOKEN_KEY);
}

export async function solicitar(
  ruta,
  {
    method = "GET",
    datos,
    signal,
    respuestaArchivo = false,
    respuestaComprobante = false,
  } = {},
) {
  if (!API_URL) {
    throw new Error("Falta configurar VITE_API_URL.");
  }

  const token = obtenerToken();
  const esFormulario = datos instanceof FormData;

  const headers = {
    Accept: respuestaComprobante
      ? "application/pdf, image/jpeg, image/png, application/json"
      : respuestaArchivo
        ? "application/pdf, application/json"
        : "application/json",
  };

  if (datos !== undefined && !esFormulario) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_URL.replace(/\/$/, "")}${ruta}`, {
      method,
      headers,
      signal,
      body:
        datos === undefined
          ? undefined
          : esFormulario
            ? datos
            : JSON.stringify(datos),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;

    throw new Error(
      "No se pudo conectar con el servidor. Comprueba que Laravel esté funcionando.",
    );
  }

  if (response.ok && respuestaComprobante) {
    const tipo = response.headers.get("Content-Type")?.split(";")[0].trim();
    if (!["application/pdf", "image/jpeg", "image/png"].includes(tipo)) {
      throw new Error("El servidor no devolvió un comprobante válido.");
    }
    return response.blob();
  }

  if (response.ok && respuestaArchivo) {
    if (!response.headers.get("Content-Type")?.includes("application/pdf")) {
      throw new Error("El servidor no devolvió un PDF válido.");
    }

    return response.blob();
  }

  const contenido = await response.json().catch(() => null);

  if (!response.ok) {
    let mensaje = contenido?.message || "No se pudo completar la solicitud.";

    if (response.status === 413) {
      mensaje = "El archivo supera el tamaño permitido por el servidor.";
    }

    if (response.status === 429) {
      mensaje = "Demasiados intentos. Espera un minuto y vuelve a intentar.";
    }

    if (response.status === 401) {
      mensaje = "La sesión no es válida. Inicia sesión nuevamente.";

      eliminarToken();
      window.dispatchEvent(new Event("fatec:sesion-expirada"));
    }

    const error = new Error(mensaje);
    error.status = response.status;
    error.errors = contenido?.errors || {};

    throw error;
  }

  return contenido;
}

export function obtenerEstado() {
  return solicitar("/estado");
}

export function iniciarSesion(datos) {
  return solicitar("/auth/login", {
    method: "POST",
    datos,
  });
}

export function obtenerUsuario(signal) {
  return solicitar("/auth/me", { signal });
}

export function cerrarSesion() {
  return solicitar("/auth/logout", {
    method: "POST",
  });
}

export function registrarUsuario() {
  return Promise.reject(
    new Error("El registro se habilita únicamente desde las inscripciones."),
  );
}
