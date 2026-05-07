const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['BUYER', 'SELLER', 'TENANT', 'OTHER'],
    required: true
  },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  email: String,
  budget: Number,
  preferences: String,
  notes: String,
  tags: [{ type: String }], // hot, cold, investor, urgent, etc.

  assignedAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

}, { timestamps: true });

module.exports = mongoose.model('Contact', contactSchema);