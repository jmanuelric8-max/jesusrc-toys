import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [esOscuro, setEsOscuro] = useState(() => {
    return localStorage.getItem('tema_toys') === 'oscuro';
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

  const toggleTema = () => {
    setEsOscuro(prev => !prev);
  };

  return (
    <ThemeContext.Provider value={{ esOscuro, toggleTema }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);