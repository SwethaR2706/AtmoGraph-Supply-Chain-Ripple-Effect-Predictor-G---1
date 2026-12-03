
const API_BASE_URL = "http://127.0.0.1:8000/api/v1";

export async function getCompanyNetwork(company, depth) {
  const url = new URL(
    `${API_BASE_URL}/network/${encodeURIComponent(company)}`
  );

  url.searchParams.set("depth", depth);

  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to fetch company network");
  }

  return response.json();
}

export async function getDisruptionEvents(limit = 50) {
  const url = new URL(
    "http://127.0.0.1:8000/api/v1/disruptions/events"
  );

  url.searchParams.set("limit", limit);

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Failed to fetch disruption events");
  }

  return response.json();
}
