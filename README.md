# SUBIT-GLOMA

## Glider Dynamics on Topological Manifolds

SUBIT-GLOMA is an experimental research project exploring cellular automata, Conway's Game of Life, glider dynamics, and the influence of topology and geometry on discrete dynamical systems.

The project combines computational experiments, reproducible research, and interactive 3D visualization.

## Research Scope

The research investigates cellular automata on different topological surfaces and graph structures, including:

- Plane
- Cylinder
- Mobius strip
- Torus
- Klein bottle
- Projective plane
- Subdivided polyhedral surfaces
- Hyperbolic {4,q} structures

The central research question is how changes in topology, neighborhood structure, and geometric embedding affect the behavior of gliders and other cellular configurations.

## Architecture

The project distinguishes between:

1. Topology — defines the global structure and boundary identification.
2. Neighborhood graph — defines cell adjacency.
3. Cellular automaton — determines state transitions.
4. Geometric embedding — assigns spatial coordinates.
5. Visualization — renders the resulting structure.

Geometric proximity must not be used as a substitute for topological adjacency.

## Current Visualization

The initial Visual Lab MVP provides:

- A 20 x 20 toroidal cellular grid.
- Conway's Game of Life (B3/S23).
- A five-cell glider configuration.
- Interactive 3D torus rendering.
- Play, Step, and Reset controls.
- Generation and population counters.
- Glider center and trajectory visualization.
- HTTP API for simulation control.

The current interactive frontend demonstrates the torus topology. Other research structures are not yet integrated into the visual interface.

## Run Locally

Python 3 is required. The backend currently uses only the Python standard library.

From the repository root:

    python visualization/backend/server.py

Open the following address in a browser:

    http://127.0.0.1:8765

The frontend loads Three.js from jsDelivr, so an internet connection is required.

## API

- GET /api/state — retrieve the current simulation state.
- POST /api/step — advance the simulation by one generation.
- POST /api/reset — restore the initial configuration.

The server uses the PORT environment variable when available and defaults to port 8765.

## Repository Structure

    SUBIT-GLOMA/
    |-- doc/
    |   |-- GLoMa_report_01_pr/
    |   |-- GLoMa_report_02_ms/
    |   |-- GLoMa_report_03_cl/
    |
    |-- visualization/
    |   |-- backend/
    |   |   |-- server.py
    |   |   |-- simulation.py
    |   |
    |   |-- frontend/
    |       |-- index.html
    |
    |-- .gitignore
    |-- README.md

## Research Documentation

The doc directory contains research reports, experimental notes, reproducibility instructions, and Python implementations.

## Development Status

Current milestone: Visual Lab MVP.

The toroidal simulation backend and interactive frontend have passed initial local functional tests.

Further work includes additional topology visualizations, hyperbolic structures, comparative experiments, and expanded trajectory analysis.

## Research Principles

- Preserve the distinction between topology and geometry.
- Keep simulation rules independent of rendering.
- Make computational experiments reproducible.
- Distinguish demonstrated results from hypotheses.
- Preserve research provenance and implementation context.
