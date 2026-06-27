const advisoryService = require('../services/ai_advisory.service');

/**
 * Generate agricultural advisory and yield forecasts for the requested crop
 */
async function generateAdvisory(req, res) {
  try {
    const { farmer_id, district, sector, crop_type, current_month } = req.body;

    if (!district || !sector || !crop_type || !current_month) {
      return res.status(400).json({
        error: 'Required query attributes missing: district, sector, crop_type, current_month.'
      });
    }

    const farmerId = farmer_id || (req.user ? req.user.id : 'anonymous');

    // Fetch predictions from Python FastAPI or local rule backup
    const insights = await advisoryService.getAdvisory(
      farmerId,
      district,
      sector,
      crop_type,
      current_month
    );

    return res.status(200).json(insights);
  } catch (error) {
    console.error('Advisory generation failed:', error);
    return res.status(500).json({ error: 'Failed to generate advisory prediction logs.' });
  }
}

module.exports = {
  generateAdvisory,
};
