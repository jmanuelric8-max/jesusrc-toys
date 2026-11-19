import React, { createContext, useContext, useState, useEffect } from 'react';

export const ESTILOS_DECORACION = [
  {
    id: 'carmesi',
    nombre: 'Clásico Juguetería',
    emoji: '🧸',
    hex1: '#E11D48',
    hex2: '#DB2777',
    light: '#FB7185',
    soft: '#FFF1F2',
    glow: 'rgba(225, 29, 72, 0.30)'
  },
  {
    id: 'galaxia',
    nombre: 'Galaxia Neon',
    emoji: '🚀',
    hex1: '#7C3AED',
    hex2: '#C026D3',
    light: '#C084FC',
    soft: '#F5F3FF',
    glow: 'rgba(124, 58, 237, 0.32)'
  },
  {
    id: 'arcade',
    nombre: 'Arcade Eléctrico',
    emoji: '🎮',
    hex1: '#2563EB',
    hex2: '#06B6D4',
    light: '#38BDF8',
    soft: '#EFF6FF',
    glow: 'rgba(37, 99, 235, 0.32)'
  },
  {
    id: 'coleccionista',
    nombre: 'Oro Coleccionista',
    emoji: '🏆',
    hex1: '#D97706',
    hex2: '#EA580C',
    light: '#FBBF24',
    soft: '#FFFBEB',
    glow: 'rgba(217, 119, 6, 0.32)'
  },
  {
    id: 'esmeralda',
    nombre: 'Aventura Esmeralda',
    emoji: '🦖',
    hex1: '#059669',
    hex2: '#0D9488',
    light: '#34D399',
    soft: '#ECFDF5',
    glow: 'rgba(5, 150, 105, 0.32)'
  }
];

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [esOscuro, setEsOscuro] = useState(() => {
    return localStorage.getItem('tema_toys') === 'oscuro';
  });

  const [estiloId, setEstiloId] = useState(() => {
    return localStorage.getItem('estilo_toys') || 'carmesi';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (esOscuro) {
      root.classList.add('dark');
      localStorage.setItem('tema_toys', 'oscuro');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('tema_toys', 'claro');
    }
  }, [esOscuro]);

  useEffect(() => {
    const paleta = ESTILOS_DECORACION.find((e) => e.id === estiloId) || ESTILOS_DECORACION[0];
    const root = document.documentElement;
    root.setAttribute('data-accent', paleta.id);
    root.style.setProperty('--brand-primary', paleta.hex1);
    root.style.setProperty('--brand-secondary', paleta.hex2);
    root.style.setProperty('--brand-light', paleta.light);
    root.style.setProperty('--brand-soft', paleta.soft);
    root.style.setProperty('--brand-glow', paleta.glow);
    localStorage.setItem('estilo_toys', paleta.id);
  }, [estiloId]);

  const toggleTema = () => {
    setEsOscuro((prev) => !prev);
  };

  const estiloActual = ESTILOS_DECORACION.find((e) => e.id === estiloId) || ESTILOS_DECORACION[0];

  return (
    <ThemeContext.Provider
      value={{ esOscuro, toggleTema, estiloId, setEstiloId, estiloActual }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);