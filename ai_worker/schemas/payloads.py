from pydantic import BaseModel, Field
from typing import List

class AdvisoryRequest(BaseModel):
    farmer_id: str = Field(..., description="Unique ID of the farmer profile")
    district: str = Field(..., description="Location District in Rwanda")
    sector: str = Field(..., description="Location Sector in Rwanda")
    crop_type: str = Field(..., description="Target crop e.g. Maize, Beans, Coffee, Irish Potatoes")
    current_month: str = Field(..., description="Seasonal month e.g. September, January")

class InputOptimization(BaseModel):
    fertilizer_type: str = Field(..., description="NPK or organic type")
    application_interval_weeks: int = Field(..., description="Optimal weeks between feeds")
    quantity_kg_per_ha: float = Field(..., description="Amount in kg per hectare")
    application_instructions: str = Field(..., description="Specific usage guidelines")

class RiskMetric(BaseModel):
    hazard_name: str = Field(..., description="Drought, Flood, or Pest hazard")
    probability_pct: float = Field(..., description="Percentage risk estimation")
    warning_level: str = Field(..., description="Low, Medium, or High alert status")

class AdvisoryResponse(BaseModel):
    optimal_planting_window: str = Field(..., description="Optimal calendar window")
    input_optimization: InputOptimization = Field(..., description="NPK recommendations")
    irrigation_threshold_m3_per_ha: float = Field(..., description="Water depth required")
    yield_forecast_tons_per_ha: float = Field(..., description="Expected harvest metric tons")
    risk_metrics: List[RiskMetric] = Field(..., description="Calculated environmental hazard percentages")
    overall_status: str = Field(..., description="Summary status advice")
