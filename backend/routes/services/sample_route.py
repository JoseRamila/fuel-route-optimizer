"""Synthetic, deterministic inputs for a hands-on demo without API credentials."""

SAMPLE_GEOMETRY = {
    "type": "LineString",
    "coordinates": [
        [-87.63, 41.88], [-90.20, 38.63], [-90.05, 35.15],
        [-92.29, 34.75], [-93.75, 32.52], [-95.37, 29.76],
    ],
}

SAMPLE_STOPS = [
    {
        "opis_truckstop_id": code,
        "truckstop_name": name,
        "city": city,
        "state": state,
        "longitude": longitude,
        "latitude": latitude,
        "distance_along_route_miles": mile,
        "distance_from_route_miles": 0,
        "retail_price": price,
    }
    for code, name, city, state, longitude, latitude, mile, price in [
        ("S1", "Sample Stop A", "St. Louis", "MO", -90.20, 38.63, 300, 3.70),
        ("S2", "Sample Stop B", "Memphis", "TN", -90.05, 35.15, 480, 3.20),
        ("S3", "Sample Stop C", "Little Rock", "AR", -92.29, 34.75, 650, 3.40),
        ("S4", "Sample Stop D", "Shreveport", "LA", -93.75, 32.52, 890, 3.10),
    ]
]
