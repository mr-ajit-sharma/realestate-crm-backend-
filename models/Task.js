const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  dueDate: {
    type: Date,
    required: true
  },
  priority: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
    default: 'MEDIUM'
  },
  completed: {
    type: Boolean,
    default: false
  },
  completedAt: Date,

  // Relationships
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  contact: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact'
  },
  lead: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead'
  },
  deal: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Deal'
  },

  // Task Type
  taskType: {
    type: String,
    enum: ['CALL', 'MEETING', 'SITE_VISIT', 'FOLLOW_UP', 'DOCUMENTATION', 'NEGOTIATION', 'OTHER'],
    default: 'FOLLOW_UP'
  },

  notes: String,
  reminderSent: { type: Boolean, default: false }
}, {
  timestamps: true
});

// Indexes for performance (very important for reminders & dashboard)
taskSchema.index({ dueDate: 1 });
taskSchema.index({ assignedTo: 1 });
taskSchema.index({ completed: 1 });
taskSchema.index({ taskType: 1 });

module.exports = mongoose.model('Task', taskSchema);