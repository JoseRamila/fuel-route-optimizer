import { fetchApi } from "./apiClient";

import type {
  OptimizeFuelRouteRequest,
  OptimizeFuelRouteResponse,
} from "../types/routeOptimizer.types";

export function optimizeFuelRouteApi(
  payload: OptimizeFuelRouteRequest,
): Promise<OptimizeFuelRouteResponse> {
  return fetchApi("/api/routes/optimize-fuel/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function sampleFuelRouteApi(): Promise<OptimizeFuelRouteResponse> {
  return fetchApi("/api/routes/sample/");
}
