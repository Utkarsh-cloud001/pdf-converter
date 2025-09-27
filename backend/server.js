// server.js
const express = require('express');
const cors = require('cors');
const PDFDocument = require('pdfkit');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Helper function to get margin values in points (72 points = 1 inch)
function getMarginPoints(marginType) {
  const margins = {
    'small': 36,  // 0.5 inches
    'normal': 72, // 1 inch
    'large': 108  // 1.5 inches
  };
  return margins[marginType] || 72;
}

// Helper function to get page size
function getPageSize(sizeType) {
  const sizes = {
    'A4': [595.28, 841.89],
    'Letter': [612, 792],
    'Legal': [612, 1008],
    'A3': [841.89, 1190.55]
  };
  return sizes[sizeType] || sizes['A4'];
}

// PDF generation endpoint
app.post('/api/generate-pdf', async (req, res) => {
  try {
    console.log('Received PDF generation request:', req.body);
    
    const { 
      filename = 'document', 
      text = '', 
      fontSize = 12, 
      pageSize = 'A4', 
      orientation = 'portrait', 
      margin = 'normal' 
    } = req.body;

    if (!text.trim()) {
      return res.status(400).json({ error: 'Text content is required' });
    }

    // Get page dimensions
    const [width, height] = getPageSize(pageSize);
    const pageWidth = orientation === 'landscape' ? height : width;
    const pageHeight = orientation === 'landscape' ? width : height;
    
    // Get margin
    const marginPoints = getMarginPoints(margin);
    
    // Create PDF document
    const doc = new PDFDocument({
      size: [pageWidth, pageHeight],
      margins: {
        top: marginPoints,
        bottom: marginPoints,
        left: marginPoints,
        right: marginPoints
      },
      info: {
        Title: filename,
        Creator: 'Text to PDF Converter',
        Producer: 'Node.js PDF Generator',
        CreationDate: new Date()
      }
    });

    // Set response headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.pdf"`);
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');

    // Pipe the PDF to the response
    doc.pipe(res);

    // Set font and size
    doc.fontSize(parseInt(fontSize));
    doc.font('Helvetica');

    // Split text into paragraphs
    const paragraphs = text.split('\n\n');
    
    paragraphs.forEach((paragraph, index) => {
      if (index > 0) {
        doc.moveDown(1); // Add space between paragraphs
      }
      
      // Handle line breaks within paragraphs
      const lines = paragraph.split('\n');
      lines.forEach((line, lineIndex) => {
        if (lineIndex > 0) {
          doc.moveDown(0.5); // Smaller space for line breaks within paragraphs
        }
        doc.text(line, {
          align: 'left',
          lineGap: 2
        });
      });
    });

    // Finalize the PDF
    doc.end();

    console.log(`PDF "${filename}.pdf" generated successfully`);

  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ 
      error: 'Failed to generate PDF', 
      message: error.message 
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'PDF Generator API is running',
    timestamp: new Date().toISOString()
  });
});

// Test endpoint to verify server is working
app.get('/', (req, res) => {
  res.json({
    message: 'PDF Generator API Server',
    endpoints: {
      health: '/api/health',
      generatePDF: 'POST /api/generate-pdf'
    }
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ 
    error: 'Internal server error',
    message: error.message 
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Endpoint not found',
    message: 'The requested endpoint does not exist'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 PDF Generator Server is running on port ${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📄 PDF generation: POST http://localhost:${PORT}/api/generate-pdf`);
  console.log(`🌐 Root: http://localhost:${PORT}/`);
});

module.exports = app;