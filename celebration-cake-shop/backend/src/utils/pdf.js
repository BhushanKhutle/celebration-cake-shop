const generateInvoice = async (order) => {
  try {
    const PDFDocument = require('pdfkit');
    const { Readable } = require('stream');
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks = [];
      doc.on('data', c => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      doc.fontSize(20).text('Celebration Cake Shop', { align: 'center' });
      doc.fontSize(12).text(`Invoice #${order.id}`, { align: 'center' });
      doc.moveDown();
      doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`);
      doc.text(`Status: ${order.status}`);
      doc.text(`Total: ₹${order.totalAmount}`);
      doc.end();
    });
  } catch (e) {
    // Return a plain text buffer if pdfkit not installed
    return Buffer.from(`Invoice #${order.id}\nTotal: ₹${order.totalAmount}\nDate: ${new Date().toLocaleDateString()}`);
  }
};

module.exports = { generateInvoice };
