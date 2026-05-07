const Property = require('../models/Property');
const asyncHandler = require('express-async-handler');

// @desc    Create new property
// @route   POST /api/properties
const createProperty = asyncHandler(async (req, res) => {
  const property = await Property.create({
    ...req.body,
    assignedAgent: req.user.id   // Current logged-in agent
  });

  res.status(201).json({
    success: true,
    message: "Property created successfully",
    data: property
  });
});

// @desc    Get all properties with filtering, pagination & search
// @route   GET /api/properties
const getProperties = asyncHandler(async (req, res) => {
  const { 
    page = 1, 
    limit = 20, 
    type, 
    status, 
    minPrice, 
    maxPrice, 
    search 
  } = req.query;

  let query = {};

  // RBAC: Agents see only their assigned properties
  if (req.user.role === 'AGENT') {
    query.assignedAgent = req.user.id;
  }

  // Filters
  if (type) query.type = type;
  if (status) query.status = status;
  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = Number(minPrice);
    if (maxPrice) query.price.$lte = Number(maxPrice);
  }

  // Text search on title and location
  if (search) {
    query.$text = { $search: search };
  }

  const properties = await Property.find(query)
    .populate('assignedAgent', 'name email phone')
    .limit(Number(limit))
    .skip((Number(page) - 1) * Number(limit))
    .sort({ createdAt: -1 });

  const total = await Property.countDocuments(query);

  res.json({
    success: true,
    count: properties.length,
    totalPages: Math.ceil(total / limit),
    currentPage: Number(page),
    data: properties
  });
});

// @desc    Get single property
// @route   GET /api/properties/:id
const getPropertyById = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id)
    .populate('assignedAgent', 'name email phone');

  if (!property) {
    return res.status(404).json({ success: false, message: 'Property not found' });
  }

  // Check permission
  if (req.user.role === 'AGENT' && property.assignedAgent.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  res.json({ success: true, data: property });
});

// @desc    Update property
// @route   PUT /api/properties/:id
const updateProperty = asyncHandler(async (req, res) => {
  let property = await Property.findById(req.params.id);

  if (!property) {
    return res.status(404).json({ success: false, message: 'Property not found' });
  }

  // Permission check
  if (req.user.role === 'AGENT' && property.assignedAgent.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  property = await Property.findByIdAndUpdate(
    req.params.id,
    { ...req.body },
    { new: true, runValidators: true }
  );

  res.json({
    success: true,
    message: "Property updated successfully",
    data: property
  });
});

// @desc    Delete property
// @route   DELETE /api/properties/:id
const deleteProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);

  if (!property) {
    return res.status(404).json({ success: false, message: 'Property not found' });
  }

  if (req.user.role === 'AGENT' && property.assignedAgent.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  await property.deleteOne();

  res.json({
    success: true,
    message: "Property deleted successfully"
  });
});

module.exports = {
  createProperty,
  getProperties,
  getPropertyById,
  updateProperty,
  deleteProperty
};