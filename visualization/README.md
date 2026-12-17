# SUBIT-GLOMA Visual Lab

## Overview

Visual Lab is an interactive three-dimensional demonstration of glider dynamics on a toroidal cellular grid.

## Requirements

- Python 3
- Modern web browser
- Internet connection for loading Three.js from jsDelivr

The backend currently uses only the Python standard library.

## Start

Run the following command from the repository root:

    python visualization/backend/server.py

Open:

    http://127.0.0.1:8765

On Windows, use the full path to your Python executable if the `python` command is unavailable.

## Controls

- Play: run the simulation continuously.
- Step: advance one generation.
- Reset: restore the initial glider configuration.
- Mouse drag: rotate the 3D view.
- Mouse wheel: zoom.

## Simulation

Current configuration:

- Grid: 20 x 20
- Topology: torus
- Initial pattern: five-cell glider
- Rule: Conway's Game of Life B3/S23

## API

### GET /api/state

Returns the current simulation state, including dimensions, topology, generation, population, live cells, center, and trajectory.

### POST /api/step

Advances the simulation by one generation and returns the updated state.

### POST /api/reset

Restores the initial configuration and clears the recorded history.

## Server Configuration

The server listens on `0.0.0.0` and uses the `PORT` environment variable when defined.

The default port is 8765.

## Current Limitations

- Only the torus is available in the interactive frontend.
- Other research topologies are not yet connected to the visual interface.
- Three.js is loaded from a public CDN.
- Simulation history is held in memory and is not persistent.
- The current interface is an experimental MVP, not a production research platform.
