/**
 * PDF Invoice Generator using PDFKit
 */
const PDFDocument = require('pdfkit');

const generateInvoicePDF = (order) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks = [];

    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const primaryColor = '#d97706';
    const textColor = '#1f2937';

    // Header
    doc.rect(0, 0, doc.page.width, 100).fill(primaryColor);
    doc.fillColor('#ffffff').fontSize(28).font('Helvetica-Bold').text('Celebration Cake Shop', 50, 30);
    doc.fontSize(12).font('Helvetica').text('Premium Cakes for Every Occasion', 50, 65);

    // Invoice title
    doc.fillColor(textColor).fontSize(20).font('Helvetica-Bold').text('TAX INVOICE', 50, 120);
    doc.fontSize(10).font('Helvetica');

    // Invoice details
    doc.text(`Invoice No: ${order.orderNumber}`, 50, 150);
    doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, 50, 165);
    doc.text(`Delivery Date: ${new Date(order.deliveryDate).toLocaleDateString('en-IN')}`, 50, 180);
    doc.text(`Payment Status: ${order.paymentStatus || 'Pending'}`, 50, 195);

    // Customer details
    doc.text(`Bill To:`, 350, 150).font('Helvetica-Bold');
    doc.font('Helvetica').text(`${order.User?.firstName} ${order.User?.lastName}`, 350, 165);
    doc.text(order.User?.email || '', 350, 180);
    doc.text(order.User?.phone || '', 350, 195);
    if (order.deliveryAddress) {
      const addr = typeof order.deliveryAddress === 'string'
        ? JSON.parse(order.deliveryAddress) : order.deliveryAddress;
      doc.text(`${addr.street || ''}, ${addr.city || ''}`, 350, 210);
      doc.text(`${addr.state || ''} - ${addr.pincode || ''}`, 350, 225);
    }

    // Table header
    const tableTop = 260;
    doc.rect(50, tableTop, doc.page.width - 100, 25).fill(primaryColor);
    doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold');
    doc.text('Item', 60, tableTop + 7);
    doc.text('Flavor', 200, tableTop + 7);
    doc.text('Weight', 300, tableTop + 7);
    doc.text('Qty', 370, tableTop + 7);
    doc.text('Unit Price', 420, tableTop + 7);
    doc.text('Total', 500, tableTop + 7);

    // Table rows
    let y = tableTop + 35;
    doc.fillColor(textColor).font('Helvetica').fontSize(10);
    order.OrderItems?.forEach((item, i) => {
      if (i % 2 === 0) doc.rect(50, y - 5, doc.page.width - 100, 22).fill('#fef3c7');
      doc.fillColor(textColor);
      doc.text(item.Cake?.name || 'Cake', 60, y);
      doc.text(item.flavor || '-', 200, y);
      doc.text(`${item.weight}kg`, 300, y);
      doc.text(item.quantity.toString(), 375, y);
      doc.text(`₹${item.unitPrice?.toFixed(2)}`, 420, y);
      doc.text(`₹${item.totalPrice?.toFixed(2)}`, 500, y);
      y += 25;
    });

    // Totals
    y += 10;
    doc.moveTo(50, y).lineTo(doc.page.width - 50, y).strokeColor('#e5e7eb').stroke();
    y += 10;
    doc.text(`Subtotal:`, 380, y); doc.text(`₹${order.subtotal?.toFixed(2)}`, 500, y); y += 18;
    if (order.discount > 0) {
      doc.fillColor('#16a34a').text(`Discount:`, 380, y); doc.text(`-₹${order.discount?.toFixed(2)}`, 500, y);
      doc.fillColor(textColor); y += 18;
    }
    doc.text(`Delivery Fee:`, 380, y); doc.text(`₹${order.deliveryFee?.toFixed(2)}`, 500, y); y += 18;
    doc.rect(370, y, doc.page.width - 420, 22).fill(primaryColor);
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(12);
    doc.text(`TOTAL:`, 380, y + 5); doc.text(`₹${order.totalAmount?.toFixed(2)}`, 500, y + 5);

    // Footer
    doc.fillColor('#6b7280').fontSize(9).font('Helvetica').text(
      'Thank you for choosing Celebration Cake Shop! For queries: support@celebrationcakeshop.com',
      50, doc.page.height - 60, { align: 'center', width: doc.page.width - 100 }
    );

    doc.end();
  });
};

module.exports = { generateInvoicePDF };
