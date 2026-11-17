import React, { useState } from 'react';
import { X, Search, MessageSquarePlus } from 'lucide-react';

export const ModalNuevoChatWeb = ({ abierto, alCerrar, contactos, alSeleccionarContacto }) => {
  const [filtro, setFiltro] = useState('');

  if (!abierto) return null;

  const filtrados = contactos.filter(c =>
    `${c.nombres} ${c.apellidos}`.toLowerCase().includes(filtro.toLowerCase()) ||
    c.email.toLowerCase().includes(filtro.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative flex flex-col max-h-[85vh]">
        
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b pb-3 mb-4">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <MessageSquarePlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 tracking-tight">Iniciar Chat Privado</h3>
              <p className="text-xs text-slate-500">Selecciona a un asesor de tienda o miembro del Club</p>
            </div>
          </div>
          <button
            onClick={alCerrar}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Buscador de contactos */}
        <div className="relative mb-3">
          <input
            type="text"
            placeholder="Buscar por nombre o correo..."
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-rose-500 transition"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        {/* Lista de contactos con avatares limpios */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {filtrados.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              No se encontraron usuarios disponibles.
            </div>
          ) : (
            filtrados.map((u) => {
              const esAdmin = u.rol_nombre === 'ADMINISTRADOR';

              // Validación estricta: sólo fotos reales
              const tieneFotoReal = u.foto_perfil && 
                                    u.foto_perfil.startsWith('http') && 
                                    !u.foto_perfil.includes('unsplash');

              const iniciales = `${u.nombres?.trim()?.charAt(0) || ''}${u.apellidos?.trim()?.charAt(0) || ''}`.toUpperCase() || 'U';

              return (
                <div
                  key={u.usuario_id}
                  onClick={() => alSeleccionarContacto(u)}
                  className="p-3 rounded-2xl border border-slate-100 hover:border-rose-300 hover:bg-rose-50/40 cursor-pointer transition flex items-center justify-between bg-slate-50/50 group"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center border border-slate-200 bg-gradient-to-br from-slate-900 to-slate-800 text-white font-black text-xs overflow-hidden shrink-0 group-hover:scale-105 transition shadow-xs">
                      {tieneFotoReal ? (
                        <img
                          src={u.foto_perfil}
                          alt={u.nombres}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{iniciales}</span>
                      )}
                    </div>

                    <div>
                      <div className="font-extrabold text-xs text-slate-900">
                        {u.nombres} {u.apellidos}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {u.email}
                      </div>
                    </div>
                  </div>

                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                    esAdmin ? 'bg-rose-100 text-rose-700 border border-rose-200' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {esAdmin ? 'Asesor Oficial' : u.nivel_fidelidad || 'Club'}
                  </span>
                </div>
              );
            })
          )}
        </div>

      </div>
    </div>
  );
};