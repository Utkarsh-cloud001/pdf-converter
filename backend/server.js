// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const PDFDocument = require('pdfkit');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const History = require('./models/History');
const auth = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ Connected to MongoDB'))
.catch(err => console.error('❌ MongoDB connection error:', err));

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

// PDF generation endpoint (optional auth)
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

    let userId = null;
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        userId = decoded.userId;
      } catch (err) {
        console.log('Invalid token, proceeding without history save');
      }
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

    // Save to history if authenticated
    if (userId) {
      const historyEntry = new History({
        userId,
        filename,
        text,
        fontSize: parseInt(fontSize),
        pageSize,
        orientation,
        margin
      });
      await historyEntry.save();
      console.log(`PDF "${filename}.pdf" generated and saved to history for user ${userId}`);
    } else {
      console.log(`PDF "${filename}.pdf" generated without history save (unauthenticated)`);
    }

    // Finalize the PDF
    doc.end();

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

// Register endpoint
app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const user = new User({ username, email, password });
    await user.save();

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: user._id, username: user.username, email: user.email }
    });
  } catch (error) {
    console.error('Registration error:', error);
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    res.status(500).json({ error: 'Registration failed', message: error.message });
  }
});

// Login endpoint
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({
      message: 'Login successful',
      token,
      user: { id: user._id, username: user.username, email: user.email }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed', message: error.message });
  }
});

// Protected history endpoint
app.get('/api/history', auth, async (req, res) => {
  try {
    const history = await History.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(history);
  } catch (error) {
    console.error('History fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch history', message: error.message });
  }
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