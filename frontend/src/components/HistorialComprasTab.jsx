import React, { useState, useEffect } from 'react';
import { apiFetch } from '../services/api';
import { Receipt, Eye, X, Building2, Calendar, FileText } from 'lucide-react';

export const HistorialComprasTab = () => {
  const [compras, setCompras] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [detalleCompra, setDetalleCompra] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  useEffect(() => {
    cargarHistorial();
  }, []);

  const cargarHistorial = async () => {
    setCargando(true);
    try {
      const res = await apiFetch('/compras');
      if (res.exito && res.datos) {
        setCompras(res.datos);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const abrirDetalle = async (compraId) => {
    setCargandoDetalle(true);
    setDetalleCompra({ id: compraId });
    try {
      const res = await apiFetch(`/compras/detalle?id=${compraId}`);
      if (res.exito && res.datos) {
        setDetalleCompra(res.datos);
      }
    } catch (err) {
      alert(err.message || 'No se pudo cargar el detalle de la compra.');
      setDetalleCompra(null);
    } finally {
      setCargandoDetalle(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b bg-slate-50 flex items-center justify-between">
        <span className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center space-x-2">
          <Receipt className="w-4 h-4 text-rose-600" />
          <span>Comprobantes de Abastecimiento Registrados ({compras.length})</span>
        </span>
        <button
          type="button"
          onClick={cargarHistorial}
          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-[11px] font-bold transition cursor-pointer"
        >
          Actualizar
        </button>
      </div>

      {cargando ? (
        <div className="text-center py-16 text-xs text-slate-500 font-semibold">
          Consultando órdenes de compra en MySQL...
        </div>
      ) : compras.length === 0 ? (
        <div className="p-12 text-center text-slate-400 text-xs">
          Aún no existen compras registradas a proveedores.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900 text-white uppercase text-[10px] tracking-wider font-extrabold">
              <tr>
                <th className="py-3.5 px-4">Comprobante</th>
                <th className="py-3.5 px-4">Fecha Emisión</th>
                <th className="py-3.5 px-4">Proveedor / RUC</th>
                <th className="py-3.5 px-4">Almacenero</th>
                <th className="py-3.5 px-4 text-right">Gravado</th>
                <th className="py-3.5 px-4 text-right">IGV 18%</th>
                <th className="py-3.5 px-4 text-right">Total Compra</th>
                <th className="py-3.5 px-4 text-center">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {compras.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3.5 px-4">
                    <span className="font-mono font-black text-rose-600">
                      {c.serie_comprobante}-{c.numero_comprobante}
                    </span>
                    <div className="text-[10px] text-slate-400 font-bold">{c.tipo_comprobante}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600">{c.fecha_emision}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900">{c.proveedor_nombre}</div>
                    <div className="text-[10px] text-slate-400 font-mono">RUC: {c.proveedor_ruc}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 font-semibold">{c.usuario_almacenero}</td>
                  <td className="py-3.5 px-4 text-right font-mono">S/ {Number(c.total_gravado).toFixed(2)}</td>
                  <td className="py-3.5 px-4 text-right font-mono text-slate-500">S/ {Number(c.total_igv).toFixed(2)}</td>
                  <td className="py-3.5 px-4 text-right font-mono font-black text-emerald-700">
                    S/ {Number(c.total_compra).toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => abrirDetalle(c.id)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-900 text-slate-800 hover:text-white rounded-xl text-[11px] font-bold transition inline-flex items-center space-x-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver Ítems</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal de Detalle de Compra */}
      {detalleCompra && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-rose-600" />
                <h3 className="font-black text-base text-slate-900">Detalle de Comprobante de Compra</h3>
              </div>
              <button
                type="button"
                onClick={() => setDetalleCompra(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {cargandoDetalle || !detalleCompra.items ? (
              <div className="py-12 text-center text-xs text-slate-500 font-semibold">
                Cargando ítems del comprobante...
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div>
                    <div className="text-slate-400 font-bold flex items-center space-x-1">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Proveedor</span>
                    </div>
                    <div className="font-black text-slate-900 mt-0.5">{detalleCompra.proveedor_nombre}</div>
                    <div className="font-mono text-[11px] text-slate-500">RUC: {detalleCompra.proveedor_ruc}</div>
                    <div className="text-[11px] text-slate-500">{detalleCompra.proveedor_direccion}</div>
                  </div>
                  <div className="sm:text-right">
                    <div className="text-slate-400 font-bold flex sm:justify-end items-center space-x-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{detalleCompra.tipo_comprobante}</span>
                    </div>
                    <div className="font-mono font-black text-rose-600 text-sm mt-0.5">
                      {detalleCompra.serie_comprobante}-{detalleCompra.numero_comprobante}
                    </div>
                    <div className="text-[11px] text-slate-500">Emisión: {detalleCompra.fecha_emision}</div>
                    <div className="text-[11px] text-slate-600">Responsable: {detalleCompra.usuario_almacenero}</div>
                  </div>
                </div>

                {detalleCompra.observaciones && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900">
                    <strong>Observaciones:</strong> {detalleCompra.observaciones}
                  </div>
                )}

                <div className="border border-slate-100 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 text-[10px] font-extrabold uppercase">
                      <tr>
                        <th className="p-3">SKU</th>
                        <th className="p-3">Juguete / Marca</th>
                        <th className="p-3 text-center">Cant.</th>
                        <th className="p-3 text-right">Costo Unit.</th>
                        <th className="p-3 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detalleCompra.items.map((it) => (
                        <tr key={it.id}>
                          <td className="p-3 font-mono text-[11px] text-slate-500">{it.codigo_sku}</td>
                          <td className="p-3">
                            <div className="font-bold text-slate-900">{it.juguete_nombre}</div>
                            <div className="text-[10px] text-rose-600 font-bold">{it.marca}</div>
                          </td>
                          <td className="p-3 text-center font-black text-emerald-600">+{it.cantidad}</td>
                          <td className="p-3 text-right font-mono">S/ {Number(it.costo_unitario).toFixed(2)}</td>
                          <td className="p-3 text-right font-mono font-bold">S/ {Number(it.subtotal).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end text-right pt-2 border-t">
                  <div className="space-y-1">
                    <div className="text-slate-500">Gravado: <strong className="font-mono">S/ {Number(detalleCompra.total_gravado).toFixed(2)}</strong></div>
                    <div className="text-slate-500">IGV (18%): <strong className="font-mono text-rose-600">S/ {Number(detalleCompra.total_igv).toFixed(2)}</strong></div>
                    <div className="text-sm font-black text-emerald-700">
                      TOTAL: <span className="font-mono">S/ {Number(detalleCompra.total_compra).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};