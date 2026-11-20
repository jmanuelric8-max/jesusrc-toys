import React, { useEffect, useRef } from 'react';
import { Send, ArrowLeft, CheckCheck, Sparkles, MessageSquare } from 'lucide-react';

export const SalaChatWeb = ({
  conversacion,
  mensajes,
  miUsuario,
  nuevoMensaje,
  setNuevoMensaje,
  alEnviar,
  enviando,
  alVolver
}) => {
  const contenedorMensajesRef = useRef(null);

  useEffect(() => {
    if (contenedorMensajesRef.current) {
      contenedorMensajesRef.current.scrollTop = contenedorMensajesRef.current.scrollHeight;
    }
  }, [mensajes.length, conversacion?.conversacion_id]);

  if (!conversacion) {
    return (
      <div className="flex-1 hidden md:flex flex-col items-center justify-center p-8 text-center bg-slate-50/50">
        <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
          <MessageSquare className="w-8 h-8" />
        </div>
        <h3 className="font-black text-slate-900 text-base">JJ Toys — Chat Privado</h3>
        <p className="text-xs text-slate-400 max-w-sm mt-1">
          Selecciona una conversación de la izquierda o presiona "+ Nuevo Chat" para comunicarte con la tienda o con otros coleccionistas del Club.
        </p>
      </div>
    );
  }

  const esSoporte = conversacion.conversacion_id === 1;
  const esAdminOColaborador =
    miUsuario?.rol_nombre === 'ADMINISTRADOR' || miUsuario?.rol_nombre === 'CAJERO';

  const tieneFotoReal =
    conversacion.contacto_foto &&
    conversacion.contacto_foto.startsWith('http') &&
    !conversacion.contacto_foto.includes('unsplash');

  const iniciales = esSoporte
    ? 'RC'
    : `${conversacion.contacto_nombres?.trim()?.charAt(0) || ''}${conversacion.contacto_apellidos?.trim()?.charAt(0) || ''}`.toUpperCase() || 'U';

  const plantillasRapidas = esAdminOColaborador
    ? [
        '🛵 ¡Hola! Tu pedido ya está en camino con el motorizado.',
        '📦 ¡Hola! Sí contamos con stock físico para entrega inmediata.',
        '💳 Puedes pagar por Yape o Plin al número oficial 956 785 869.',
        '🧸 ¡Muchas gracias por tu compra en JJ Toys! Quedamos atentos.'
      ]
    : [
        '¿Tienen disponibilidad de entrega para hoy en Lima?',
        '¿Cuáles son los métodos de pago disponibles?',
        'Deseo consultar sobre el despacho de mi pedido reciente.',
        '¿Tienen descuento o cupón para miembros del Club?'
      ];

  const handleInsertarPlantilla = (texto) => {
    setNuevoMensaje(texto);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50/30 overflow-hidden min-w-0">
      
      {/* Cabecera de la Sala Activa */}
      <div className="p-3.5 sm:p-4 bg-white border-b border-slate-200 flex items-center justify-between shadow-xs shrink-0 gap-2">
        <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
          <button
            type="button"
            onClick={alVolver}
            className="md:hidden p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center border border-slate-200 bg-gradient-to-br from-slate-900 to-slate-800 text-white font-black text-xs overflow-hidden shrink-0 shadow-xs">
            {tieneFotoReal ? (
              <img
                src={conversacion.contacto_foto}
                alt="Contacto"
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{iniciales}</span>
            )}
          </div>

          <div className="min-w-0">
            <h4 className="font-extrabold text-xs text-slate-900 leading-tight truncate">
              {esSoporte ? 'Soporte Oficial JJ Toys' : `${conversacion.contacto_nombres} ${conversacion.contacto_apellidos}`}
            </h4>
            <div className="flex items-center space-x-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span className="text-[10px] text-emerald-600 font-bold truncate">
                En línea • {conversacion.contacto_rol || 'Cliente'}
              </span>
            </div>
          </div>
        </div>

        <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase shrink-0 ${
          esSoporte ? 'bg-rose-50 text-rose-600 border border-rose-200' : 'bg-slate-100 text-slate-700'
        }`}>
          {esSoporte ? 'Oficial Tienda' : conversacion.contacto_nivel || 'Club'}
        </span>
      </div>

      {/* Bandeja de Mensajes Deslizable */}
      <div
        ref={contenedorMensajesRef}
        className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-3"
      >
        {mensajes.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">
            Esta conversación no tiene mensajes previos. ¡Escribe un saludo o usa una plantilla rápida abajo!
          </div>
        ) : (
          mensajes.map((m) => {
            const esMio = (miUsuario && m.remitente_id === miUsuario.id) || (!miUsuario && m.remitente_id === 4);

            return (
              <div
                key={m.id}
                className={`flex flex-col ${esMio ? 'items-end' : 'items-start'}`}
              >
                <div className="text-[10px] font-bold text-slate-400 mb-1 px-1">
                  {esMio ? 'Tú' : m.remitente_nombre}
                </div>

                <div
                  className={`max-w-[85%] sm:max-w-md p-3.5 rounded-2xl text-xs leading-relaxed shadow-xs break-words ${
                    esMio
                      ? 'bg-rose-600 text-white rounded-tr-xs'
                      : 'bg-white text-slate-900 border border-slate-200 rounded-tl-xs'
                  }`}
                >
                  {m.mensaje}
                </div>

                <div className="text-[10px] text-slate-400 mt-1 flex items-center space-x-1 px-1">
                  <span>
                    {m.created_at?.length >= 16 ? m.created_at.substring(11, 16) : ''}
                  </span>
                  {esMio && <CheckCheck className="w-3.5 h-3.5 text-rose-500" />}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Barra de Respuestas Rápidas (Quick Replies) */}
      <div className="px-3.5 pt-2 bg-white border-t border-slate-100 flex items-center space-x-2 overflow-x-auto no-scrollbar">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center space-x-1 shrink-0">
          <Sparkles className="w-3 h-3 text-rose-500" />
          <span>Rápidas:</span>
        </span>
        {plantillasRapidas.map((txt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleInsertarPlantilla(txt)}
            className="px-2.5 py-1 bg-slate-50 hover:bg-rose-50 hover:text-rose-600 border border-slate-200 rounded-xl text-[10px] font-semibold text-slate-700 whitespace-nowrap transition cursor-pointer shrink-0"
          >
            {txt}
          </button>
        ))}
      </div>

      {/* Input de Mensaje y Envío */}
      <form onSubmit={alEnviar} className="p-3 sm:p-3.5 bg-white flex items-center space-x-2 shrink-0">
        <input
          type="text"
          placeholder="Escribe un mensaje privado..."
          value={nuevoMensaje}
          onChange={(e) => setNuevoMensaje(e.target.value)}
          className="flex-1 min-w-0 px-3.5 sm:px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white transition"
        />
        <button
          type="submit"
          disabled={enviando || !nuevoMensaje.trim()}
          className="px-4 sm:px-5 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-bold transition shadow-md shadow-rose-600/30 disabled:opacity-50 flex items-center space-x-1.5 cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Enviar</span>
        </button>
      </form>

    </div>
  );
};