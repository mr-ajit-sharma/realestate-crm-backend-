const express = require('express');
const router = express.Router();
const { createContact, getContacts } = require('../controllers/contactController');
const protect = require('../middleware/auth');
const roleGuard = require('../middleware/roleguard.js');
const validate = require('../middleware/validate.js');
const { createContactSchema } = require('../validators/schemas.js');

router.post('/', protect, validate(createContactSchema), createContact);
router.get('/', protect, getContacts);
module.exports = router;