import httpx

from datetime import datetime, timedelta, timezone

from app.services.aqi import calculate_overall_aqi


OPEN_METEO_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"


async def geocode_city(city: str):
    """
    Convert a city/place name into geographic coordinates
    using the Open-Meteo Geocoding API.
    """
    params = {
        "name": city,
        "count": 1,
        "language": "en",
        "format": "json",
    }

    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.get(
            GEOCODING_URL,
            params=params,
        )
        response.raise_for_status()
        data = response.json()

    results = data.get("results", [])

    if not results:
        return None

    location = results[0]

    return {
        "name": location.get("name"),
        "country": location.get("country"),
        "latitude": location.get("latitude"),
        "longitude": location.get("longitude"),
    }


async def fetch_air_quality(latitude: float, longitude: float):
    """
    Fetch hourly air-quality data from Open-Meteo.

    We request the previous 24 hours plus the current hour so that
    the backend can calculate the averaging periods needed by CPCB.
    """
    now = datetime.now(timezone.utc)
    start_time = now - timedelta(hours=23)
    end_time = now

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "hourly": (
            "pm10,"
            "pm2_5,"
            "nitrogen_dioxide,"
            "ozone,"
            "sulphur_dioxide,"
            "carbon_monoxide"
        ),
        "start_hour": start_time.strftime("%Y-%m-%dT%H:00"),
        "end_hour": end_time.strftime("%Y-%m-%dT%H:00"),
        "timezone": "UTC",
        "domains": "cams_global",
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(
            OPEN_METEO_URL,
            params=params,
        )
        response.raise_for_status()
        return response.json()


def average(values):
    """
    Calculate the average of available numeric values.

    None values are ignored.
    Returns None if there are no valid values.
    """
    valid_values = [
        value
        for value in values
        if value is not None
    ]

    if not valid_values:
        return None

    return sum(valid_values) / len(valid_values)


def calculate_24_hour_average(values):
    """
    Calculate the average of the available hourly values.
    """
    return average(values[-24:])


def calculate_8_hour_average(values):
    """
    Calculate the average of the latest 8 available hourly values.
    """
    return average(values[-8:])


def prepare_pollutant_concentrations(data):
    """
    Convert Open-Meteo hourly data into concentrations
    suitable for our CPCB AQI calculation.

    Open-Meteo units:
    - PM10: µg/m³
    - PM2.5: µg/m³
    - NO2: µg/m³
    - SO2: µg/m³
    - O3: µg/m³
    - CO: µg/m³

    CPCB calculation in our AQI module:
    - PM10: µg/m³
    - PM2.5: µg/m³
    - NO2: µg/m³
    - SO2: µg/m³
    - O3: µg/m³
    - CO: mg/m³

    Therefore CO must be converted from µg/m³ to mg/m³
    before being passed to calculate_overall_aqi().
    """
    hourly = data.get("hourly", {})

    pm10 = calculate_24_hour_average(
        hourly.get("pm10", [])
    )

    pm25 = calculate_24_hour_average(
        hourly.get("pm2_5", [])
    )

    no2 = calculate_24_hour_average(
        hourly.get("nitrogen_dioxide", [])
    )

    so2 = calculate_24_hour_average(
        hourly.get("sulphur_dioxide", [])
    )

    o3 = calculate_8_hour_average(
        hourly.get("ozone", [])
    )

    co_micrograms = calculate_8_hour_average(
        hourly.get("carbon_monoxide", [])
    )

    # Open-Meteo provides CO in µg/m³.
    # Convert to mg/m³ for the CPCB CO breakpoints.
    co_milligrams = (
        co_micrograms / 1000
        if co_micrograms is not None
        else None
    )

    return {
        "pm10": pm10,
        "pm25": pm25,
        "no2": no2,
        "so2": so2,
        "o3": o3,
        "co": co_milligrams,
    }


async def get_aqi(latitude: float, longitude: float):
    """
    Fetch air-quality data and calculate CPCB AQI.
    """
    data = await fetch_air_quality(
        latitude,
        longitude,
    )

    concentrations = prepare_pollutant_concentrations(data)

    aqi_result = calculate_overall_aqi(
        concentrations
    )

    return {
        "concentrations": concentrations,
        "aqi": aqi_result,
        "source": "Open-Meteo Air Quality API",
    }

