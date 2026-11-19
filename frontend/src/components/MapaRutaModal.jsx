import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { 
  X, 
  Navigation, 
  MapPin, 
  Building2, 
  ExternalLink, 
  Phone, 
  UserCheck 
} from 'lucide-react';

export const MapaRutaModal = ({ abierto, alCerrar, despacho, almacenCoordenadas }) => {
  const contenedorMapaRef = useRef(null);
  const mapaInstanciaRef = useRef(null);

  useEffect(() => {
    if (!abierto || !despacho || !contenedorMapaRef.current) return;

    // Coordenadas de Origen (Almacén Central en Jesús María)
    const latOrigen = Number(almacenCoordenadas?.latitud_almacen) || -12.074528;
    const lngOrigen = Number(almacenCoordenadas?.longitud_almacen) || -77.049448;

    // Coordenadas de Destino fijadas por el cliente
    const latDestino = Number(despacho.latitud_destino) || -12.124500;
    const lngDestino = Number(despacho.longitud_destino) || -77.029800;

    // Limpiar mapa previo si existía
    if (mapaInstanciaRef.current) {
      mapaInstanciaRef.current.remove();
      mapaInstanciaRef.current = null;
    }

    // Inicializar mapa de Leaflet centrado entre ambos puntos
    const mapa = L.map(contenedorMapaRef.current, {
      zoomControl: true,
      attributionControl: false
    }).setView([latOrigen, lngOrigen], 13);
    mapaInstanciaRef.current = mapa;

    // Capa nativa de Google Maps (mt1.google.com) - Mismo mapa de la App móvil
    L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    }).addTo(mapa);

    // 1. Marcador Almacén Central (Jesús María)
    const iconoAlmacen = L.divIcon({
      className: 'custom-warehouse-pin',
      html: `
        <div style="background-color: #0F172A; color: white; padding: 5px 10px; border-radius: 10px; font-weight: 800; font-size: 11px; border: 2px solid #E11D48; box-shadow: 0 4px 10px rgba(0,0,0,0.35); display: flex; align-items: center; gap: 4px; white-space: nowrap;">
          🏪 Tienda Jesús María
        </div>
      `,
      iconSize: [140, 28],
      iconAnchor: [70, 14]
    });

    const marcadorOrigen = L.marker([latOrigen, lngOrigen], { icon: iconoAlmacen }).addTo(mapa);
    marcadorOrigen.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px; line-height: 1.4;">
        <strong style="color: #0F172A;">Almacén Central Jesús RC Toys</strong><br/>
        Av. Arnaldo Márquez 1250, Jesús María<br/>
        <em style="color: #E11D48;">Punto oficial de despacho</em>
      </div>
    `);

    // 2. Marcador Destino del Cliente (Pin rojo interactivo estilo Google Maps)
    const iconoCliente = L.divIcon({
      className: 'custom-client-pin',
      html: `
        <div style="position: relative; transform: translate(-50%, -100%); text-align: center;">
          <div style="background-color: #E11D48; color: white; padding: 6px 12px; border-radius: 12px; font-weight: 800; font-size: 11px; border: 2px solid white; box-shadow: 0 4px 12px rgba(225,29,72,0.6); display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;">
            📍 Entrega: ${despacho.cliente_nombre ? despacho.cliente_nombre.split(' ')[0] : 'Cliente'}
          </div>
          <div style="width: 10px; height: 5px; background: rgba(0,0,0,0.35); border-radius: 50%; margin: 2px auto 0 auto;"></div>
        </div>
      `,
      iconSize: [150, 38],
      iconAnchor: [75, 38]
    });

    const marcadorDestino = L.marker([latDestino, lngDestino], { icon: iconoCliente }).addTo(mapa);
    marcadorDestino.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px; line-height: 1.4;">
        <strong style="color: #E11D48;">Lugar de Entrega del Cliente</strong><br/>
        <strong>Dirección:</strong> ${despacho.direccion_destino}<br/>
        <strong>Pedido:</strong> ${despacho.codigo_pedido}<br/>
        ${despacho.referencia_destino ? `<em>Ref: ${despacho.referencia_destino}</em>` : ''}
      </div>
    `);

    // 3. Trazo de Ruta Geodésica Haversine conectando origen y destino
    const coordenadasRuta = [
      [latOrigen, lngOrigen],
      [latDestino, lngDestino]
    ];

    const lineaRuta = L.polyline(coordenadasRuta, {
      color: '#E11D48',
      weight: 4,
      dashArray: '8, 8',
      opacity: 0.85
    }).addTo(mapa);

    // Ajustar encuadre para ver ambos puntos completos
    mapa.fitBounds(lineaRuta.getBounds(), { padding: [50, 50] });

    // Asegurar recálculo de tamaño al abrir el modal
    setTimeout(() => mapa.invalidateSize(), 150);
    setTimeout(() => mapa.invalidateSize(), 500);

    return () => {
      if (mapaInstanciaRef.current) {
        mapaInstanciaRef.current.remove();
        mapaInstanciaRef.current = null;
      }
    };
  }, [abierto, despacho, almacenCoordenadas]);

  if (!abierto || !despacho) return null;

  const latOrigen = Number(almacenCoordenadas?.latitud_almacen) || -12.074528;
  const lngOrigen = Number(almacenCoordenadas?.longitud_almacen) || -77.049448;
  const latDestino = Number(despacho.latitud_destino) || -12.124500;
  const lngDestino = Number(despacho.longitud_destino) || -77.029800;

  const abrirGoogleMapsExterno = () => {
    const url = `https://www.google.com/maps/dir/?api=1&origin=${latOrigen},${lngOrigen}&destination=${latDestino},${lngDestino}&travelmode=driving`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[92vh] flex flex-col justify-between">
        
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl">
              <Navigation className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 tracking-tight">
                Ruta Logística GPS en Vivo (Google Maps)
              </h3>
              <p className="text-xs text-slate-500">
                Pedido: <span className="font-mono font-bold text-rose-600">{despacho.codigo_pedido}</span> — Cliente: <strong>{despacho.cliente_nombre}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={abrirGoogleMapsExterno}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1 shadow-xs cursor-pointer"
              title="Abrir navegación vehicular en Google Maps"
            >
              <ExternalLink className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">Navegar en Google Maps</span>
            </button>

            <button
              onClick={alCerrar}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Contenedor del Mapa Leaflet con capas Google Maps */}
        <div 
          ref={contenedorMapaRef} 
          className="w-full h-[400px] rounded-2xl overflow-hidden border border-slate-200 shadow-inner z-0 bg-slate-100"
        />

        {/* Ficha Técnica de Despacho y Flete */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
          <div>
            <span className="text-slate-400 font-bold block mb-0.5">Punto de Partida:</span>
            <div className="font-extrabold text-slate-800 flex items-center space-x-1">
              <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Jesús María (Almacén Central)</span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
              Lat: {latOrigen.toFixed(4)}, Lng: {lngOrigen.toFixed(4)}
            </div>
          </div>

          <div>
            <span className="text-slate-400 font-bold block mb-0.5">Destino Seleccionado por Cliente:</span>
            <div className="font-extrabold text-slate-800 flex items-start space-x-1">
              <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
              <span className="line-clamp-2">{despacho.direccion_destino}</span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
              Lat: {latDestino.toFixed(4)}, Lng: {lngDestino.toFixed(4)}
            </div>
          </div>

          <div>
            <span className="text-slate-400 font-bold block mb-0.5">Cálculo Haversine & Flete:</span>
            <div className="font-black text-slate-900 text-sm">
              {despacho.distancia_km} km — <span className="text-rose-600">S/ {Number(despacho.costo_flete_calculado).toFixed(2)}</span>
            </div>
            {despacho.repartidor_asignado ? (
              <div className="text-[11px] text-emerald-700 font-bold mt-1 flex items-center space-x-1">
                <UserCheck className="w-3.5 h-3.5" />
                <span>Courier: {despacho.repartidor_asignado} ({despacho.telefono_repartidor || 'S/N'})</span>
              </div>
            ) : (
              <span className="text-[10px] text-amber-600 font-bold block mt-1">
                Motorizado aún no asignado
              </span>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};