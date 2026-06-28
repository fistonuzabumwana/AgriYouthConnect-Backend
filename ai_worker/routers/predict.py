from fastapi import APIRouter, HTTPException
from schemas.payloads import AdvisoryRequest, AdvisoryResponse, InputOptimization, RiskMetric
from services.advisory_engine import get_crop_advisory
from services.yield_engine import calculate_yield_and_risks

router = APIRouter()

@router.post("/advisory", response_model=AdvisoryResponse)
def predict_advisory(payload: AdvisoryRequest):
    """
    POST endpoint processing farmer crop profiles to generate agricultural insights.
    """
    try:
        # 1. Retrieve rule-based crop suggestions
        advisory_data = get_crop_advisory(
            district=payload.district,
            crop_type=payload.crop_type,
            current_month=payload.current_month
        )

        # 2. Estimate harvest outcomes and risks
        yield_data = calculate_yield_and_risks(
            district=payload.district,
            crop_type=payload.crop_type,
            current_month=payload.current_month
        )

        # 3. Assemble and return validated response payload
        return AdvisoryResponse(
            optimal_planting_window=advisory_data["planting_window"],
            input_optimization=InputOptimization(
                fertilizer_type=advisory_data["fertilizer"],
                application_interval_weeks=advisory_data["interval_weeks"],
                quantity_kg_per_ha=advisory_data["quantity_kg"],
                application_instructions=advisory_data["instructions"]
            ),
            irrigation_threshold_m3_per_ha=advisory_data["irrigation_m3"],
            yield_forecast_tons_per_ha=yield_data["yield_forecast_tons_per_ha"],
            risk_metrics=[
                RiskMetric(
                    hazard_name=r["hazard_name"],
                    probability_pct=r["probability_pct"],
                    warning_level=r["warning_level"]
                ) for r in yield_data["risk_metrics"]
            ],
            overall_status=yield_data["overall_status"]
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Predictive analysis worker failed: {str(e)}"
        )
