from typing import Dict, Any

# Regional Rwanda Agricultural Datasets
_CROP_ADVISORY_MATRIX: Dict[str, Dict[str, Dict[str, Any]]] = {
    "Musanze": {
        "Irish Potatoes": {
            "planting_window": "September 15 - October 15 (Season A) or February 15 - March 15 (Season B)",
            "fertilizer": "NPK 17-17-17",
            "interval_weeks": 4,
            "quantity_kg": 300.0,
            "instructions": "Apply during soil preparation and hilling. Volcanic soils require strong phosphorus backing.",
            "irrigation_m3": 120.0
        },
        "Maize": {
            "planting_window": "September 01 - September 30 (Season A)",
            "fertilizer": "DAP & Urea",
            "interval_weeks": 3,
            "quantity_kg": 250.0,
            "instructions": "Apply DAP at planting, top-dress with Urea at 4 weeks when weeded.",
            "irrigation_m3": 150.0
        },
        "Beans": {
            "planting_window": "September 15 - October 10 (Season A) or March 01 - March 25 (Season B)",
            "fertilizer": "Organic Compost & NPK",
            "interval_weeks": 2,
            "quantity_kg": 150.0,
            "instructions": "Combine organic compost with minimal NPK. Volcanic loam is highly fertile.",
            "irrigation_m3": 80.0
        },
        "Coffee": {
            "planting_window": "October 01 - November 15",
            "fertilizer": "NPK 20-10-10",
            "interval_weeks": 8,
            "quantity_kg": 400.0,
            "instructions": "Apply twice per year around canopy drip lines. Mulch heavily to retain moisture.",
            "irrigation_m3": 200.0
        }
    },
    "Nyagatare": {
        "Maize": {
            "planting_window": "September 15 - October 15 (Season A) or February 15 - March 15 (Season B)",
            "fertilizer": "NPK 15-15-15 & Urea",
            "interval_weeks": 3,
            "quantity_kg": 280.0,
            "instructions": "East savanna requires NPK + Urea top-dress due to lower rain profiles. Apply during morning hours.",
            "irrigation_m3": 350.0
        },
        "Beans": {
            "planting_window": "October 01 - October 30 (Season A)",
            "fertilizer": "DAP",
            "interval_weeks": 3,
            "quantity_kg": 120.0,
            "instructions": "Plant in early season. Save compost layers on crop rows to block hot sun evapotranspiration.",
            "irrigation_m3": 180.0
        },
        "Coffee": {
            "planting_window": "October 15 - November 15",
            "fertilizer": "NPK 20-10-10",
            "interval_weeks": 6,
            "quantity_kg": 450.0,
            "instructions": "Require shade trees and active channel irrigation lines inside semi-arid fields.",
            "irrigation_m3": 450.0
        },
        "Irish Potatoes": {
            "planting_window": "September 15 - October 15",
            "fertilizer": "NPK 17-17-17",
            "interval_weeks": 4,
            "quantity_kg": 320.0,
            "instructions": "Sandy clay soils require regular watering. Hilling must cover tubers completely.",
            "irrigation_m3": 280.0
        }
    },
    "Rubavu": {
        "Irish Potatoes": {
            "planting_window": "September 01 - September 30 (Season A) or February 10 - March 10 (Season B)",
            "fertilizer": "NPK 17-17-17",
            "interval_weeks": 4,
            "quantity_kg": 290.0,
            "instructions": "High clay moisture. Limit watering to avoid tuber rot. Apply fertilizer during hilling.",
            "irrigation_m3": 90.0
        },
        "Beans": {
            "planting_window": "September 15 - October 15 (Season A) or March 01 - March 31 (Season B)",
            "fertilizer": "Organic Compost",
            "interval_weeks": 2,
            "quantity_kg": 100.0,
            "instructions": "Lake basin fertile loam requires primarily organic feed rather than inorganic NPK.",
            "irrigation_m3": 70.0
        },
        "Maize": {
            "planting_window": "September 10 - September 30 (Season A)",
            "fertilizer": "DAP & Urea",
            "interval_weeks": 3,
            "quantity_kg": 240.0,
            "instructions": "Apply DAP at sowing. Use Urea top-dressing after first weeding round.",
            "irrigation_m3": 110.0
        },
        "Coffee": {
            "planting_window": "October 01 - November 05",
            "fertilizer": "NPK 20-10-10",
            "interval_weeks": 8,
            "quantity_kg": 380.0,
            "instructions": "Lake breeze maintains humidity. Prune regularly to prevent leaf rust spreading.",
            "irrigation_m3": 160.0
        }
    }
}

# General default advisory for unmatched districts
_DEFAULT_ADVISORY = {
    "planting_window": "September 15 - October 15 (Season A)",
    "fertilizer": "NPK 15-15-15",
    "interval_weeks": 4,
    "quantity_kg": 200.0,
    "instructions": "Standard NPK fertilizer guidelines. Ensure organic compost mixing.",
    "irrigation_m3": 200.0
}

def get_crop_advisory(district: str, crop_type: str, current_month: str) -> Dict[str, Any]:
    """
    Search crop advisory matrix matching Rwandan geographic region.
    """
    district_normalized = district.trim().title() if hasattr(district, 'trim') else district.strip().title()
    crop_normalized = crop_type.trim() if hasattr(crop_type, 'trim') else crop_type.strip()
    
    # Capitalize first letter of each crop word
    crop_normalized = " ".join([w.capitalize() for w in crop_normalized.split()])

    # Lookup district matrix
    district_data = _CROP_ADVISORY_MATRIX.get(district_normalized)
    if not district_data:
        # Check fallback to default district mapping if unmatched
        district_data = _CROP_ADVISORY_MATRIX.get("Musanze")

    advisory = district_data.get(crop_normalized)
    if not advisory:
        # Fallback to default crop advisory if crop is unmatched
        advisory = _DEFAULT_ADVISORY

    return advisory
