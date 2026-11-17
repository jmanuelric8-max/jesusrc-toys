import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { HistorialComprasTab } from '../components/HistorialComprasTab';
import { PackagePlus, Receipt, Plus, Trash2, CheckCircle, ArrowRight, History } from 'lucide-react';

export const ComprasView = () => {
  const [pestaña, setPestaña] = useState('registrar');
  const [proveedores, setProveedores] = useState([]);
  const [juguetes, setJuguetes] = useState([]);

  const [proveedorId, setProveedorId] = useState('');
  const [tipoComprobante, setTipoComprobante] = useState('FACTURA');
  const [serie, setSerie] = useState('F001');
  const [numero, setNumero] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [observaciones, setObservaciones] = useState('');

  const [jugueteSeleccionado, setJugueteSeleccionado] = useState('');
  const [cantidad, setCantidad] = useState(10);
  const [costoUnitario, setCostoUnitario] = useState('');
  const [items, setItems] = useState([]);

  const [cargando, setCargando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  useEffect(() => {
    apiFetch('/proveedores').then(r => r.exito && setProveedores(r.datos));
    apiFetch('/juguetes').then(r => r.exito && setJuguetes(r.datos));
  }, []);

  const agregarItem = (e) => {
    e.preventDefault();
    if (!jugueteSeleccionado || cantidad <= 0 || Number(costoUnitario) <= 0) {
      return alert('Complete producto, cantidad y costo unitario válidos.');
    }

    const prod = juguetes.find(j => j.id === Number(jugueteSeleccionado));
    if (!prod) return;

    setItems([...items, {
      juguete_id: prod.id,
      nombre: prod.nombre,
      marca: prod.marca,
      sku: prod.codigo_sku,
      cantidad: Number(cantidad),
      costo_unitario: Number(costoUnitario),
      subtotal: Number(cantidad) * Number(costoUnitario)
    }]);

    setJugueteSeleccionado('');
    setCantidad(10);
    setCostoUnitario('');
  };

  const eliminarItem = (index) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const subtotalGravado = items.reduce((sum, it) => sum + it.subtotal, 0);
  const igv = subtotalGravado * 0.18;
  const totalFactura = subtotalGravado + igv;

  const procesarCompra = async () => {
    if (!proveedorId || !serie.trim() || !numero.trim() || items.length === 0) {
      return alert('Complete los datos del comprobante y al menos un producto a ingresar.');
    }

    setCargando(true);
    try {
      const payload = {
        proveedor_id: Number(proveedorId),
        tipo_comprobante: tipoComprobante,
        serie_comprobante: serie.trim(),
        numero_comprobante: numero.trim(),
        fecha_emision: fecha,
        observaciones,
        items: items.map(it => ({
          juguete_id: it.juguete_id,
          cantidad: it.cantidad,
          costo_unitario: it.costo_unitario
        }))
      };

      const res = await apiFetch('/compras', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (res.exito) {
        setMensajeExito(`¡Abastecimiento registrado con éxito! Factura ${serie}-${numero}. Stock incrementado e ingresado en Kardex.`);
        setItems([]);
        setNumero('');
        setObservaciones('');
        apiFetch('/juguetes').then(r => r.exito && setJuguetes(r.datos));
        setTimeout(() => setMensajeExito(''), 6000);
      }
    } catch (err) {
      alert(err.message || 'Error procesando abastecimiento.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <PackagePlus className="w-7 h-7 text-rose-600" />
            <span>Abastecimiento y Entrada de Almacén</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Recepción de compras a proveedores autorizados e historial detallado de comprobantes.
          </p>
        </div>

        <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs text-xs font-bold">
          <button
            type="button"
            onClick={() => setPestaña('registrar')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer ${
              pestaña === 'registrar' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <PackagePlus className="w-3.5 h-3.5" />
            <span>Registrar Compra</span>
          </button>
          <button
            type="button"
            onClick={() => setPestaña('historial')}
            className={`px-4 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer ${
              pestaña === 'historial' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Historial de Compras</span>
          </button>
        </div>
      </div>

      {mensajeExito && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center space-x-2 animate-in fade-in">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{mensajeExito}</span>
        </div>
      )}

      {pestaña === 'historial' ? (
        <HistorialComprasTab />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
            <h3 className="font-extrabold text-sm text-slate-900 border-b pb-2">1. Datos del Comprobante Fiscal</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Proveedor Oficial</label>
                <select
                  value={proveedorId}
                  onChange={(e) => setProveedorId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                >
                  <option value="">-- Seleccionar Proveedor --</option>
                  {proveedores.map(p => (
                    <option key={p.id} value={p.id}>{p.razon_social} (RUC: {p.ruc})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Comprobante</label>
                <select
                  value={tipoComprobante}
                  onChange={(e) => setTipoComprobante(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                >
                  <option value="FACTURA">Factura Comercial</option>
                  <option value="GUIA_REMISION">Guía de Remisión</option>
                  <option value="BOLETA">Boleta de Compra</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Serie y Número</label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    placeholder="F001"
                    value={serie}
                    onChange={(e) => setSerie(e.target.value)}
                    className="w-24 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono uppercase"
                  />
                  <input
                    type="text"
                    placeholder="0004521"
                    value={numero}
                    onChange={(e) => setNumero(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Fecha de Emisión</label>
                <input
                  type="date"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                />
              </div>
            </div>

            <h3 className="font-extrabold text-sm text-slate-900 border-b pb-2 pt-2">2. Ítems para Abastecer Inventario</h3>
            
            <form onSubmit={agregarItem} className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Juguete a Reponer</label>
                <select
                  value={jugueteSeleccionado}
                  onChange={(e) => setJugueteSeleccionado(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                >
                  <option value="">-- Seleccionar Juguete --</option>
                  {juguetes.map(j => (
                    <option key={j.id} value={j.id}>{j.nombre} (Stock actual: {j.stock_actual})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Cantidad (Unid.)</label>
                <input
                  type="number"
                  min="1"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Costo Unit. (S/)</label>
                <div className="flex space-x-1">
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={costoUnitario}
                    onChange={(e) => setCostoUnitario(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                  />
                  <button type="submit" className="px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </form>

            <div className="border border-slate-100 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 text-[10px] font-extrabold uppercase">
                  <tr>
                    <th className="p-3">Juguete</th>
                    <th className="p-3 text-center">Cantidad</th>
                    <th className="p-3 text-right">Costo Unit.</th>
                    <th className="p-3 text-right">Subtotal</th>
                    <th className="p-3 text-center">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.length === 0 ? (
                    <tr><td colSpan="5" className="p-4 text-center text-slate-400">No ha agregado ítems a esta orden.</td></tr>
                  ) : (
                    items.map((it, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-800">{it.nombre}</td>
                        <td className="p-3 text-center font-extrabold text-emerald-600">+{it.cantidad} un.</td>
                        <td className="p-3 text-right font-mono">S/ {it.costo_unitario.toFixed(2)}</td>
                        <td className="p-3 text-right font-mono font-bold">S/ {it.subtotal.toFixed(2)}</td>
                        <td className="p-3 text-center">
                          <button onClick={() => eliminarItem(idx)} className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="font-extrabold text-sm text-slate-900 border-b pb-2 flex items-center space-x-2">
                <Receipt className="w-4 h-4 text-rose-600" />
                <span>Liquidación SUNAT (IGV 18%)</span>
              </h3>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Base Imponible (Gravado):</span>
                  <span className="font-mono font-bold">S/ {subtotalGravado.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>IGV Oficial (18%):</span>
                  <span className="font-mono font-bold text-rose-600">S/ {igv.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-base font-black text-slate-900 pt-3 border-t">
                  <span>TOTAL FACTURA:</span>
                  <span className="font-mono text-emerald-700">S/ {totalFactura.toFixed(2)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notas / Guía de Transporte</label>
                <textarea
                  rows="3"
                  placeholder="Observaciones de almacén, sello de recepción..."
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                ></textarea>
              </div>
            </div>

            <button
              onClick={procesarCompra}
              disabled={cargando || items.length === 0}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition shadow-lg shadow-emerald-600/20 disabled:opacity-50 flex items-center justify-center space-x-2 cursor-pointer"
            >
              <span>{cargando ? 'Procesando Entrada...' : 'Ingresar al Almacén & Kardex'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};