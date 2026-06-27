from typing import Dict, Any, List

# Standard baseline harvests in Metric Tons per Hectare for Rwandan crops
_BASE_CROP_YIELDS = {
    "Maize": 3.8,
    "Beans": 1.6,
    "Irish Potatoes": 16.5,
    "Coffee": 2.4
}

def calculate_yield_and_risks(district: str, crop_type: str, current_month: str) -> Dict[str, Any]:
    """
    Algorithmic estimator that evaluates crop yields and hazards based on region and season.
    """
    district_normalized = district.strip().title()
    crop_normalized = " ".join([w.capitalize() for w in crop_type.strip().split()])
    month_normalized = current_month.strip().lower()

    # 1. Calculate yield forecast
    base_yield = _BASE_CROP_YIELDS.get(crop_normalized, 2.0)
    
    # Regional multipliers based on climate terrain compatibility
    yield_multiplier = 1.0
    if district_normalized == "Musanze":
        if crop_normalized == "Irish Potatoes":
            yield_multiplier = 1.22  # Highly suitable volcanic slopes
        elif crop_normalized == "Maize":
            yield_multiplier = 0.95  # Cold mountain weather slows maturity
    elif district_normalized == "Nyagatare":
        if crop_normalized == "Maize":
            yield_multiplier = 1.15  # Warm savanna sun benefits grain fill
        elif crop_normalized == "Irish Potatoes":
            yield_multiplier = 0.75  # Too warm for premium potato tubers
    elif district_normalized == "Rubavu":
        if crop_normalized == "Beans":
            yield_multiplier = 1.12  # Rich moist basin
        elif crop_normalized == "Irish Potatoes":
            yield_multiplier = 1.08

    # Seasonal month planting efficiency penalties
    month_multiplier = 1.0
    # Dry seasons are not optimal for sowing non-irrigated crops
    if month_normalized in ["june", "july", "august"]:
        month_multiplier = 0.65
    elif month_normalized in ["january", "february"] and crop_normalized == "Maize":
        month_multiplier = 0.80

    forecasted_yield = round(base_yield * yield_multiplier * month_multiplier, 2)

    # 2. Estimate hazard risks
    drought_prob = 15.0
    flood_prob = 10.0
    pest_prob = 20.0

    # Adjust drought based on region and dry months
    if district_normalized == "Nyagatare":
        drought_prob += 25.0
        if month_normalized in ["june", "july", "august", "january"]:
            drought_prob += 30.0
    else:
        if month_normalized in ["june", "july", "august"]:
            drought_prob += 20.0

    # Adjust flood based on wet regions and wet months
    if district_normalized in ["Musanze", "Rubavu"]:
        flood_prob += 15.0
        if month_normalized in ["april", "may", "november"]:
            flood_prob += 35.0
    else:
        if month_normalized in ["april", "may"]:
            flood_prob += 15.0

    # Adjust pest outbreak risk based on humidity and crop type
    if crop_normalized == "Maize":
        # Fall Armyworm is common in Rwanda maize fields
        pest_prob = 35.0
        if month_normalized in ["september", "october"]:
            pest_prob += 15.0
    elif crop_normalized == "Beans":
        # Bean stem maggot
        pest_prob = 25.0
    elif crop_normalized == "Irish Potatoes":
        # Late Blight disease thrives in cold wet environments
        pest_prob = 30.0
        if district_normalized == "Musanze" and month_normalized in ["october", "november"]:
            pest_prob += 25.0
    elif crop_normalized == "Coffee":
        # Coffee Leaf Rust
        pest_prob = 20.0

    # Caps probabilities at 100%
    drought_prob = min(drought_prob, 95.0)
    flood_prob = min(flood_prob, 95.0)
    pest_prob = min(pest_prob, 95.0)

    # 3. Build structured Risk Objects
    risk_metrics = [
        {
            "hazard_name": "Drought Risk",
            "probability_pct": drought_prob,
            "warning_level": "High" if drought_prob >= 50 else ("Medium" if drought_prob >= 25 else "Low")
        },
        {
            "hazard_name": "Flood Risk",
            "probability_pct": flood_prob,
            "warning_level": "High" if flood_prob >= 50 else ("Medium" if flood_prob >= 25 else "Low")
        },
        {
            "hazard_name": "Pest & Disease Outbreak",
            "probability_pct": pest_prob,
            "warning_level": "High" if pest_prob >= 50 else ("Medium" if pest_prob >= 25 else "Low")
        }
    ]

    # Calculate overall advising status
    overall_status = "Good agricultural conditions. Standard sowing window active."
    high_risks = [r["hazard_name"] for r in risk_metrics if r["warning_level"] == "High"]
    
    if high_risks:
        overall_status = f"Warning: High environmental risk detected for {', '.join(high_risks)}. Adopt mitigations."
    elif month_multiplier < 1.0:
        overall_status = "Sub-optimal seasonal planting window. Consider delaying sowing or prepare irrigation."

    return {
        "yield_forecast_tons_per_ha": forecasted_yield,
        "risk_metrics": risk_metrics,
        "overall_status": overall_status
    }
