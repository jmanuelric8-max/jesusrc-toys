const rawBaseUrl =
  import.meta.env.VITE_API_URL || 'https://joselewis11238.store/backend/api';

export const BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export const apiFetch = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token_sesion_toys');

  // Si el cuerpo es un archivo FormData, NO debemos forzar 'Content-Type': 'application/json'
  const esFormData = options.body instanceof FormData;

  const headers = {
    ...(!esFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.mensaje || 'Error al procesar la solicitud con el servidor.');
    }

    return data;
  } catch (error) {
    console.error(`[API ERROR] en ${endpoint}:`, error.message);
    throw error;
  }
};

export const apiDownload = async (endpoint, nombreArchivo) => {
  const token = localStorage.getItem('token_sesion_toys');

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'GET',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });

  if (!response.ok) {
    let mensajeError = 'No se pudo descargar el archivo desde el servidor.';
    try {
      const data = await response.json();
      if (data?.mensaje) mensajeError = data.mensaje;
    } catch (e) {}
    throw new Error(mensajeError);
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', nombreArchivo);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};