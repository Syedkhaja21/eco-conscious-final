from typing import Optional


# CPCB National AQI concentration breakpoints.
#
# Concentrations:
# PM10, PM2.5, NO2, O3, SO2 -> µg/m³
# CO -> mg/m³
#
# AQI ranges:
# Good          0-50
# Satisfactory  51-100
# Moderate      101-200
# Poor          201-300
# Very Poor     301-400
# Severe        401-500

BREAKPOINTS = {
    "pm10": [
    (0, 50, 0, 50),
    (50, 100, 51, 100),
    (100, 250, 101, 200),
    (250, 350, 201, 300),
    (350, 430, 301, 400),
    (430, float("inf"), 401, 500),
],
   "pm25": [
    (0, 30, 0, 50),
    (30, 60, 51, 100),
    (60, 90, 101, 200),
    (90, 120, 201, 300),
    (120, 250, 301, 400),
    (250, float("inf"), 401, 500),
],
   "no2": [
    (0, 40, 0, 50),
    (40, 80, 51, 100),
    (80, 180, 101, 200),
    (180, 280, 201, 300),
    (280, 400, 301, 400),
    (400, float("inf"), 401, 500),
],
    "o3": [
        (0, 50, 0, 50),
        (51, 100, 51, 100),
        (101, 168, 101, 200),
        (169, 208, 201, 300),
        (209, 748, 301, 400),
        (749, float("inf"), 401, 500),
    ],
    "so2": [
    (0, 40, 0, 50),
    (40, 80, 51, 100),
    (80, 380, 101, 200),
    (380, 800, 201, 300),
    (800, 1600, 301, 400),
    (1600, float("inf"), 401, 500),
],
    "co": [
        (0, 1.0, 0, 50),
        (1.1, 2.0, 51, 100),
        (2.1, 10.0, 101, 200),
        (10.1, 17.0, 201, 300),
        (17.1, 34.0, 301, 400),
        (34.1, float("inf"), 401, 500),
    ],
}


def calculate_sub_index(
    concentration: float,
    concentration_low: float,
    concentration_high: float,
    aqi_low: float,
    aqi_high: float,
) -> int:
    """
    Calculate AQI sub-index using linear interpolation.
    """
    if concentration_high == concentration_low:
        return int(round(aqi_low))

    index = (
        (aqi_high - aqi_low)
        / (concentration_high - concentration_low)
        * (concentration - concentration_low)
        + aqi_low
    )

    return round(index)


def calculate_pollutant_sub_index(
    pollutant: str,
    concentration: Optional[float],
) -> Optional[int]:
    """
    Calculate the CPCB AQI sub-index for one pollutant.

    Returns None when concentration is unavailable or invalid.
    """
    if concentration is None:
        return None

    if concentration < 0:
        return None

    pollutant_breakpoints = BREAKPOINTS.get(pollutant)

    if not pollutant_breakpoints:
        return None

    for (
        concentration_low,
        concentration_high,
        aqi_low,
        aqi_high,
    ) in pollutant_breakpoints:

        if concentration_low <= concentration <= concentration_high:
            return min(
                500,
                calculate_sub_index(
                    concentration,
                    concentration_low,
                    concentration_high,
                    aqi_low,
                    aqi_high,
                ),
            )

    return 500


def get_aqi_category(aqi: int) -> str:
    """
    Convert AQI number into CPCB category.
    """
    if aqi <= 50:
        return "Good"
    elif aqi <= 100:
        return "Satisfactory"
    elif aqi <= 200:
        return "Moderate"
    elif aqi <= 300:
        return "Poor"
    elif aqi <= 400:
        return "Very Poor"
    else:
        return "Severe"


def calculate_overall_aqi(pollutants: dict) -> dict:
    """
    Calculate pollutant sub-indices and determine
    the overall AQI from the highest valid sub-index.
    """

    sub_indices = {}

    for pollutant, concentration in pollutants.items():
        sub_index = calculate_pollutant_sub_index(
            pollutant,
            concentration,
        )

        if sub_index is not None:
            sub_indices[pollutant] = sub_index

    if not sub_indices:
        raise ValueError("No valid pollutant data available")

    dominant_pollutant = max(
        sub_indices,
        key=sub_indices.get,
    )

    overall_aqi = sub_indices[dominant_pollutant]

    return {
        "value": overall_aqi,
        "category": get_aqi_category(overall_aqi),
        "dominant_pollutant": dominant_pollutant,
        "sub_indices": sub_indices,
    }