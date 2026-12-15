# Fuel Route Optimizer

Plan refueling stops for a US road trip using a vehicle's range, miles per gallon, and a snapshot of fuel prices. The result shows the route, candidate stops, estimated gallons, and an estimated fuel cost.

**Try it without a key:** start the app locally, open the frontend, and select **Try sample route**. The example runs the real planning algorithm on synthetic Chicago-to-Houston data. Its path and prices are illustrative, not live navigation.

![Fuel Route Optimizer dashboard](docs/screenshots/dashboard.png)

*Screenshot from an earlier build illustrating the route and recommendations.*

## Run locally

Requires **Python 3.12** and **Node.js 22**. The fuel price CSV is already in the repo.

In one terminal, from the repo root:

```bash
cd backend
python -m venv .venv
# macOS/Linux: source .venv/bin/activate
# Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py runserver
```

In a second terminal, from the repo root:

```bash
cd frontend
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The frontend targets `http://127.0.0.1:8000` by default. For live routing, copy `backend/.env.example` to `backend/.env`, set `OPENROUTESERVICE_API_KEY`, and restart the backend. Never put that key in a `VITE_` variable.

The backend can also be run in a **local development container**:

```bash
docker build -t fuel-route-api ./backend
docker run --rm -p 127.0.0.1:8000:8000 fuel-route-api
```

Add `--env-file backend/.env` after `--rm` if you want live routing in the container. The container uses Django's development server and is not configured for an internet deployment.

## How it works

1. React collects the route endpoints, vehicle range, and MPG. Django REST Framework validates the request.
2. In live mode, the OpenRouteService client geocodes both locations and obtains a route in miles with GeoJSON coordinates. The sample skips the provider and supplies a fixed route and stations.
3. The optimizer looks for reachable stops near the route. It prefers the cheapest stop in a late-refueling window, then considers earlier reachable stops if needed. It checks that every leg, including the final leg, fits within the vehicle's range.
4. The API calculates estimated gallons and fuel cost and returns the route and recommendations to the Leaflet map. When there is no feasible plan, it returns a clear error rather than displaying a successful route.

See [architecture and tradeoffs](docs/architecture.md) for the main engineering decisions.

## API

| Request | Purpose |
| --- | --- |
| `GET /api/routes/health/` | Liveness of the HTTP service |
| `GET /api/routes/sample/` | Synthetic sample computed by the optimizer; no routing key required |
| `POST /api/routes/optimize-fuel/` | Compute a plan using live OpenRouteService routing |

```json
{
  "start": "Chicago, IL",
  "finish": "Houston, TX",
  "vehicle_range_miles": 500,
  "fuel_efficiency_mpg": 10
}
```

Invalid input returns **400**. An unrecognized city or a route with no feasible fuel plan returns **422**; the latter includes `route_not_feasible`. Missing live configuration returns **503**. Upstream failures return **502** or **504** without exposing upstream bodies or credentials.

## Tests

From `backend/`, run `python manage.py check` and `python manage.py test`. From `frontend/`, run `npm ci`, `npm run typecheck`, and `npm run build`. [GitHub Actions](https://github.com/JoseRamila/fuel-route-optimizer/actions) is configured to run both jobs on pull requests and updates to `main`. Tests use synthetic or mocked provider data and do not require a real routing key.

## What the estimate does not cover

- Fuel prices are from a static dataset. Station coordinates are approximated at the city level, and proximity is not road detour distance.
- The greedy strategy chooses economical stops but does not prove the globally cheapest trip. Range, costs, and locations are estimates, not navigation or refueling advice.
- If no refuel is needed, zero represents no planned fuel purchase; the vehicle still consumes the reported gallons.
