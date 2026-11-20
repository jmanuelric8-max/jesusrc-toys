import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ListaChatsWeb } from '../components/ListaChatsWeb';
import { SalaChatWeb } from '../components/SalaChatWeb';
import { ModalNuevoChatWeb } from '../components/ModalNuevoChatWeb';
import { Lock, AlertCircle } from 'lucide-react';

export const ChatView = () => {
  const { usuario } = useAuth();

  const [conversaciones, setConversaciones] = useState([]);
  const [contactos, setContactos] = useState([]);
  const [conversacionActiva, setConversacionActiva] = useState(null);
  const [modalNuevoChatAbierto, setModalNuevoChatAbierto] = useState(false);

  const [mensajes, setMensajes] = useState([]);
  const [nuevoMensaje, setNuevoMensaje] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorChat, setErrorChat] = useState('');

  // Detectar si vino con borrador de consulta desde la ficha técnica de un juguete
  useEffect(() => {
    const borrador = sessionStorage.getItem('chat_borrador_mensaje');
    if (borrador) {
      setNuevoMensaje(borrador);
      sessionStorage.removeItem('chat_borrador_mensaje');
    }
  }, []);

  useEffect(() => {
    if (!usuario) return;
    cargarBandeja();
    cargarContactos();
  }, [usuario]);

  const cargarBandeja = async () => {
    if (!usuario) return;
    try {
      const res = await apiFetch('/chat/conversaciones');
      if (res.exito && res.datos) {
        setErrorChat('');
        setConversaciones(res.datos);
        setConversacionActiva((prev) => {
          if (!prev && res.datos.length > 0 && window.innerWidth >= 768) {
            return res.datos[0];
          }
          return prev;
        });
      }
    } catch (e) {
      setErrorChat(e.message || 'No se pudieron cargar tus conversaciones.');
    }
  };

  const cargarContactos = async () => {
    if (!usuario) return;
    try {
      const res = await apiFetch('/chat/contactos');
      if (res.exito && res.datos) setContactos(res.datos);
    } catch (e) {}
  };

  const cargarMensajes = async (convId) => {
    if (!usuario) return;
    try {
      const res = await apiFetch(`/chat/mensajes?conversacion_id=${convId}`);
      if (res.exito && res.datos) {
        setMensajes((prev) => {
          if (JSON.stringify(prev) !== JSON.stringify(res.datos)) {
            return res.datos;
          }
          return prev;
        });
      }
    } catch (e) {}
  };

  useEffect(() => {
    if (!usuario) return;
    const intervalo = setInterval(() => {
      cargarBandeja();
      if (conversacionActiva) {
        cargarMensajes(conversacionActiva.conversacion_id);
      }
    }, 2500);

    return () => clearInterval(intervalo);
  }, [usuario, conversacionActiva]);

  useEffect(() => {
    if (usuario && conversacionActiva) {
      cargarMensajes(conversacionActiva.conversacion_id);
    }
  }, [usuario, conversacionActiva?.conversacion_id]);

  if (!usuario) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="font-black text-base text-slate-900">Acceso Restringido</h3>
        <p className="text-xs text-slate-500">
          El canal de chat privado es exclusivo para clientes registrados y colaboradores con sesión iniciada.
        </p>
      </div>
    );
  }

  const handleEnviar = async (e) => {
    e.preventDefault();
    if (!nuevoMensaje.trim() || !conversacionActiva || enviando) return;

    const texto = nuevoMensaje.trim();
    setNuevoMensaje('');
    setEnviando(true);

    try {
      const res = await apiFetch('/chat/enviar', {
        method: 'POST',
        body: JSON.stringify({
          conversacion_id: conversacionActiva.conversacion_id,
          mensaje: texto
        })
      });

      if (res.exito) {
        cargarMensajes(conversacionActiva.conversacion_id);
        cargarBandeja();
      }
    } catch (err) {
      alert(err.message || 'Error al enviar mensaje.');
    } finally {
      setEnviando(false);
    }
  };

  const handleIniciarChatConContacto = async (contacto) => {
    setModalNuevoChatAbierto(false);
    try {
      const res = await apiFetch('/chat/iniciar', {
        method: 'POST',
        body: JSON.stringify({ destinatario_id: contacto.usuario_id })
      });

      if (res.exito && res.datos) {
        const nuevaConv = {
          conversacion_id: res.datos.conversacion_id,
          asunto: `Chat con ${contacto.nombres}`,
          estado: 'ABIERTO',
          contacto_nombres: contacto.nombres,
          contacto_apellidos: contacto.apellidos,
          contacto_foto: contacto.foto_perfil,
          contacto_rol: contacto.rol_nombre,
          contacto_nivel: contacto.nivel_fidelidad,
          ultimo_mensaje: null,
          ultima_hora: null
        };
        setConversacionActiva(nuevaConv);
        setErrorChat('');
        cargarBandeja();
      }
    } catch (e) {
      alert(e.message || 'Error al iniciar conversación.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-3">
      {errorChat && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-bold flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorChat}</span>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex h-[680px]">
        <div className={`${conversacionActiva ? 'hidden md:flex' : 'flex'} w-full md:w-auto h-full`}>
          <ListaChatsWeb
            conversaciones={conversaciones}
            conversacionActivaId={conversacionActiva?.conversacion_id}
            alSeleccionarConversacion={(c) => setConversacionActiva(c)}
            alAbrirNuevoChat={() => setModalNuevoChatAbierto(true)}
            busqueda={busqueda}
            setBusqueda={setBusqueda}
          />
        </div>

        <div className={`${conversacionActiva ? 'flex' : 'hidden md:flex'} flex-1 h-full`}>
          <SalaChatWeb
            conversacion={conversacionActiva}
            mensajes={mensajes}
            miUsuario={usuario}
            nuevoMensaje={nuevoMensaje}
            setNuevoMensaje={setNuevoMensaje}
            alEnviar={handleEnviar}
            enviando={enviando}
            alVolver={() => setConversacionActiva(null)}
          />
        </div>

        <ModalNuevoChatWeb
          abierto={modalNuevoChatAbierto}
          alCerrar={() => setModalNuevoChatAbierto(false)}
          contactos={contactos}
          alSeleccionarContacto={handleIniciarChatConContacto}
        />
      </div>
    </div>
  );
};