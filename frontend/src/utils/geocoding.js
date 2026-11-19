function extraerDistritoYDireccion(addr, displayName, lat, lng) {
  if (!addr) {
    const corta = (displayName || '').split(',').slice(0, 2).join(', ').trim();
    return {
      distrito: 'Lima',
      direccion: corta || `Lat: ${Number(lat).toFixed(4)}, Lng: ${Number(lng).toFixed(4)}`
    };
  }

  const calle =
    addr.road ||
    addr.pedestrian ||
    addr.avenue ||
    addr.neighbourhood ||
    addr.suburb ||
    '';
  const numero = addr.house_number || '';

  const distrito =
    addr.city_district ||
    addr.suburb ||
    addr.town ||
    addr.city ||
    'Lima';

  let direccionFinal = '';
  if (calle && numero) {
    direccionFinal = `${calle} ${numero}`;
  } else if (calle) {
    direccionFinal = calle;
  } else if (displayName) {
    direccionFinal = displayName.split(',').slice(0, 2).join(', ').trim();
  } else {
    direccionFinal = `Lat: ${Number(lat).toFixed(4)}, Lng: ${Number(lng).toFixed(4)}`;
  }

  return { distrito, direccion: direccionFinal };
}

export async function buscarLugaresLima(consulta) {
  if (!consulta || !consulta.trim()) return [];
  try {
    const q = encodeURIComponent(`${consulta.trim()}, Lima, Peru`);
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=pe&limit=5&q=${q}`;
    const resp = await fetch(url, {
      headers: { 'Accept-Language': 'es' }
    });
    if (!resp.ok) return [];
    const data = await resp.json();

    return (data || [])
      .map((item) => {
        const lat = Number(item.lat);
        const lng = Number(item.lon);
        const { distrito, direccion } = extraerDistritoYDireccion(
          item.address,
          item.display_name,
          lat,
          lng
        );
        const titulo = (item.display_name || '').split(',').slice(0, 2).join(', ').trim();
        return {
          titulo: titulo || direccion,
          direccionCorta: direccion,
          distrito,
          lat,
          lng
        };
      })
      .filter((x) => x.lat && x.lng);
  } catch (e) {
    return [];
  }
}

export async function obtenerDireccionPorCoordenadas(lat, lng) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&zoom=18&lat=${lat}&lon=${lng}`;
    const resp = await fetch(url, {
      headers: { 'Accept-Language': 'es' }
    });
    if (!resp.ok) {
      return {
        distrito: 'Lima (Mapa)',
        direccion: `Lat: ${Number(lat).toFixed(4)}, Lng: ${Number(lng).toFixed(4)}`
      };
    }
    const data = await resp.json();
    return extraerDistritoYDireccion(data.address, data.display_name, lat, lng);
  } catch (e) {
    return {
      distrito: 'Lima (Mapa)',
      direccion: `Lat: ${Number(lat).toFixed(4)}, Lng: ${Number(lng).toFixed(4)}`
    };
  }
}