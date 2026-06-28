const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authenticateToken, requireRole } = require('../middlewares/auth.middleware');

// Protect route using JWT middleware and ADMIN role requirement
router.get('/telemetry', authenticateToken, requireRole('ADMIN'), adminController.getTelemetry);

module.exports = router;
