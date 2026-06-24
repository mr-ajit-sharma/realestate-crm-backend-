const mongoose = require('mongoose');
const Deal = require('../models/Deal');
const Lead = require('../models/Lead');
const asyncHandler = require('express-async-handler');

// @desc Create new Deal from a Lead
const createDeal = asyncHandler(async (req, res) => {
  const { lead, contact, property, amount, commissionRate, notes } = req.body;

  // Basic Validation
  if (!lead || !contact || !property || !amount) {
    return res.status(400).json({
      success: false,
      message: 'Lead, Contact, Property and Amount are required'
    });
  }

  // Validate ObjectIds
  if (
    !mongoose.Types.ObjectId.isValid(lead) ||
    !mongoose.Types.ObjectId.isValid(contact) ||
    !mongoose.Types.ObjectId.isValid(property)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid Lead, Contact or Property ID format'
    });
  }

  // Check Lead exists and stage
  const leadExists = await Lead.findById(lead);

  if (!leadExists) {
    return res.status(404).json({
      success: false,
      message: 'Lead not found'
    });
  }

  // if (leadExists.stage !== 'NEGOTIATION') {
  //   return res.status(400).json({
  //     success: false,
  //     message: 'Deal can only be created from Negotiation stage'
  //   });
  // }

  // Create Deal
  const deal = await Deal.create({
    lead,
    contact,
    property,
    amount: Number(amount),
    commissionRate: commissionRate ? Number(commissionRate) : 2,
    notes,
    assignedTo: req.user.id,
    status: 'PENDING'
  });

  // Populate response
  const populatedDeal = await Deal.findById(deal._id)
    .populate('lead', 'name email stage')
    .populate('contact', 'name phone email type')
    .populate('property', 'title location price status')
    .populate('assignedTo', 'name email');

  res.status(201).json({
    success: true,
    message: 'Deal created successfully',
    data: populatedDeal
  });
});

// @desc Get all deals
const getDeals = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;

  let query = {};

  if (req.user.role === 'AGENT') {
    query.assignedTo = req.user.id;
  }

  if (status) {
    query.status = status;
  }

  const limitNum = Number(limit);
  const pageNum = Number(page);

  const deals = await Deal.find(query)
    .populate('contact', 'name phone')
    .populate('property', 'title location price')
    .populate('assignedTo', 'name')
    .limit(limitNum)
    .skip((pageNum - 1) * limitNum)
    .sort({ createdAt: -1 });

  const total = await Deal.countDocuments(query);

  res.json({
    success: true,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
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
      $push: {
        stageHistory: {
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