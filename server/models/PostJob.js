const mongoose = require('mongoose');

const postJobSchema = new mongoose.Schema({
  siteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Site',
    required: true
  },
  templateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BlogTemplate',
    required: false
  },
  keyword: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['queued', 'generating', 'ready_to_schedule', 'scheduled', 'published', 'failed'],
    default: 'queued'
  },
  title: {
    type: String,
    default: ''
  },
  slug: {
    type: String,
    default: ''
  },
  metaDescription: {
    type: String,
    default: ''
  },
  htmlContent: {
    type: String,
    default: ''
  },
  categoryId: {
    type: Number,
    default: null
  },
  featuredMediaId: {
    type: Number,
    default: null
  },
  featuredImageUrl: {
    type: String,
    default: ''
  },
  scheduledAtUtc: {
    type: Date,
    default: null
  },
  wpPostId: {
    type: Number,
    default: null
  },
  wpLiveUrl: {
    type: String,
    default: ''
  },
  errorLog: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

postJobSchema.index({ createdAt: -1 });
postJobSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('PostJob', postJobSchema);
