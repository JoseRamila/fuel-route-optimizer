from math import isfinite

import requests
from django.conf import settings


OPENROUTESERVICE_BASE_URL = "https://api.openrouteservice.org"


class RoutingServiceError(Exception):
    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.status_code = status_code


def request_json(method, path: str, **kwargs) -> dict:
    try:
        response = method(f"{OPENROUTESERVICE_BASE_URL}{path}", **kwargs)
        response.raise_for_status()
        data = response.json()
    except requests.Timeout:
        raise RoutingServiceError("The routing provider timed out. Try again.", 504) from None
    except requests.RequestException:
        raise RoutingServiceError("The routing provider could not complete the request.") from None
    except ValueError:
        raise RoutingServiceError("The routing provider returned an invalid response.") from None

    if not isinstance(data, dict):
        raise RoutingServiceError("The routing provider returned an invalid response.")
    return data


def is_coordinate(value) -> bool:
    return (
        isinstance(value, list)
        and len(value) == 2
        and all(type(number) in (int, float) and isfinite(number) for number in value)
        and -180 <= value[0] <= 180
        and -90 <= value[1] <= 90
    )


def get_route(start: str, finish: str) -> dict:
    if not settings.OPENROUTESERVICE_API_KEY.strip():
        raise RoutingServiceError(
            "Live routing is not configured. Try the sample route instead.", 503
        )
    return get_driving_route(geocode_location(start), geocode_location(finish))


def geocode_location(location: str) -> list[float]:
    data = request_json(
        requests.get,
        "/geocode/search",
        params={
            "api_key": settings.OPENROUTESERVICE_API_KEY,
            "text": location,
            "boundary.country": "USA",
            "size": 1,
        },
        timeout=8,
    )
    try:
        features = data["features"]
        if features == []:
            raise RoutingServiceError(
                f"No US location was found for {location}. Enter a city and state.", 422
            )
        coordinates = features[0]["geometry"]["coordinates"]
        if is_coordinate(coordinates):
            return coordinates
    except (KeyError, IndexError, TypeError):
        pass
    raise RoutingServiceError("The routing provider returned invalid location data.")


def get_driving_route(start: list[float], finish: list[float]) -> dict:
    data = request_json(
        requests.post,
        "/v2/directions/driving-car/geojson",
        headers={"Authorization": settings.OPENROUTESERVICE_API_KEY},
        json={"coordinates": [start, finish], "units": "mi"},
        timeout=8,
    )
    try:
        feature = data["features"][0]
        distance = feature["properties"]["summary"]["distance"]
        geometry = feature["geometry"]
        coordinates = geometry["coordinates"]
        if (
            type(distance) in (int, float)
            and isfinite(distance)
            and distance > 0
            and geometry["type"] == "LineString"
            and isinstance(coordinates, list)
            and len(coordinates) >= 2
            and all(is_coordinate(point) for point in coordinates)
        ):
            return data
    except (KeyError, IndexError, TypeError):
        pass
    raise RoutingServiceError("The routing provider returned an invalid route.")
