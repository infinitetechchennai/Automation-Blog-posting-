const mongoose = require('mongoose');

const siteSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  wpUrl: {
    type: String,
    required: true,
    trim: true,
    set: (v) => v.replace(/\/+$/, '') // Normalize trailing slashes
  },
  username: {
    type: String,
    required: true,
    trim: true
  },
  encryptedAppPassword: {
    type: String,
    required: true
  },
  categories: [
    {
      id: { type: Number, required: true },
      name: { type: String, required: true },
      slug: { type: String }
    }
  ],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Site', siteSchema);
