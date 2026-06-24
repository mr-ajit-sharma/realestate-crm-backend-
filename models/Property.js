const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  location: { type: String, required: true },
  price: { type: Number, required: true },
  type: {
    type: String,
    enum: ['APARTMENT', 'VILLA', 'PLOT', 'COMMERCIAL', 'SHOP'],
    required: true
  },
  status: {
    type: String,
    enum: ['AVAILABLE', 'SOLD', 'RENTED', 'UNDER_OFFER'],
    default: 'AVAILABLE'
  },
  bedrooms: Number,
  bathrooms: Number,
  favoritedBy: [{
  type: mongoose.Schema.Types.ObjectId,
  ref: 'User'
}],
  area: Number, // sq ft
  imageUrls: [String],
  features: [String],

  assignedAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Property', propertySchema);