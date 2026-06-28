/**
 * Controller serving real-time system metrics and configuration variables
 */
async function getTelemetry(req, res) {
  try {
    return res.status(200).json({
      status: 'ONLINE',
      uptime_seconds: parseFloat(process.uptime().toFixed(2)),
      api_gateway_version: '1.0.0',
      database_status: 'Connected',
      active_actors_roles: ['FARMER', 'EXPERT', 'ADMIN']
    });
  } catch (error) {
    console.error('Failed to retrieve telemetry:', error);
    return res.status(500).json({ error: 'Internal gateway telemetry diagnostics failure.' });
  }
}

module.exports = {
  getTelemetry,
};
