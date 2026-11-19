import React, { useRef, useState } from 'react';
import { 
  Truck, Tag, Smartphone, Banknote, Award, Building2, 
  Upload, CheckCircle2, FileText, Map, Crosshair, Copy, Check 
} from 'lucide-react';

export const BolsaCheckoutFormWeb = ({
  distritos,
  distritoSeleccionado,
  onSeleccionarDistrito,
  onAbrirMapaClick,
  onDetectarGpsClick,
  fleteCalculado,
  calculandoFlete,
  direccionExacta,
  setDireccionExacta,
  referenciaEntrega,
  setReferenciaEntrega,
  puntosDisponibles,
  solesPorPunto,
  usarPuntos,
  setUsarPuntos,
  codigoCupon,
  setCodigoCupon,
  descuentoCupon,
  mensajeCupon,
  validandoCupon,
  onValidarCupon,
  tipoComprobante,
  setTipoComprobante,
  metodoPago,
  setMetodoPago,
  numeroOperacion,
  setNumeroOperacion,
  telefonoEmpresa,
  nombreEmpresa = 'JJ Toys',
  totalAPagar = 0,
  voucherUrl,
  subiendoVoucher,
  onSubirVoucher
}) => {
  const voucherInputRef = useRef(null);
  const [telCopiado, setTelCopiado] = useState(false);

  const esDistritoPersonalizado = !distritos.some((d) => d.nombre === distritoSeleccionado.nombre);
  const esBilletera = metodoPago === 'YAPE' || metodoPago === 'PLIN';
  const qrPagoData = `${metodoPago}|${telefonoEmpresa}|MONTO:S/${Number(totalAPagar).toFixed(2)}|${nombreEmpresa}`;
  const qrPagoUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(qrPagoData)}`;

  const copiarTelefono = () => {
    navigator.clipboard.writeText(telefonoEmpresa);
    setTelCopiado(true);
    setTimeout(() => setTelCopiado(false), 2000);
  };

  return (
    <>
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <label className="text-[11px] font-bold text-slate-700 flex items-center space-x-1">
            <Truck className="w-3.5 h-3.5 text-rose-600" />
            <span>Destino de Entrega:</span>
          </label>

          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              onClick={onAbrirMapaClick}
              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-bold flex items-center space-x-1 shadow-xs cursor-pointer"
            >
              <Map className="w-3 h-3" />
              <span>Elegir en Mapa</span>
            </button>
            <button
              type="button"
              onClick={onDetectarGpsClick}
              className="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[10px] font-bold flex items-center space-x-1 cursor-pointer"
              title="Detectar mi GPS actual"
            >
              <Crosshair className="w-3 h-3 text-rose-400" />
              <span>GPS</span>
            </button>
          </div>
        </div>

        <select
          value={distritoSeleccionado.nombre}
          onChange={(e) => {
            const dist = distritos.find((d) => d.nombre === e.target.value);
            if (dist) onSeleccionarDistrito(dist);
          }}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
        >
          {esDistritoPersonalizado && (
            <option value={distritoSeleccionado.nombre}>
              📍 {distritoSeleccionado.nombre} ({distritoSeleccionado.distKm} km)
            </option>
          )}
          {distritos.map((d) => (
            <option key={d.nombre} value={d.nombre}>
              {d.nombre} ({d.distKm} km)
            </option>
          ))}
        </select>

        <div className="text-[10px] font-bold text-slate-500 flex justify-between px-1">
          <span>Tarifa geodésica calculada:</span>
          <span className="text-rose-600 font-mono">
            {calculandoFlete ? 'Calculando...' : fleteCalculado === 0 ? 'Gratis en Almacén' : `S/ ${fleteCalculado.toFixed(2)}`}
          </span>
        </div>

        <input
          type="text"
          required
          placeholder="Dirección exacta (Calle, número, departamento)..."
          value={direccionExacta}
          onChange={(e) => setDireccionExacta(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
        />

        <input
          type="text"
          placeholder="Referencia de entrega (Opcional)..."
          value={referenciaEntrega}
          onChange={(e) => setReferenciaEntrega(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white"
        />
      </div>

      {puntosDisponibles > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <Award className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <div className="text-xs font-black text-amber-950">Canjear Puntos Club</div>
              <div className="text-[10px] font-bold text-amber-800">
                Tienes {puntosDisponibles} pts = S/ {(puntosDisponibles * solesPorPunto).toFixed(2)} de dcto.
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setUsarPuntos(!usarPuntos)}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition cursor-pointer shrink-0 ${
              usarPuntos
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-white text-amber-900 border border-amber-300 hover:bg-amber-100'
            }`}
          >
            {usarPuntos ? 'Aplicado' : 'Usar Puntos'}
          </button>
        </div>
      )}

      <form onSubmit={onValidarCupon} className="space-y-1.5 pt-2 border-t border-slate-100">
        <label className="text-[11px] font-bold text-slate-700 flex items-center space-x-1">
          <Tag className="w-3.5 h-3.5 text-rose-600" />
          <span>¿Tienes un Cupón?</span>
        </label>
        <div className="flex space-x-2">
          <input
            type="text"
            placeholder="Ej: BIENVENIDO2026"
            value={codigoCupon}
            onChange={(e) => setCodigoCupon(e.target.value.toUpperCase())}
            className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono uppercase font-bold"
          />
          <button
            type="submit"
            disabled={validandoCupon || !codigoCupon.trim()}
            className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition disabled:opacity-50 cursor-pointer"
          >
            {validandoCupon ? '...' : 'Aplicar'}
          </button>
        </div>
        {mensajeCupon && (
          <span className={`text-[10px] font-bold block ${descuentoCupon > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {mensajeCupon}
          </span>
        )}
      </form>

      <div className="space-y-2 pt-2 border-t border-slate-100">
        <span className="text-[11px] font-bold text-slate-700 flex items-center space-x-1">
          <FileText className="w-3.5 h-3.5 text-rose-600" />
          <span>Comprobante Electrónico:</span>
        </span>
        <div className="grid grid-cols-2 gap-2">
          {['BOLETA', 'FACTURA'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTipoComprobante(t)}
              className={`py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                tipoComprobante === t ? 'bg-slate-900 border-slate-900 text-white' : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-slate-100">
        <span className="text-[11px] font-bold text-slate-700 block">Forma de Pago:</span>
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: 'YAPE', label: 'Yape', icon: Smartphone },
            { id: 'PLIN', label: 'Plin', icon: Smartphone },
            { id: 'TRANSFERENCIA', label: 'Transferencia', icon: Building2 },
            { id: 'EFECTIVO', label: 'Contra Entrega', icon: Banknote }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setMetodoPago(id)}
              className={`p-2 rounded-xl border text-xs font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer ${
                metodoPago === id ? 'bg-rose-50 border-rose-600 text-rose-600' : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {metodoPago !== 'EFECTIVO' && (
          <div className={`p-3.5 rounded-2xl border text-xs space-y-3 ${
            metodoPago === 'YAPE'
              ? 'bg-purple-50 border-purple-200'
              : metodoPago === 'PLIN'
              ? 'bg-cyan-50 border-cyan-200'
              : 'bg-slate-50 border-slate-200'
          }`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-500 block">
                  Cuenta oficial ({metodoPago})
                </span>
                <span className="font-mono text-sm font-black text-slate-900">
                  {telefonoEmpresa}
                </span>
              </div>

              <button
                type="button"
                onClick={copiarTelefono}
                className="px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-[10px] font-bold text-slate-800 flex items-center space-x-1 cursor-pointer"
              >
                {telCopiado ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{telCopiado ? 'Copiado' : 'Copiar N°'}</span>
              </button>
            </div>

            {esBilletera && (
              <div className="bg-white rounded-2xl p-3 border border-slate-200 flex flex-col items-center text-center space-y-1.5 shadow-xs">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black text-white ${
                  metodoPago === 'YAPE' ? 'bg-purple-700' : 'bg-cyan-600'
                }`}>
                  Escanea este QR con tu {metodoPago}
                </span>
                <img
                  src={qrPagoUrl}
                  alt={`QR ${metodoPago}`}
                  className="w-32 h-32 object-contain border border-slate-100 rounded-xl p-1"
                />
                <span className="text-[11px] font-black text-slate-900 font-mono">
                  Monto exacto: S/ {Number(totalAPagar).toFixed(2)}
                </span>
              </div>
            )}

            <input
              type="text"
              required
              placeholder="Nº de operación bancaria..."
              value={numeroOperacion}
              onChange={(e) => setNumeroOperacion(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold"
            />

            <input
              type="file"
              ref={voucherInputRef}
              onChange={onSubirVoucher}
              accept="image/png, image/jpeg, image/jpg, image/webp"
              className="hidden"
            />

            <button
              type="button"
              onClick={() => voucherInputRef.current?.click()}
              disabled={subiendoVoucher}
              className="w-full py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 rounded-xl text-[11px] font-bold transition flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50"
            >
              {voucherUrl ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Upload className="w-3.5 h-3.5" />}
              <span>
                {subiendoVoucher
                  ? 'Subiendo captura...'
                  : voucherUrl
                  ? 'Captura adjuntada (Cambiar)'
                  : 'Adjuntar Captura del Voucher (Opcional)'}
              </span>
            </button>

            {voucherUrl && (
              <div className="flex justify-center pt-1">
                <img src={voucherUrl} alt="Voucher adjunto" className="h-24 rounded-lg border border-slate-200 object-contain bg-white p-1" />
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};