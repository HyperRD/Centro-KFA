import axios from "axios";

// Crear instancia base de la API
const api = axios.create({
  baseURL: "https://centrokfa.com/wp-json/wp/v2",
});

// ✅ Interceptor para añadir token automáticamente a cada request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("authToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ✅ Interceptor para manejar errores globales (token expirado, etc.)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Si el servidor devuelve 401 (no autorizado)
    if (error.response && error.response.status === 401) {
      // Limpia el token almacenado
      localStorage.removeItem("authToken");

      // Muestra un aviso claro (puedes reemplazar el alert por un modal o toast)
      alert("⚠️ Tu sesión ha expirado. Por favor, inicia sesión nuevamente.");

      // Redirige al usuario al login
      window.location.href = "/login";
    }

    return Promise.reject(error);
  }
);

export default api;
