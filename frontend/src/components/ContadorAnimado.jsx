import React, { useState, useEffect } from 'react';

export const ContadorAnimado = ({
  valor = 0,
  decimales = 0,
  duracion = 900,
  prefijo = '',
  sufijo = ''
}) => {
  const [valorMostrado, setValorMostrado] = useState(0);

  useEffect(() => {
    const destino = Number(valor) || 0;
    if (destino === 0) {
      setValorMostrado(0);
      return;
    }

    let inicio = null;
    let frameId = null;

    const animar = (timestamp) => {
      if (!inicio) inicio = timestamp;
      const transcurrido = timestamp - inicio;
      const progreso = Math.min(transcurrido / duracion, 1);
      // Curva suave ease-out cúbica
      const factor = 1 - Math.pow(1 - progreso, 3);
      setValorMostrado(destino * factor);

      if (progreso < 1) {
        frameId = requestAnimationFrame(animar);
      } else {
        setValorMostrado(destino);
      }
    };

    frameId = requestAnimationFrame(animar);

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [valor, duracion]);

  const formateado = Number(valorMostrado).toLocaleString('en-US', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales
  });

  return (
    <span>
      {prefijo}
      {formateado}
      {sufijo}
    </span>
  );
};