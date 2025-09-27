const mongoose = require('mongoose');

const historySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  filename: {
    type: String,
    required: true,
    trim: true
  },
  text: {
    type: String,
    required: true
  },
  fontSize: {
    type: Number,
    default: 12
  },
  pageSize: {
    type: String,
    default: 'A4'
  },
  orientation: {
    type: String,
    default: 'portrait'
  },
  margin: {
    type: String,
    default: 'normal'
  },
  status: {
    type: String,
    default: 'completed',
    enum: ['pending', 'completed', 'failed']
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('History', historySchema);
