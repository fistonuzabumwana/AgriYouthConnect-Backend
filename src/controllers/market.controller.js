const db = require('../config/database');

/**
 * Get active market prices with query filters
 */
async function getMarketPrices(req, res) {
  try {
    const { district, category } = req.query;

    let queryText = 'SELECT * FROM market_prices WHERE 1=1';
    const queryParams = [];
    let paramIndex = 1;

    // Filter by district/market hub name
    if (district) {
      queryText += ` AND market_hub ILIKE $${paramIndex}`;
      queryParams.push(`%${district}%`);
      paramIndex++;
    }

    // Filter by crop name
    if (category) {
      queryText += ` AND crop_name ILIKE $${paramIndex}`;
      queryParams.push(`%${category}%`);
      paramIndex++;
    }

    queryText += ' ORDER BY crop_name ASC';

    const { rows } = await db.query(queryText, queryParams);

    // Map rows dynamically to match Flutter model expected properties
    const prices = rows.map(row => {
      const current = parseFloat(row.current_price_per_kg);
      const previous = parseFloat(row.previous_price_per_kg);
      
      let trend = 'stable';
      if (current > previous) trend = 'rising';
      if (current < previous) trend = 'falling';

      // Infer District based on market hubs to preserve model integrity
      let inferredDistrict = 'Musanze';
      const hub = row.market_hub.toLowerCase();
      if (hub.contains('kimironko')) inferredDistrict = 'Gasabo';
      else if (hub.contains('nyabugogo')) inferredDistrict = 'Nyarugenge';
      else if (hub.contains('rubavu')) inferredDistrict = 'Rubavu';
      else if (hub.contains('huye')) inferredDistrict = 'Huye';

      return {
        cropName: row.crop_name,
        pricePerKg: current,
        previousPrice: previous,
        marketName: row.market_hub,
        district: inferredDistrict,
        trend: trend,
        lastUpdated: row.updated_at,
      };
    });

    return res.status(200).json(prices);
  } catch (error) {
    console.error('Fetch market prices error:', error);
    return res.status(500).json({ error: 'Failed to retrieve commodity prices.' });
  }
}

// Add helper string check to avoid Node compilation limits on String prototype
String.prototype.contains = function(str) {
  return this.indexOf(str) !== -1;
};

module.exports = {
  getMarketPrices,
};
