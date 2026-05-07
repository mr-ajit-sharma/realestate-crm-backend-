const Deal = require('../models/Deal');
const Lead = require('../models/Lead');
const asyncHandler = require('express-async-handler');

// @desc    Create new Deal from a Lead
const createDeal = asyncHandler(async (req, res) => {
  const { lead, contact, property, amount, commissionRate, notes } = req.body;

  // Verify Lead exists and is in proper stage
  const leadExists = await Lead.findById(lead);
  if (!leadExists) {
    return res.status(404).json({ success: false, message: 'Lead not found' });
  }

  if (leadExists.stage !== 'NEGOTIATION') {
    return res.status(400).json({ 
      success: false, 
      message: 'Deal can only be created from Negotiation stage' 
    });
  }

  const deal = await Deal.create({
    lead,
    contact,
    property,
    amount,
    commissionRate: commissionRate || 2,
    notes,
    assignedTo: req.user.id,
    status: 'PENDING'
  });

  // Populate response
  const populatedDeal = await Deal.findById(deal._id)
    .populate('lead', 'stage')
    .populate('contact', 'name phone email')
    .populate('property', 'title location price')
    .populate('assignedTo', 'name email');

  res.status(201).json({
    success: true,
    message: "Deal created successfully",
    data: populatedDeal
  });
});

// @desc    Get all deals
const getDeals = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;

  let query = {};

  if (req.user.role === 'AGENT') {
    query.assignedTo = req.user.id;
  }

  if (status) query.status = status;

  const deals = await Deal.find(query)
    .populate('contact', 'name phone')
    .populate('property', 'title location price')
    .populate('assignedTo', 'name')
    .limit(Number(limit))
    .skip((Number(page) - 1) * Number(limit))
    .sort({ createdAt: -1 });

  const total = await Deal.countDocuments(query);

  res.json({
    success: true,
    total,
    totalPages: Math.ceil(total / limit),
    currentPage: Number(page),
    data: deals
  });
});

// @desc    Update Deal Status (especially CLOSED_WON / CLOSED_LOST)
const updateDealStatus = asyncHandler(async (req, res) => {
  const { status, notes } = req.body;
  const dealId = req.params.id;

  const deal = await Deal.findById(dealId);

  if (!deal) {
    return res.status(404).json({ success: false, message: 'Deal not found' });
  }

  // Permission check
  if (req.user.role === 'AGENT' && deal.assignedTo.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  deal.status = status;
  deal.notes = notes || deal.notes;

  if (status === 'CLOSED_WON' || status === 'CLOSED_LOST') {
    deal.closedAt = new Date();
  }

  await deal.save();

  // If deal is CLOSED_WON, update Lead stage as well
  if (status === 'CLOSED_WON') {
    await Lead.findByIdAndUpdate(deal.lead, { 
      stage: 'CLOSED_WON',
      stageHistory: {
        $push: {
          stage: 'CLOSED_WON',
          changedBy: req.user.id,
          notes: 'Deal closed successfully'
        }
      }
    });
  }

  const updatedDeal = await Deal.findById(deal._id)
    .populate('contact', 'name')
    .populate('property', 'title price');

  res.json({
    success: true,
    message: `Deal status updated to ${status}`,
    data: updatedDeal
  });
});

// @desc    Get single deal
const getDealById = asyncHandler(async (req, res) => {
  const deal = await Deal.findById(req.params.id)
    .populate('lead')
    .populate('contact', 'name phone email budget')
    .populate('property', 'title location price type')
    .populate('assignedTo', 'name email role');

  if (!deal) {
    return res.status(404).json({ success: false, message: 'Deal not found' });
  }

  if (req.user.role === 'AGENT' && deal.assignedTo.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  res.json({ success: true, data: deal });
});

// @desc    Get Commission Summary for Agent
const getCommissionSummary = asyncHandler(async (req, res) => {
  const agentId = req.user.role === 'AGENT' ? req.user.id : req.query.agentId;

  const summary = await Deal.aggregate([
    {
      $match: {
        assignedTo: new mongoose.Types.ObjectId(agentId),
        status: 'CLOSED_WON'
      }
    },
    {
      $group: {
        _id: null,
        totalDeals: { $sum: 1 },
        totalRevenue: { $sum: '$amount' },
        totalCommission: { $sum: '$commission' }
      }
    }
  ]);

  res.json({
    success: true,
    data: summary[0] || { totalDeals: 0, totalRevenue: 0, totalCommission: 0 }
  });
});

module.exports = {
  createDeal,
  getDeals,
  updateDealStatus,
  getDealById,
  getCommissionSummary
};