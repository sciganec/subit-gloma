# SUBIT-GLOMA v0.1.0

## Torus Glider Visual Lab

Initial milestone release of the interactive visualization component.

## Included

- Python HTTP backend.
- Simulation state management.
- Conway's Game of Life B3/S23.
- 20 x 20 toroidal grid.
- Five-cell glider initialization.
- Generation and population tracking.
- Glider center and trajectory history.
- Interactive Three.js visualization.
- Play, Step, and Reset controls.
- JSON API endpoints.

## Research Foundation

The project includes computational research implementations and documentation concerning glider dynamics on multiple topological surfaces and graph structures.

## Validation

The following local API operations have been tested:

- GET /api/state
- POST /api/step
- POST /api/reset

The reset and single-step behavior produced the expected generation, population, and history values.

## Limitations

- The visual interface currently supports the torus only.
- Other research topologies are not yet exposed through the frontend.
- Three.js is loaded from jsDelivr.
- Simulation history is not persisted between server restarts.
- Online deployment has not yet been validated.

## Next Development Goals

- Online deployment.
- Additional topology visualizations.
- Hyperbolic graph visualization.
- Comparative glider experiments.
- Expanded trajectory and periodicity analysis.
