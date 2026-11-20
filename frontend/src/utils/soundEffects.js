let audioCtx = null;

function obtenerAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function estaSilenciado() {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('sonido_toys_silenciado') === 'true';
}

export function alternarSilencio() {
  if (typeof window === 'undefined') return false;
  const nuevo = !estaSilenciado();
  localStorage.setItem('sonido_toys_silenciado', String(nuevo));
  window.dispatchEvent(new CustomEvent('cambio_silencio_toys', { detail: nuevo }));
  return nuevo;
}

// Sonido "Pop" suave para botones y selecciones
export function sonidoPop() {
  if (estaSilenciado()) return;
  const ctx = obtenerAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(840, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  } catch {}
}

// Sonido "Éxito / Chime" ascendente para compras, cupones o ruleta
export function sonidoExito() {
  if (estaSilenciado()) return;
  const ctx = obtenerAudioContext();
  if (!ctx) return;

  try {
    const notas = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notas.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.06);

      gain.gain.setValueAtTime(0.06, ctx.currentTime + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.06 + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + idx * 0.06);
      osc.stop(ctx.currentTime + idx * 0.06 + 0.22);
    });
  } catch {}
}

// Campanilla festiva al completar pedido o confeti
export function sonidoCampana() {
  if (estaSilenciado()) return;
  const ctx = obtenerAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1174.66, ctx.currentTime); // D6
    osc.frequency.exponentialRampToValueAtTime(1760.0, ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {}
}

// Sonido sutil para advertencias o límites
export function sonidoAviso() {
  if (estaSilenciado()) return;
  const ctx = obtenerAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {}
}