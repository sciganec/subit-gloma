# SUBIT-GLOMA Architecture

## 1. Overview

SUBIT-GLOMA investigates cellular automata and glider dynamics on topological manifolds and related graph structures.

The software architecture separates mathematical structure, cellular dynamics, geometric representation, and visualization.

## 2. Conceptual Layers

The system consists of five conceptual layers.

### 2.1 Topology

Defines the global structure of the domain and boundary identification rules.

Research implementations include plane, cylinder, Mobius strip, torus, Klein bottle, and projective plane.

### 2.2 Neighborhood Graph

Defines which cells are adjacent.

The graph is determined by the topology and the selected construction rules. It must not be inferred from visual distances.

### 2.3 Cellular Automaton

Defines state transitions.

The current Visual Lab uses Conway's Game of Life with B3/S23 rules.

### 2.4 Geometric Embedding

Maps abstract cells to spatial coordinates.

The embedding is a representation of the structure and does not redefine cell adjacency.

### 2.5 Visualization

Renders the embedded structure and exposes interactive controls.

The current frontend uses Three.js and renders a toroidal grid.

## 3. Current Implementation

The current visualization consists of:

- `visualization/backend/server.py` — HTTP server and API.
- `visualization/backend/simulation.py` — simulation state and history.
- `visualization/frontend/index.html` — interactive 3D interface.
- `doc/GLoMa_report_02_ms/glider_manifolds.py` — manifold and cellular automaton implementation.

The backend imports the research implementation rather than duplicating its transition logic.

## 4. Data Flow

1. The simulation initializes a manifold.
2. The initial live-cell configuration is created.
3. The cellular automaton calculates the next generation.
4. The simulation records generation, population, center, and live cells.
5. The API exposes the current state.
6. The frontend renders the state and trajectory.

## 5. API

- `GET /api/state` returns the current state.
- `POST /api/step` advances the simulation by one generation.
- `POST /api/reset` restores the initial state.

The server uses a lock to protect simulation state during concurrent HTTP requests.

## 6. Current MVP Boundaries

The current interactive implementation uses:

- A 20 x 20 grid.
- Toroidal topology.
- A five-cell glider.
- Conway's Game of Life B3/S23.
- Three-dimensional torus rendering.

Other topologies and graph constructions exist in the research code but are not yet selectable in the current frontend.

## 7. Research Integrity

The following distinctions must remain explicit:

- Topology is not geometry.
- Cell adjacency is not visual proximity.
- Simulation rules are independent of rendering.
- Experimental observations are not automatically general mathematical results.

Future extensions should preserve these distinctions.
