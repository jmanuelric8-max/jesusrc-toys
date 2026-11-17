import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext();
const GUEST_STORAGE_KEY = 'carrito_jesusrc_invitado';

export const CartProvider = ({ children }) => {
  const { usuario } = useAuth();
  const prevUsuarioIdRef = useRef(null);

  const [carrito, setCarrito] = useState(() => {
    try {
      const guardado = localStorage.getItem(GUEST_STORAGE_KEY);
      return guardado ? JSON.parse(guardado) : [];
    } catch (e) {
      return [];
    }
  });

  const [bolsaAbierta, setBolsaAbierta] = useState(false);

  const cargarBolsaServidor = async () => {
    try {
      const res = await apiFetch('/bolsa');
      if (res.exito && res.datos?.items) {
        const itemsNormalizados = res.datos.items.map((it) => ({
          id: it.juguete_id,
          nombre: it.nombre,
          marca: it.marca,
          codigo_sku: it.codigo_sku,
          precio_venta: it.precio_venta,
          precio_oferta: it.precio_oferta,
          stock_actual: it.stock_actual,
          imagen_portada: it.imagen_portada,
          cantidad: Number(it.cantidad)
        }));
        setCarrito(itemsNormalizados);
      }
    } catch (e) {}
  };

  useEffect(() => {
    const syncAlCambiarSesion = async () => {
      const uidActual = usuario?.id || null;
      const uidPrevio = prevUsuarioIdRef.current;

      if (uidActual && uidActual !== uidPrevio) {
        // Si había artículos agregados como visitante, fusionarlos en la cuenta
        try {
          const guestRaw = localStorage.getItem(GUEST_STORAGE_KEY);
          const guestItems = guestRaw ? JSON.parse(guestRaw) : [];
          if (guestItems.length > 0) {
            await Promise.all(
              guestItems.map((it) =>
                apiFetch('/bolsa/sincronizar', {
                  method: 'POST',
                  body: JSON.stringify({ juguete_id: it.id, cantidad: it.cantidad, modo: 'SUMAR' })
                }).catch(() => {})
              )
            );
            localStorage.removeItem(GUEST_STORAGE_KEY);
          }
        } catch (e) {}

        await cargarBolsaServidor();
      } else if (!uidActual && uidPrevio !== null) {
        // Al cerrar sesión limpiar carrito en pantalla
        setCarrito([]);
        localStorage.removeItem(GUEST_STORAGE_KEY);
      }

      prevUsuarioIdRef.current = uidActual;
    };

    syncAlCambiarSesion();
  }, [usuario?.id]);

  // Persistir en localStorage únicamente cuando navega como visitante
  useEffect(() => {
    if (!usuario) {
      try {
        localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(carrito));
      } catch (e) {}
    }
  }, [carrito, usuario]);

  const sincronizarRemoto = (jugueteId, cantidad, modo) => {
    if (!usuario) return;
    apiFetch('/bolsa/sincronizar', {
      method: 'POST',
      body: JSON.stringify({ juguete_id: jugueteId, cantidad, modo })
    }).catch(() => {});
  };

  const agregarAlCarrito = (juguete, cantidad = 1) => {
    let cantidadFinal = Math.min(cantidad, juguete.stock_actual);

    setCarrito((prev) => {
      const index = prev.findIndex((item) => item.id === juguete.id);
      if (index !== -1) {
        const nuevoCarrito = [...prev];
        const nuevaCantidad = Math.min(nuevoCarrito[index].cantidad + cantidad, juguete.stock_actual);
        cantidadFinal = nuevaCantidad;
        nuevoCarrito[index] = { ...nuevoCarrito[index], cantidad: nuevaCantidad };
        return nuevoCarrito;
      }
      return [...prev, { ...juguete, cantidad: cantidadFinal }];
    });

    if (cantidadFinal > 0) {
      sincronizarRemoto(juguete.id, cantidadFinal, 'FIJAR');
    }
  };

  const modificarCantidad = (jugueteId, delta) => {
    setCarrito((prev) =>
      prev
        .map((item) => {
          if (item.id === jugueteId) {
            const nuevaCant = item.cantidad + delta;
            if (nuevaCant <= 0) {
              sincronizarRemoto(jugueteId, 0, 'ELIMINAR');
              return null;
            }
            if (nuevaCant > item.stock_actual) return item;
            sincronizarRemoto(jugueteId, nuevaCant, 'FIJAR');
            return { ...item, cantidad: nuevaCant };
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removerDelCarrito = (jugueteId) => {
    setCarrito((prev) => prev.filter((item) => item.id !== jugueteId));
    sincronizarRemoto(jugueteId, 0, 'ELIMINAR');
  };

  const vaciarCarrito = () => {
    setCarrito([]);
    if (!usuario) {
      localStorage.removeItem(GUEST_STORAGE_KEY);
    } else {
      sincronizarRemoto(0, 0, 'VACIAR');
    }
  };

  const totalItems = carrito.reduce((sum, item) => sum + item.cantidad, 0);

  const subtotal = carrito.reduce((sum, item) => {
    const precio = Number(item.precio_oferta || item.precio_venta);
    return sum + precio * item.cantidad;
  }, 0);

  return (
    <CartContext.Provider
      value={{
        carrito,
        bolsaAbierta,
        setBolsaAbierta,
        agregarAlCarrito,
        modificarCantidad,
        removerDelCarrito,
        vaciarCarrito,
        totalItems,
        subtotal
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);