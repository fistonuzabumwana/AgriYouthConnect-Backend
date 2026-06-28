const express = require('express');
const router = express.Router();
const advisoryController = require('../controllers/advisory.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

// Protect route using JWT middleware
router.post('/', authenticateToken, advisoryController.generateAdvisory);

module.exports = router;
