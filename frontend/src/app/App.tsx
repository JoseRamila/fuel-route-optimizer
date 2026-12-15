import { ApiRequestError } from "../api/apiClient";
import { Fuel, MapPin, Target } from "lucide-react";

import { EmptyRouteState } from "./components/EmptyRouteState";
import { ErrorState } from "./components/ErrorState";
import { FuelStopCard } from "./components/FuelStopCard";
import { LoadingState } from "./components/LoadingState";
import { RouteMap } from "./components/RouteMap";
import { useRouteOptimization } from "./hooks/useRouteOptimization";
import { MetricsSection } from "./sections/MetricsSection";
import { OptimizationDetailsSection } from "./sections/OptimizationDetailsSection";
import { SearchPanel } from "./sections/SearchPanel";

import type { FuelStop } from "../types/routeOptimizer.types";

type MapFuelStop = {
  name: string;
  location: string;
  position: [number, number];
  mile: number;
  price: number;
  estimatedCost: number;
};

function formatMiles(value?: number) {
  if (value === undefined || value === null) return "—";

  return `${value.toLocaleString(undefined, {
    maximumFractionDigits: 2,
  })} mi`;
}

function toLeafletCoordinates(
  coordinates: [number, number][]
): [number, number][] {
  return coordinates.map(([longitude, latitude]) => [latitude, longitude]);
}

function buildMapFuelStops(fuelStops: FuelStop[]): MapFuelStop[] {
  return fuelStops
    .map((stop) => {
      if (stop.latitude === undefined || stop.longitude === undefined) {
        return null;
      }

      return {
        name: stop.truckstop_name,
        location:
          [stop.city, stop.state].filter(Boolean).join(", ") ||
          stop.address ||
          "Unknown location",
        position: [stop.latitude, stop.longitude],
        mile: stop.distance_along_route_miles,
        price: stop.retail_price,
        estimatedCost: stop.estimated_cost ?? stop.fuel_cost ?? 0,
      };
    })
    .filter((stop): stop is MapFuelStop => stop !== null);
}

export default function App() {
  const {
    startLocation,
    finishLocation,
    vehicleRangeMiles,
    fuelEfficiencyMpg,
    routeResult,
    isLoading,
    isError,
    error,
    loadSample,
    retryRoute,
    setStartLocation,
    setFinishLocation,
    setVehicleRangeMiles,
    setFuelEfficiencyMpg,
    swapLocations,
    calculateRoute,
  } = useRouteOptimization();

  const errorDetail = error instanceof ApiRequestError
    ? error.message
    : "Check the locations, vehicle range, and fuel efficiency, then try again.";

  const routePath = routeResult
    ? toLeafletCoordinates(routeResult.route_geojson.coordinates)
    : [];

  const startCoordinates =
    routePath[0] ?? ([41.8781, -87.6298] as [number, number]);

  const endCoordinates =
    routePath[routePath.length - 1] ?? ([29.7604, -95.3698] as [
      number,
      number,
    ]);

  const mapFuelStops = routeResult
    ? buildMapFuelStops(routeResult.fuel_stops)
    : [];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-br from-blue-600 to-green-500 p-3 rounded-xl">
                <Fuel className="w-8 h-8 text-white" />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Fuel Route Optimizer
                </h1>

                <p className="text-sm text-gray-600">
                  Route-based fuel stop optimization
                </p>
              </div>
            </div>

          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-8 py-8">
        <SearchPanel
          startLocation={startLocation}
          finishLocation={finishLocation}
          vehicleRangeMiles={vehicleRangeMiles}
          fuelEfficiencyMpg={fuelEfficiencyMpg}
          isLoading={isLoading}
          onStartLocationChange={setStartLocation}
          onFinishLocationChange={setFinishLocation}
          onVehicleRangeMilesChange={setVehicleRangeMiles}
          onFuelEfficiencyMpgChange={setFuelEfficiencyMpg}
          onSwapLocations={swapLocations}
          onCalculateRoute={calculateRoute}
        />

        <div className="mb-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={loadSample}
            disabled={isLoading}
            className="rounded-lg border border-blue-500 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
          >
            Try sample route
          </button>
          <span className="text-sm text-gray-600">Uses example data. No routing key required.</span>
        </div>

        {isError && <ErrorState detail={errorDetail} onRetry={retryRoute} />}
        {routeResult?.is_sample && (
          <p role="status" className="mb-6 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            Sample: illustrative route and fuel prices. Not for navigation.
          </p>
        )}

        {isLoading && <LoadingState />}

        <MetricsSection routeResult={routeResult} />

        <OptimizationDetailsSection routeResult={routeResult} />

        <div className="grid grid-cols-1 xl:grid-cols-[1fr,400px] gap-6">
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 h-[600px]">
            <RouteMap
              startLocation={startCoordinates}
              endLocation={endCoordinates}
              fuelStops={mapFuelStops}
              routePath={routePath}
            />
          </div>

          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Fuel className="w-5 h-5 text-green-600" />
              Recommended Fuel Stops
            </h2>

            <div className="space-y-4">
              {routeResult ? (
                <>
                  {routeResult.fuel_stops.map((stop, index) => (
                    <FuelStopCard
                      key={`${stop.opis_truckstop_id}-${index}`}
                      number={index + 1}
                      name={stop.truckstop_name}
                      location={
                        [stop.city, stop.state].filter(Boolean).join(", ") ||
                        stop.address ||
                        "Unknown location"
                      }
                      mile={stop.distance_along_route_miles}
                      price={stop.retail_price}
                      estimatedCost={stop.estimated_cost ?? stop.fuel_cost ?? 0}
                      segmentMiles={stop.segment_miles}
                      gallonsPurchased={stop.gallons_purchased}
                    />
                  ))}

                  <div className="bg-gradient-to-br from-blue-50 to-green-50 border border-blue-200 rounded-lg p-4 mt-6">
                    <div className="flex items-start gap-3">
                      <div className="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0">
                        <Target className="w-4 h-4" />
                      </div>

                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 mb-1">
                          Final segment
                        </h4>

                        <div className="flex items-center gap-1 text-sm text-gray-700 mb-2">
                          <MapPin className="w-4 h-4" />
                          <span>{routeResult.finish}</span>
                        </div>

                        <div className="text-sm">
                          <span className="text-gray-600">Distance: </span>

                          <span className="font-medium text-gray-900">
                            {formatMiles(
                              routeResult.final_segment.segment_miles
                            )}
                          </span>
                        </div>

                        {routeResult.final_segment.gallons_needed !==
                          undefined && (
                          <div className="text-sm mt-1">
                            <span className="text-gray-600">
                              Gallons needed:{" "}
                            </span>

                            <span className="font-medium text-gray-900">
                              {routeResult.final_segment.gallons_needed.toFixed(
                                2
                              )}{" "}
                              gal
                            </span>
                          </div>
                        )}

                        {routeResult.final_segment.price_per_gallon_used !== null && (
                          <div className="text-sm mt-1">
                            <span className="text-gray-600">
                              Estimated cost:{" "}
                            </span>

                            <span className="font-medium text-green-600">
                              $
                              {routeResult.final_segment.estimated_cost.toFixed(
                                2
                              )}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <EmptyRouteState />
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
