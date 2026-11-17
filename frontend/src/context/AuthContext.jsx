import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  const refrescarPerfil = async () => {
    const token = localStorage.getItem('token_sesion_toys');
    if (!token) {
      setUsuario(null);
      return null;
    }

    try {
      const respuesta = await apiFetch('/auth/perfil');
      if (respuesta.exito) {
        setUsuario(respuesta.datos);
        return respuesta.datos;
      }
      cerrarSesionLocal();
      return null;
    } catch (err) {
      cerrarSesionLocal();
      return null;
    }
  };

  useEffect(() => {
    const verificarSesion = async () => {
      await refrescarPerfil();
      setCargando(false);
    };
    verificarSesion();
  }, []);

  const iniciarSesion = async (email, password) => {
    const payload = {
      email,
      password,
      tipo_dispositivo: 'WEB',
      nombre_dispositivo: 'Panel Web Jesús RC Toys (Navegador)'
    };

    const respuesta = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    if (respuesta.exito) {
      localStorage.setItem('token_sesion_toys', respuesta.datos.token);
      setUsuario(respuesta.datos.usuario);
      return respuesta.datos;
    }
  };

  const establecerSesion = (token, usuarioDatos) => {
    localStorage.setItem('token_sesion_toys', token);
    setUsuario(usuarioDatos);
  };

  const cerrarSesion = async () => {
    try {
      await apiFetch('/auth/cerrar-sesion', { method: 'POST' });
    } catch (err) {
      console.warn('Error cerrando sesión en servidor:', err.message);
    } finally {
      cerrarSesionLocal();
    }
  };

  const cerrarSesionLocal = () => {
    localStorage.removeItem('token_sesion_toys');
    setUsuario(null);
  };

  return (
    <AuthContext.Provider value={{ usuario, cargando, iniciarSesion, establecerSesion, refrescarPerfil, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);