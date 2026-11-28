const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  encryptedGeminiApiKey: {
    type: String,
    default: ''
  },
  encryptedPexelsApiKey: {
    type: String,
    default: ''
  },
  hasInitialized: {
    type: Boolean,
    default: false
  },
  demoSiteDismissed: {
    type: Boolean,
    default: false
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Settings', settingsSchema);
