const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema({
  contact: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact',
    required: true
  },
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property'
  },

  stage: {
    type: String,
    enum: ['NEW', 'संपर्क', 'SITE_VISIT', 'NEGOTIATION', 'CLOSED_WON', 'CLOSED_LOST'],
    default: 'NEW',
    required: true
  },

  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  source: {
    type: String,
    enum: ['WEBSITE', 'REFERRAL', 'FACEBOOK', 'INSTAGRAM', 'NEWSPAPER', 'WALK_IN', 'OTHER'],
    default: 'OTHER'
  },

  expectedCloseDate: Date,
  notes: String,

  // For tracking stage changes
  stageHistory: [{
    stage: String,
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
    notes: String
  }]
}, {
  timestamps: true
});

// Indexes for performance
leadSchema.index({ stage: 1 });
leadSchema.index({ assignedTo: 1 });
leadSchema.index({ contact: 1 });
leadSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Lead', leadSchema);