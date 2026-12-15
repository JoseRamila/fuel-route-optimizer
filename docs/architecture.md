# Architecture and tradeoffs

```mermaid
flowchart LR
  UI["React / Leaflet"] --> API["Django REST API"]
  API -->|"Live request"| ORS["OpenRouteService"]
  ORS --> Planner
  API -->|"Sample request"| Sample["Synthetic route and stations"]
  Sample --> Planner["Fuel plan calculation"]
  CSV["Fuel price CSV + city coordinates"] --> Planner
  Planner -->|"Plan or explicit 422"| API
```

## Decisions

- **Validate at the API boundary.** A browser check gives quick feedback, but the API independently validates required locations and finite vehicle parameters.
- **Keep provider errors separate.** An upstream failure is different from a reachable route with no feasible fuel plan. The API maps provider timeouts and malformed responses to clear errors without forwarding raw provider details.
- **Make the demo repeatable.** The sample reuses the same stop selection and cost calculation as the live endpoint, using fixed inputs instead of credentials. Both API tests and humans can use it.
- **Separate feasibility from estimation.** The optimizer checks each leg against nominal range. It never returns a total estimated cost for an infeasible route. A route within range can legitimately have no planned refuel stop.
- **Use simple cost assumptions for this dataset.** The planner prefers low prices among reachable stops. Costs use selected station prices as references and are not a fuel inventory or full tank-purchase simulation. A future version could use precise station coordinates, real detour costs, and a search that minimizes total cost under fuel constraints.
