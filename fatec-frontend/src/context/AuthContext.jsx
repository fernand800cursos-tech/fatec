import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  obtenerToken,
  guardarToken,
  eliminarToken,
  obtenerUsuario,
  iniciarSesion,
  registrarUsuario,
  cerrarSesion,
} from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [errorSesion, setErrorSesion] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    function limpiarSesion() {
      setUsuario(null);
      setErrorSesion("");
    }

    window.addEventListener(
      "fatec:sesion-expirada",
      limpiarSesion
    );

    return () => {
      window.removeEventListener(
        "fatec:sesion-expirada",
        limpiarSesion
      );
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let activo = true;

    async function restaurarSesion() {
      setCargando(true);
      setErrorSesion("");

      try {
        if (!obtenerToken()) {
          if (activo) setUsuario(null);
          return;
        }

        const respuesta = await obtenerUsuario(controller.signal);

        if (activo) {
          setUsuario(respuesta.user);
        }
      } catch (error) {
        if (!activo || error.name === "AbortError") {
          return;
        }

        setUsuario(null);

        if (error.status !== 401) {
          setErrorSesion(error.message);
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    restaurarSesion();

    return () => {
      activo = false;
      controller.abort();
    };
  }, [intento]);

  async function login(datos) {
    const respuesta = await iniciarSesion(datos);

    guardarToken(respuesta.token);
    setUsuario(respuesta.user);
    setErrorSesion("");

    return respuesta.user;
  }

  async function register(datos) {
    const respuesta = await registrarUsuario(datos);

    guardarToken(respuesta.token);
    setUsuario(respuesta.user);
    setErrorSesion("");

    return respuesta.user;
  }

  async function logout() {
    try {
      await cerrarSesion();
    } catch (error) {
      if (error.status !== 401) {
        throw error;
      }
    }

    eliminarToken();
    setUsuario(null);
    setErrorSesion("");
  }

  function reintentarSesion() {
    setIntento((valor) => valor + 1);
  }

  return (
    <AuthContext.Provider
      value={{
        usuario,
        cargando,
        errorSesion,
        login,
        register,
        logout,
        reintentarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error(
      "useAuth debe utilizarse dentro de AuthProvider."
    );
  }

  return contexto;
}