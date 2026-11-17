import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { X, Navigation, MapPin, Building2, CheckCircle2 } from 'lucide-react';

export const MapaRutaModal = ({ abierto, alCerrar, despacho, almacenCoordenadas }) => {
  const contenedorMapaRef = useRef(null);
  const mapaInstanciaRef = useRef(null);

  useEffect(() => {
    if (!abierto || !despacho || !contenedorMapaRef.current) return;

    // Coordenadas de Origen (Almacén Central en Jesús María)
    const latOrigen = almacenCoordenadas?.latitud_almacen || -12.074528;
    const lngOrigen = almacenCoordenadas?.longitud_almacen || -77.049448;

    // Coordenadas de Destino (Cliente)
    const latDestino = Number(despacho.latitud_destino) || -12.1245;
    const lngDestino = Number(despacho.longitud_destino) || -77.0298;

    // Si ya existía un mapa previo en la instancia, removerlo para evitar superposiciones
    if (mapaInstanciaRef.current) {
      mapaInstanciaRef.current.remove();
      mapaInstanciaRef.current = null;
    }

    // Inicializar mapa de Leaflet centrado entre ambos puntos
    const mapa = L.map(contenedorMapaRef.current).setView([latOrigen, lngOrigen], 13);
    mapaInstanciaRef.current = mapa;

    // Capa de OpenStreetMap de alta definición
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors | Jesús RC Toys S.A.C.'
    }).addTo(mapa);

    // Marcador 1: Almacén Central (Jesús María)
    const iconoAlmacen = L.divIcon({
      className: 'custom-warehouse-icon',
      html: `
        <div style="background-color: #0F172A; color: white; padding: 6px 12px; border-radius: 12px; font-weight: 800; font-size: 11px; border: 2px solid #E11D48; box-shadow: 0 4px 10px rgba(0,0,0,0.3); display: flex; align-items: center; gap: 4px; white-space: nowrap;">
          🏢 Almacén Jesús María
        </div>
      `,
      iconSize: [150, 36],
      iconAnchor: [75, 18]
    });

    const marcadorOrigen = L.marker([latOrigen, lngOrigen], { icon: iconoAlmacen }).addTo(mapa);
    marcadorOrigen.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px;">
        <strong style="color: #0F172A;">Almacén Central Jesús RC Toys</strong><br/>
        Av. Arnaldo Márquez 1250, Jesús María<br/>
        <em>Punto de despacho logístico oficial</em>
      </div>
    `);

    // Marcador 2: Destino del Cliente (Miraflores u otro distrito)
    const iconoCliente = L.divIcon({
      className: 'custom-client-icon',
      html: `
        <div style="background-color: #E11D48; color: white; padding: 6px 12px; border-radius: 12px; font-weight: 800; font-size: 11px; border: 2px solid white; box-shadow: 0 4px 10px rgba(225,29,72,0.4); display: flex; align-items: center; gap: 4px; white-space: nowrap;">
          📍 Destino: ${despacho.cliente_nombre ? despacho.cliente_nombre.split(' ')[0] : 'Cliente'}
        </div>
      `,
      iconSize: [140, 36],
      iconAnchor: [70, 18]
    });

    const marcadorDestino = L.marker([latDestino, lngDestino], { icon: iconoCliente }).addTo(mapa);
    marcadorDestino.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px;">
        <strong style="color: #E11D48;">Destino de Entrega</strong><br/>
        ${despacho.direccion_destino}<br/>
        Pedido: <strong>${despacho.codigo_pedido}</strong>
      </div>
    `);

    // Trazar línea de ruta geodésica (Haversine)
    const coordenadasRuta = [
      [latOrigen, lngOrigen],
      [latDestino, lngDestino]
    ];

    const lineaRuta = L.polyline(coordenadasRuta, {
      color: '#E11D48',
      weight: 4,
      dashArray: '8, 8',
      opacity: 0.8
    }).addTo(mapa);

    // Ajustar el zoom automáticamente para que ambos puntos se vean completos
    mapa.fitBounds(lineaRuta.getBounds(), { padding: [50, 50] });

    return () => {
      if (mapaInstanciaRef.current) {
        mapaInstanciaRef.current.remove();
        mapaInstanciaRef.current = null;
      }
    };
  }, [abierto, despacho, almacenCoordenadas]);

  if (!abierto || !despacho) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        
        {/* Encabezado del Modal */}
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl">
              <Navigation className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 tracking-tight">
                Ruta Logística GPS en Tiempo Real
              </h3>
              <p className="text-xs text-slate-500">
                Pedido: <span className="font-mono font-bold text-rose-600">{despacho.codigo_pedido}</span> — Cliente: {despacho.cliente_nombre}
              </p>
            </div>
          </div>

          <button
            onClick={alCerrar}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenedor del Mapa Leaflet */}
        <div 
          ref={contenedorMapaRef} 
          className="w-full h-[420px] rounded-2xl overflow-hidden border border-slate-200 shadow-inner z-0"
        />

        {/* Ficha Técnica Geodésica Flotante */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
          <div>
            <span className="text-slate-400 font-bold block mb-0.5">Punto de Partida:</span>
            <div className="font-extrabold text-slate-800 flex items-center space-x-1">
              <Building2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Jesús María (Almacén Central)</span>
            </div>
          </div>

          <div>
            <span className="text-slate-400 font-bold block mb-0.5">Destino de Entrega:</span>
            <div className="font-extrabold text-slate-800 flex items-center space-x-1">
              <MapPin className="w-3.5 h-3.5 text-rose-600" />
              <span className="truncate">{despacho.direccion_destino}</span>
            </div>
          </div>

          <div>
            <span className="text-slate-400 font-bold block mb-0.5">Distancia & Flete Liquidado:</span>
            <div className="font-black text-slate-900 text-sm">
              {despacho.distancia_km} km — <span className="text-rose-600">S/ {Number(despacho.costo_flete_calculado).toFixed(2)}</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};