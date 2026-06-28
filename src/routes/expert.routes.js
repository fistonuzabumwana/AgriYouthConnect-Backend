const express = require('express');
const router = express.Router();
const expertController = require('../controllers/expert.controller');
const { authenticateToken, requireRole } = require('../middlewares/auth.middleware');

// Protect route using JWT middleware and EXPERT/ADMIN role requirement
router.post('/knowledge', authenticateToken, requireRole('EXPERT', 'ADMIN'), expertController.submitKnowledge);

module.exports = router;
