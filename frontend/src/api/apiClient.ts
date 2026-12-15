import { API_BASE_URL } from "../config/env";

export class ApiRequestError extends Error {}

export async function fetchApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL.replace(/\/$/, "")}${path}`, {
      ...options,
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new ApiRequestError("The route request timed out. Try again.");
    }
    throw new ApiRequestError("Couldn't reach the route API. Check that the backend is running.");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data?.detail;
    throw new ApiRequestError(
      typeof detail === "string" && detail
        ? detail
        : "Check the locations, vehicle range, and fuel efficiency, then try again.",
    );
  }
  if (data === null) {
    throw new ApiRequestError("The route API returned an invalid response.");
  }
  return data as T;
}
