const mongoose = require('mongoose');

const blogTemplateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  systemPrompt: {
    type: String,
    required: true
  },
  targetWordCount: {
    type: Number,
    default: 1200
  },
  includeFaq: {
    type: Boolean,
    default: true
  },
  isDefault: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('BlogTemplate', blogTemplateSchema);
