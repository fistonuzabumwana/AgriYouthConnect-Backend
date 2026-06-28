const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

// Mobile App REST Auth endpoints
router.post('/register', authController.register);
router.post('/login', authController.login);

// Sync user profile (protected by JWT token)
router.patch('/profile', authenticateToken, authController.updateProfile);

module.exports = router;
