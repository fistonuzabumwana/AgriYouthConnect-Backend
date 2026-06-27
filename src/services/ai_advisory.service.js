const axios = require('axios');

const FASTAPI_WORKER_URL = process.env.FASTAPI_WORKER_URL || 'http://127.0.0.1:8000/api/v1/predict/advisory';

/**
 * Pipes advisory request to the Python FastAPI worker or falls back to local rules
 */
async function getAdvisory(farmerId, district, sector, cropType, currentMonth) {
  try {
    const response = await axios.post(FASTAPI_WORKER_URL, {
      farmer_id: farmerId,
      district: district,
      sector: sector,
      crop_type: cropType,
      current_month: currentMonth
    });

    return response.data;
  } catch (error) {
    console.warn(`[AI Advisory Service] WARNING: FastAPI worker offline or error occurred. Serving local fallback matrix.`);
    
    // Serve fallback agricultural matrix with standard mappings
    return getLocalAdvisoryFallback(district, cropType, currentMonth);
  }
}

/**
 * Local Predefined Rwanda Agricultural Matrix (Backup Fallback)
 */
function getLocalAdvisoryFallback(district, cropType, currentMonth) {
  const normalizedCrop = cropType.trim().toLowerCase();
  
  let fertilizer = 'NPK 17-17-17';
  let quantity = 300;
  let interval = 4;
  let instructions = 'Apply standard NPK mix under row hilling. Combine with organic compost.';
  let irrigation = 150;
  let yieldForecast = 2.0;

  if (normalizedCrop.includes('maize')) {
    fertilizer = 'DAP & Urea';
    quantity = 250;
    interval = 3;
    instructions = 'Apply DAP during sowing, top-dress with Urea at 4 weeks after weeding.';
    irrigation = 180;
    yieldForecast = 3.5;
  } else if (normalizedCrop.includes('bean')) {
    fertilizer = 'Organic Compost';
    quantity = 120;
    interval = 2;
    instructions = 'Rely on high-nitrogen organic compost. Ensure row-spacing aerates loam soil.';
    irrigation = 90;
    yieldForecast = 1.4;
  } else if (normalizedCrop.includes('potato')) {
    fertilizer = 'NPK 17-17-17';
    quantity = 300;
    interval = 4;
    instructions = 'Apply during hilling. Volcanic soils benefit from high phosphorus NPK formulas.';
    irrigation = 110;
    yieldForecast = 15.8;
  } else if (normalizedCrop.includes('coffee')) {
    fertilizer = 'NPK 20-10-10';
    quantity = 400;
    interval = 8;
    instructions = 'Apply in circles matching canopy drip lines. Mulch heavily to retain moisture.';
    irrigation = 250;
    yieldForecast = 2.1;
  }

  return {
    optimal_planting_window: "September 15 - October 15 (Season A Fallback)",
    input_optimization: {
      fertilizer_type: fertilizer,
      application_interval_weeks: interval,
      quantity_kg_per_ha: parseFloat(quantity),
      application_instructions: instructions
    },
    irrigation_threshold_m3_per_ha: parseFloat(irrigation),
    yield_forecast_tons_per_ha: parseFloat(yieldForecast),
    risk_metrics: [
      {
        hazard_name: "Drought Risk",
        probability_pct: 25.0,
        warning_level: "Medium"
      },
      {
        hazard_name: "Flood Risk",
        probability_pct: 15.0,
        warning_level: "Low"
      },
      {
        hazard_name: "Pest & Disease Outbreak",
        probability_pct: 35.0,
        warning_level: "Medium"
      }
    ],
    overall_status: "FastAPI Advisory offline. Served local fallback guidelines successfully."
  };
}

module.exports = {
  getAdvisory,
};
