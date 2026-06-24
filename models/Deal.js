const mongoose = require('mongoose');

const dealSchema = new mongoose.Schema({
  lead: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead',
    required: true
  },
  contact: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact',
    required: true
  },
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true
  },

  amount: {
    type: Number,
    required: true,
    min: 0
  },

  commissionRate: {
    type: Number,
    default: 2,
    min: 0,
    max: 10
  },

  commission: {
    type: Number,
    default: 0
  },

  status: {
    type: String,
    enum: ['PENDING', 'IN_PROGRESS', 'CLOSED_WON', 'CLOSED_LOST'],
    default: 'PENDING'
  },

  closedAt: Date,
  notes: String,

  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// ✅ Best & Cleanest Way (Async Middleware - No 'next' needed)
dealSchema.pre('save', async function () {
  if (this.amount && this.commissionRate != null) {
    this.commission = Math.round(this.amount * (this.commissionRate / 100));
  }
});

// Indexes
dealSchema.index({ status: 1 });
dealSchema.index({ assignedTo: 1 });
dealSchema.index({ lead: 1 });

module.exports = mongoose.model('Deal', dealSchema);