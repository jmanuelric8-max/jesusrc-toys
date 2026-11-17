import React from 'react';
import { Search, Plus, MessageSquare } from 'lucide-react';

export const ListaChatsWeb = ({
  conversaciones,
  conversacionActivaId,
  alSeleccionarConversacion,
  alAbrirNuevoChat,
  busqueda,
  setBusqueda
}) => {
  const filtradas = conversaciones.filter(c =>
    `${c.contacto_nombres} ${c.contacto_apellidos}`.toLowerCase().includes(busqueda.toLowerCase()) ||
    c.asunto.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="w-full md:w-80 lg:w-96 bg-white border-r border-slate-200 flex flex-col h-full">
      <div className="p-4 border-b border-slate-200 bg-slate-50/60 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-slate-900 text-white rounded-xl">
              <MessageSquare className="w-4 h-4 text-rose-400" />
            </div>
            <div>
              <h3 className="font-black text-sm text-slate-900 tracking-tight">Chats Privados</h3>
              <span className="text-[10px] text-emerald-600 font-bold block">Canal Directo 1 a 1</span>
            </div>
          </div>

          <button
            onClick={alAbrirNuevoChat}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1 shadow-sm shadow-rose-600/30 cursor-pointer"
            title="Iniciar conversación con otro usuario o administrador"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo Chat</span>
          </button>
        </div>

        <div className="relative">
          <input
            type="text"
            placeholder="Buscar conversación o contacto..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 transition shadow-xs"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
        {filtradas.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            No tienes chats iniciados. Presiona <strong>"+ Nuevo Chat"</strong> para comenzar.
          </div>
        ) : (
          filtradas.map((c) => {
            const esActivo = conversacionActivaId === c.conversacion_id;
            const esSoporte = c.conversacion_id === 1;
            const tieneFotoReal = c.contacto_foto && c.contacto_foto.startsWith('http') && !c.contacto_foto.includes('unsplash');
            const iniciales = esSoporte
              ? 'RC'
              : `${c.contacto_nombres?.trim()?.charAt(0) || ''}${c.contacto_apellidos?.trim()?.charAt(0) || ''}`.toUpperCase() || 'U';
            const sinLeer = Number(c.no_leidos || 0);

            return (
              <div
                key={c.conversacion_id}
                onClick={() => alSeleccionarConversacion(c)}
                className={`p-3.5 flex items-center space-x-3 cursor-pointer transition ${
                  esActivo ? 'bg-rose-50/70 border-l-4 border-rose-600' : 'hover:bg-slate-50'
                }`}
              >
                <div className="relative shrink-0">
                  <div className="w-11 h-11 rounded-2xl flex items-center justify-center border border-slate-200 bg-gradient-to-br from-slate-900 to-slate-800 text-white font-black text-xs overflow-hidden shadow-xs">
                    {tieneFotoReal ? (
                      <img src={c.contacto_foto} alt={c.contacto_nombres} className="w-full h-full object-cover" />
                    ) : (
                      <span>{iniciales}</span>
                    )}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 bg-emerald-500 w-3 h-3 rounded-full border-2 border-white"></span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="font-extrabold text-xs text-slate-900 truncate">
                      {esSoporte ? 'Soporte Oficial Jesús RC' : `${c.contacto_nombres} ${c.contacto_apellidos}`}
                    </span>
                    {c.ultima_hora && (
                      <span className="text-[10px] text-slate-400 font-mono shrink-0 ml-1">
                        {c.ultima_hora.length >= 16 ? c.ultima_hora.substring(11, 16) : ''}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] text-slate-500 truncate leading-snug">
                      {c.ultimo_mensaje || <span className="italic text-rose-500">Toca para abrir la conversación</span>}
                    </p>
                    {sinLeer > 0 && (
                      <span className="bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0">
                        {sinLeer}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};