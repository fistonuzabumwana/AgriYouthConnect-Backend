const express = require('express');
const router = express.Router();
const ussdController = require('../controllers/ussd.controller');

// Telecom USSD Plaintext interactive webhook endpoint
router.post('/', ussdController.handleUssd);

module.exports = router;
