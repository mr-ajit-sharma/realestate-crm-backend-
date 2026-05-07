const Contact = require('../models/Contact');
const asyncHandler = require('express-async-handler');

const createContact = asyncHandler(async (req, res) => {
  const contact = await Contact.create({
    ...req.body,
    assignedAgent: req.user.id
  });
  res.status(201).json(contact);
});

const getContacts = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, type, tags } = req.query;

  let query = {};

  if (req.user.role === 'AGENT') {
    query.assignedAgent = req.user.id;
  }

  if (type) query.type = type;
  if (tags) query.tags = { $in: tags.split(',') };

  const contacts = await Contact.find(query)
    .populate('assignedAgent', 'name email')
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  res.json(contacts);
});

module.exports = { createContact, getContacts };