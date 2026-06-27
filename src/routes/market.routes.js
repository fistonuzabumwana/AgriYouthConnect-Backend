const express = require('express');
const router = express.Router();
const marketController = require('../controllers/market.controller');

// Mobile App REST Market prices query endpoint
router.get('/', marketController.getMarketPrices);

module.exports = router;
