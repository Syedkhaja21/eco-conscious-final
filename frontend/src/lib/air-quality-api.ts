const API_BASE_URL = import.meta.env["VITE_API_BASE_URL"] || "http://127.0.0.1:8000";
export type LocationResult = {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
};

export type AqiResult = {
  concentrations: {
    pm10: number | null;
    pm25: number | null;
    no2: number | null;
    so2: number | null;
    o3: number | null;
    co: number | null;
  };

  aqi: {
    value: number;
    category: string;
    dominant_pollutant: string;
    sub_indices: Record<string, number>;
  };

  source: string;
};

export type AirQualityAIResponse = {
  summary: string;
  causes: string[];
  impacts: string[];

  solutions: {
    individual: string[];
    community: string[];
    government: string[];
    industry: string[];
  };

  recommended_actions: string[];
};

export type CommunityAction = {
  id: number;
  name: string;
  city: string;
  text: string;
  likes: number;
  comments: number;
};

export type CommunityComment = {
  id: number;
  name: string;
  comment: string;
};

/* =========================================================
   CITY SEARCH
   ========================================================= */

export async function searchCity(city: string): Promise<LocationResult> {
  const response = await fetch(`${API_BASE_URL}/api/geocode?city=${encodeURIComponent(city)}`);

  if (!response.ok) {
    throw new Error("Unable to search for the city.");
  }

  const data = await response.json();

  // Support either:
  // { location: {...} }
  // or:
  // { name, country, latitude, longitude }
  const location = data.location ?? data;

  if (
    !location ||
    typeof location.latitude !== "number" ||
    typeof location.longitude !== "number"
  ) {
    throw new Error(data?.message || "City not found.");
  }

  return {
    name: location.name ?? city,
    country: location.country ?? "",
    latitude: location.latitude,
    longitude: location.longitude,
  };
}

export async function fetchAqi(latitude: number, longitude: number): Promise<AqiResult> {
  const response = await fetch(
    `${API_BASE_URL}/api/aqi?latitude=${latitude}&longitude=${longitude}`,
  );

  if (!response.ok) {
    throw new Error("Unable to fetch air-quality data.");
  }

  return response.json();
}

/* =========================================================
   AI AIR QUALITY EXPLANATION
   ========================================================= */

export async function getAirQualityAI(
  city: string,
  aqiData: AqiResult,
): Promise<AirQualityAIResponse> {
  const response = await fetch(`${API_BASE_URL}/api/ai/explain-air-quality`, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      city,
      aqi: aqiData.aqi.value,
      category: aqiData.aqi.category,
      dominant_pollutant: aqiData.aqi.dominant_pollutant,

      pm10: aqiData.concentrations.pm10,
      pm25: aqiData.concentrations.pm25,
      no2: aqiData.concentrations.no2,
      so2: aqiData.concentrations.so2,
      o3: aqiData.concentrations.o3,
      co: aqiData.concentrations.co,
    }),
  });

  if (!response.ok) {
    throw new Error("Unable to generate AI air-quality insights.");
  }

  return response.json();
}

/* =========================================================
   COMMUNITY ACTIONS
   ========================================================= */

export async function fetchCommunityActions(): Promise<CommunityAction[]> {
  const response = await fetch(`${API_BASE_URL}/api/community/actions`);

  if (!response.ok) {
    throw new Error("Failed to fetch community actions.");
  }

  return response.json();
}

export async function createCommunityAction(
  name: string,
  city: string,
  text: string,
): Promise<CommunityAction> {
  const response = await fetch(`${API_BASE_URL}/api/community/actions`, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      name,
      city,
      text,
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to create community action.");
  }

  return response.json();
}

export async function likeCommunityAction(actionId: number): Promise<{
  action_id: number;
  likes: number;
}> {
  const response = await fetch(`${API_BASE_URL}/api/community/actions/${actionId}/like`, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      user_id: null,
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to like community action.");
  }

  return response.json();
}

/* =========================================================
   COMMUNITY COMMENTS
   ========================================================= */

export async function fetchCommunityComments(actionId: number): Promise<CommunityComment[]> {
  const response = await fetch(`${API_BASE_URL}/api/community/actions/${actionId}/comments`);

  if (!response.ok) {
    throw new Error("Failed to fetch community comments.");
  }

  return response.json();
}
