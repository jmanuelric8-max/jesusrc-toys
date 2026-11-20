import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { apiFetch } from '../services/api';
import { buscarLugaresLima, obtenerDireccionPorCoordenadas } from '../utils/geocoding';
import { X, Search, MapPin, Navigation, Check, Crosshair } from 'lucide-react';

export const ModalSelectorMapaWeb = ({
  abierto,
  latInicial = -12.1245,
  lngInicial = -77.0298,
  alCerrar,
  alConfirmarUbicacion
}) => {
  const contenedorRef = useRef(null);
  const mapaRef = useRef(null);
  const marcadorRef = useRef(null);
  const lineaRef = useRef(null);

  const [consulta, setConsulta] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [sugerencias, setSugerencias] = useState([]);

  const [latActual, setLatActual] = useState(latInicial);
  const [lngActual, setLngActual] = useState(lngInicial);
  const [distritoActual, setDistritoActual] = useState('Miraflores');
  const [direccionActual, setDireccionActual] = useState('Toca el mapa o mueve el pin rojo...');
  const [distanciaKm, setDistanciaKm] = useState(0);
  const [fleteCalculado, setFleteCalculado] = useState(0);
  const [cargandoInfo, setCargandoInfo] = useState(false);

  const latTienda = -12.074528;
  const lngTienda = -77.049448;

  const actualizarCoordenadas = async (lat, lng, distritoPre = null, dirPre = null) => {
    setLatActual(lat);
    setLngActual(lng);
    setCargandoInfo(true);

    if (lineaRef.current) {
      lineaRef.current.setLatLngs([
        [latTienda, lngTienda],
        [lat, lng]
      ]);
    }

    try {
      if (distritoPre && dirPre) {
        setDistritoActual(distritoPre);
        setDireccionActual(dirPre);
      } else {
        const info = await obtenerDireccionPorCoordenadas(lat, lng);
        setDistritoActual(info.distrito);
        setDireccionActual(info.direccion);
      }

      const res = await apiFetch(`/ventas/calcular-flete?lat=${lat}&lng=${lng}`);
      if (res.exito && res.datos) {
        setDistanciaKm(Number(res.datos.distancia_km));
        setFleteCalculado(Number(res.datos.total_flete));
      }
    } catch (e) {
    } finally {
      setCargandoInfo(false);
    }
  };

  useEffect(() => {
    if (!abierto || !contenedorRef.current) return;

    if (mapaRef.current) {
      mapaRef.current.remove();
      mapaRef.current = null;
    }

    const mapa = L.map(contenedorRef.current, {
      zoomControl: true,
      attributionControl: false
    }).setView([latInicial, lngInicial], 15);
    mapaRef.current = mapa;

    L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    }).addTo(mapa);

    const iconoTienda = L.divIcon({
      className: 'tienda-pin-web',
      html: `<div style="background:#0F172A;color:#fff;padding:4px 8px;border-radius:10px;font-size:10px;font-weight:800;border:2px solid #E11D48;white-space:nowrap;box-shadow:0 3px 8px rgba(0,0,0,0.35);">🏪 Tienda Central</div>`,
      iconSize: [110, 24],
      iconAnchor: [55, 12]
    });
    L.marker([latTienda, lngTienda], { icon: iconoTienda }).addTo(mapa);

    const iconoCliente = L.divIcon({
      className: 'cliente-pin-web',
      html: `
        <div style="position:relative;transform:translate(-50%,-100%);text-align:center;">
          <div style="background:#E11D48;color:white;width:36px;height:36px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(225,29,72,0.6);border:2px solid white;">
            <span style="transform:rotate(45deg);font-size:16px;">📍</span>
          </div>
          <div style="width:10px;height:4px;background:rgba(0,0,0,0.3);border-radius:50%;margin:-2px auto 0 auto;"></div>
        </div>
      `,
      iconSize: [36, 42],
      iconAnchor: [18, 42]
    });

    const marcador = L.marker([latInicial, lngInicial], {
      icon: iconoCliente,
      draggable: true
    }).addTo(mapa);
    marcadorRef.current = marcador;

    const linea = L.polyline(
      [
        [latTienda, lngTienda],
        [latInicial, lngInicial]
      ],
      { color: '#E11D48', weight: 3, dashArray: '6, 8', opacity: 0.7 }
    ).addTo(mapa);
    lineaRef.current = linea;

    marcador.on('dragend', () => {
      const pos = marcador.getLatLng();
      actualizarCoordenadas(pos.lat, pos.lng);
    });

    mapa.on('click', (e) => {
      marcador.setLatLng(e.latlng);
      actualizarCoordenadas(e.latlng.lat, e.latlng.lng);
    });

    actualizarCoordenadas(latInicial, lngInicial);

    setTimeout(() => mapa.invalidateSize(), 150);
    setTimeout(() => mapa.invalidateSize(), 450);

    return () => {
      if (mapaRef.current) {
        mapaRef.current.remove();
        mapaRef.current = null;
      }
    };
  }, [abierto]);

  if (!abierto) return null;

  const moverPinYMapa = (lat, lng, distPre = null, dirPre = null) => {
    if (marcadorRef.current && mapaRef.current) {
      marcadorRef.current.setLatLng([lat, lng]);
      mapaRef.current.flyTo([lat, lng], 16);
    }
    actualizarCoordenadas(lat, lng, distPre, dirPre);
  };

  const handleBuscar = async (e) => {
    e.preventDefault();
    if (!consulta.trim()) return;
    setBuscando(true);
    const res = await buscarLugaresLima(consulta);
    setSugerencias(res);
    setBuscando(false);
  };

  const handleDetectarGps = () => {
    if (!navigator.geolocation) return;
    setCargandoInfo(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        moverPinYMapa(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setCargandoInfo(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[92dvh]">
        
        {/* Cabecera + Buscador estilo Google Maps */}
        <div className="bg-slate-900 text-white p-3.5 sm:p-4 space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center space-x-2 min-w-0">
              <Navigation className="w-5 h-5 text-rose-400 shrink-0" />
              <h3 className="font-black text-xs sm:text-sm tracking-tight truncate">Elige tu Ubicación Exacta en el Mapa</h3>
            </div>
            <button
              type="button"
              onClick={alCerrar}
              className="p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleBuscar} className="flex space-x-2">
            <input
              type="text"
              placeholder="Buscar calle, av. o distrito..."
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              className="flex-1 min-w-0 px-3.5 py-2.5 bg-white text-slate-900 rounded-xl text-xs font-semibold placeholder-slate-400"
            />
            <button
              type="submit"
              disabled={buscando || !consulta.trim()}
              className="px-3.5 sm:px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 transition disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline">{buscando ? '...' : 'Buscar'}</span>
            </button>
          </form>
        </div>

        {/* Lista de Sugerencias */}
        {sugerencias.length > 0 && (
          <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 bg-slate-50 border-b border-slate-200 shrink-0">
            {sugerencias.map((lug, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSugerencias([]);
                  setConsulta(lug.titulo);
                  moverPinYMapa(lug.lat, lug.lng, lug.distrito, lug.direccionCorta);
                }}
                className="w-full text-left px-4 py-2.5 hover:bg-rose-50 transition flex items-center space-x-2.5 cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{lug.titulo}</div>
                  <div className="text-[10px] text-slate-500">{lug.distrito}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Contenedor del Mapa */}
        <div className="relative flex-1 min-h-[240px] bg-slate-100">
          <div ref={contenedorRef} className="w-full h-[42vh] min-h-[240px] sm:h-[360px] z-0" />
          <button
            type="button"
            onClick={handleDetectarGps}
            title="Usar mi ubicación GPS actual"
            className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-[400] px-3 py-2.5 bg-white hover:bg-slate-50 text-slate-900 rounded-2xl shadow-xl border border-slate-200 flex items-center space-x-1.5 text-xs font-bold cursor-pointer"
          >
            <Crosshair className="w-4 h-4 text-rose-600" />
            <span>Mi GPS</span>
          </button>
        </div>

        {/* Pie con dirección detectada, flete y confirmación */}
        <div className="p-3.5 sm:p-4 bg-white border-t border-slate-200 space-y-3 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
            <div className="min-w-0">
              <div className="text-xs font-black text-slate-900">{distritoActual}</div>
              <div className="text-xs text-slate-500 truncate">
                {cargandoInfo ? 'Calculando dirección y tarifa...' : direccionActual}
              </div>
            </div>

            <div className="sm:text-right shrink-0 flex sm:block items-center justify-between">
              <div className="text-[10px] text-slate-400 font-bold uppercase">Envío estimado</div>
              <div className="text-sm font-black text-rose-600 font-mono">
                {cargandoInfo ? '...' : `${distanciaKm} km • S/ ${fleteCalculado.toFixed(2)}`}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={cargandoInfo}
            onClick={() =>
              alConfirmarUbicacion({
                distrito: distritoActual,
                direccion: direccionActual,
                lat: latActual,
                lng: lngActual,
                distanciaKm,
                flete: fleteCalculado
              })
            }
            className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-rose-600/30 disabled:opacity-50 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Confirmar esta Ubicación</span>
          </button>
        </div>

      </div>
    </div>
  );
};