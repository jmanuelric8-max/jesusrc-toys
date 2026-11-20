function cargarMotorPdf() {
  return new Promise((resolve, reject) => {
    if (window.jspdf && window.jspdf.jsPDF) {
      return resolve(window.jspdf.jsPDF);
    }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    script.onload = () => {
      if (window.jspdf && window.jspdf.jsPDF) {
        resolve(window.jspdf.jsPDF);
      } else {
        reject(new Error('No se pudo inicializar el motor jsPDF.'));
      }
    };
    script.onerror = () => reject(new Error('Error de red al cargar el motor jsPDF.'));
    document.head.appendChild(script);
  });
}

async function obtenerImagenBase64(url) {
  try {
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const blob = await resp.blob();
    return new Promise((resolve) => {
      const lector = new FileReader();
      lector.onloadend = () => resolve(lector.result);
      lector.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function generarComprobantePdf(ticket, empresa = null) {
  const JsPDF = await cargarMotorPdf();

  const cantItems = ticket?.items?.length || 1;
  const altoTicketMm = Math.max(160, 115 + cantItems * 7.5);

  const doc = new JsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [80, altoTicketMm]
  });

  const nombreEmpresa = empresa?.razon_social || 'JESÚS RC TOYS S.A.C.';
  const rucEmpresa = empresa?.ruc || '20608945123';
  const direccion = empresa?.direccion_fiscal || 'Av. Arnaldo Márquez 1250, Jesús María, Lima';

  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.text(nombreEmpresa, 40, 10, { align: 'center' });

  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.text(`RUC: ${rucEmpresa}`, 40, 14, { align: 'center' });
  doc.text(doc.splitTextToSize(direccion, 70), 40, 18, { align: 'center' });

  doc.setLineDashPattern([1, 1], 0);
  doc.line(5, 25, 75, 25);

  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.text(`${ticket.tipo || 'BOLETA'} ELECTRÓNICA`, 40, 29, { align: 'center' });
  doc.setTextColor(225, 29, 72);
  doc.text(String(ticket.comprobante || 'T001-000001'), 40, 33, { align: 'center' });

  doc.setTextColor(0, 0, 0);
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Emisión: ${ticket.fecha || new Date().toLocaleString()}`, 40, 37, { align: 'center' });

  doc.line(5, 40, 75, 40);

  doc.text(`Cliente: ${(ticket.cliente || 'CLIENTE VARIOS').substring(0, 26)}`, 5, 44);
  doc.text(`Doc/RUC: ${ticket.documento || '00000000'}`, 5, 48);
  doc.text(`Medio Pago: ${ticket.metodo || 'EFECTIVO'}`, 5, 52);

  doc.line(5, 55, 75, 55);

  doc.setFont('courier', 'bold');
  doc.text('CANT', 5, 59);
  doc.text('DESCRIPCIÓN', 16, 59);
  doc.text('TOTAL', 75, 59, { align: 'right' });

  doc.setFont('courier', 'normal');
  let y = 64;

  const items = ticket.items || [];
  items.forEach((it) => {
    const nombre = (it.nombre || 'Juguete').substring(0, 20);
    const sub = Number(Number(it.precio_oferta || it.precio_venta || 0) * Number(it.cantidad || 1)).toFixed(2);
    doc.text(`${it.cantidad}x`, 5, y);
    doc.text(nombre, 16, y);
    doc.text(`S/ ${sub}`, 75, y, { align: 'right' });
    y += 5;
  });

  doc.line(5, y, 75, y);
  y += 4;

  const total = Number(ticket.total || 0);
  const gravado = Number((total / 1.18).toFixed(2));
  const igv = Number((total - gravado).toFixed(2));

  doc.setFontSize(7);
  doc.text('Op. Gravada:', 5, y);
  doc.text(`S/ ${gravado.toFixed(2)}`, 75, y, { align: 'right' });
  y += 3.5;

  doc.text('IGV (18%):', 5, y);
  doc.text(`S/ ${igv.toFixed(2)}`, 75, y, { align: 'right' });
  y += 4;

  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.text('TOTAL A PAGAR:', 5, y);
  doc.text(`S/ ${total.toFixed(2)}`, 75, y, { align: 'right' });
  y += 6;

  // Código QR oficial SUNAT
  const qrData = `${rucEmpresa}|${ticket.tipo}|${ticket.comprobante}|${total.toFixed(2)}|${ticket.fecha}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(qrData)}`;

  const imgBase64 = await obtenerImagenBase64(qrUrl);
  if (imgBase64) {
    doc.addImage(imgBase64, 'PNG', 28, y, 24, 24);
    y += 26;
  }

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.5);
  doc.text('Representación impresa de la Boleta Electrónica', 40, y, { align: 'center' });
  y += 3;
  doc.text('¡Gracias por su compra en JJ Toys!', 40, y, { align: 'center' });

  const nombreArchivo = `Comprobante_${ticket.comprobante || 'Ticket'}.pdf`;
  doc.save(nombreArchivo);
}