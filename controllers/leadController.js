const Lead = require('../models/Lead');
const Contact = require('../models/Contact');
const Property = require('../models/Property');
const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');

// @desc Create new Lead
const createLead = asyncHandler(async (req, res) => {
  const { contact, property, source, expectedCloseDate, notes } = req.body;

  // Contact validation
  if (!contact || !mongoose.Types.ObjectId.isValid(contact)) {
    return res.status(400).json({
      success: false,
      message: 'Valid contact ID is required'
    });
  }

  const contactExists = await Contact.findById(contact);

  if (!contactExists) {
    return res.status(404).json({
      success: false,
      message: 'Contact not found'
    });
  }

  const leadData = {
    contact,
    stage: 'NEW',
    assignedTo: req.user.id,
    source: source || 'OTHER',
    expectedCloseDate,
    notes,
    stageHistory: [
      {
        stage: 'NEW',
        changedBy: req.user.id,
        notes: 'Lead created'
      }
    ]
  };

  // Property optional hai
  if (property && property.trim() !== '') {
    if (!mongoose.Types.ObjectId.isValid(property)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Property ID'
      });
    }

    const propertyExists = await Property.findById(property);

    if (!propertyExists) {
      return res.status(404).json({
        success: false,
        message: 'Property not found'
      });
    }

    leadData.property = property;
  }

  const lead = await Lead.create(leadData);

  const populatedLead = await Lead.findById(lead._id)
    .populate('contact', 'name phone email type')
    .populate('property', 'title location price')
    .populate('assignedTo', 'name email');

  res.status(201).json({
    success: true,
    message: 'Lead created successfully',
    data: populatedLead
  });
});
// @desc    Get all leads with pipeline view
const getLeads = asyncHandler(async (req, res) => {
  const { stage, page = 1, limit = 20, search } = req.query;

  let query = {};

  // RBAC: Agent sees only their leads
  if (req.user.role === 'AGENT') {
    query.assignedTo = req.user.id;
  }

  if (stage) {
    query.stage = stage;
  }

  // Optional search by contact name (requires aggregation)
  const leads = await Lead.find(query)
    .populate('contact', 'name phone email type tags')
    .populate('property', 'title location price')
    .populate('assignedTo', 'name email')
    .limit(Number(limit))
    .skip((Number(page) - 1) * Number(limit))
    .sort({ createdAt: -1 });

  const total = await Lead.countDocuments(query);

  res.json({
    success: true,
    total,
    totalPages: Math.ceil(total / limit),
    currentPage: Number(page),
    data: leads
  });
});

// @desc    Get Pipeline Summary (Leads grouped by Stage)
const getPipeline = asyncHandler(async (req, res) => {
  let match = {};

  if (req.user.role === 'AGENT') {
    match.assignedTo = req.user.id;
  }

  const pipeline = await Lead.aggregate([
    { $match: match },
    {
      $lookup: {
        from: 'contacts',
        localField: 'contact',
        foreignField: '_id',
        as: 'contact'
      }
    },
    { $unwind: { path: '$contact', preserveNullAndEmptyArrays: true } },
    {
      $group: {
        _id: '$stage',
        count: { $sum: 1 },
        leads: {
          $push: {
            _id: '$_id',
            contactName: '$contact.name',
            expectedCloseDate: '$expectedCloseDate'
          }
        }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  res.json({
    success: true,
    pipeline: pipeline
  });
});

// @desc    Update Lead Stage (Important Pipeline Move)
// @route   PATCH /api/leads/:id/stage
const updateLeadStage = asyncHandler(async (req, res) => {
  const { stage, notes } = req.body;
  const leadId = req.params.id;

  const lead = await Lead.findById(leadId);

  if (!lead) {
    return res.status(404).json({ success: false, message: 'Lead not found' });
  }

  // Permission check
  if (req.user.role === 'AGENT' && lead.assignedTo.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  // Record stage history
  lead.stageHistory.push({
    stage,
    changedBy: req.user.id,
    notes: notes || `Stage changed to ${stage}`
  });

  lead.stage = stage;

  // If closed won/lost, set expectedCloseDate to now
  if (stage === 'CLOSED_WON' || stage === 'CLOSED_LOST') {
    lead.expectedCloseDate = new Date();
  }

  await lead.save();

  const updatedLead = await Lead.findById(lead._id)
    .populate('contact', 'name phone')
    .populate('property', 'title price')
    .populate('assignedTo', 'name');

  res.json({
    success: true,
    message: `Lead moved to ${stage} stage`,
    data: updatedLead
  });
});

// @desc    Get single lead
const getLeadById = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id)
    .populate('contact', 'name phone email type budget tags')
    .populate('property', 'title location price type status')
    .populate('assignedTo', 'name email role');

  if (!lead) {
    return res.status(404).json({ success: false, message: 'Lead not found' });
  }

  if (req.user.role === 'AGENT' && lead.assignedTo.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  res.json({ success: true, data: lead });
});

module.exports = {
  createLead,
  getLeads,
  getPipeline,
  updateLeadStage,
  getLeadById
};