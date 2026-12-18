import {
    mkdir,
    readFile,
    rename,
    writeFile,
    rm
} from "node:fs/promises";

import { resolve, dirname } from "node:path";
import {
    Simulation,
    validateSimulationDimensions
} from "../core/simulation.js";

import { TOPOLOGIES } from "../topology/flat.js";

const SCHEMA_VERSION = 1;

export function createSnapshot(simulation) {
    return {
        schema_version: SCHEMA_VERSION,
        saved_at: new Date().toISOString(),

        simulation: {
            width: simulation.width,
            height: simulation.height,
            topology: simulation.topology,
            generation: simulation.generation,

            live: [...simulation.cells].sort((a, b) => a - b),

            history: simulation.history.map(item => ({
                generation: item.generation,
                population: item.population,

                center: item.center === null
                    ? null
                    : {
                        x: item.center.x,
                        y: item.center.y
                    },

                live: [...item.live]
            }))
        }
    };
}

export function validateSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== "object") {
        throw new Error("Invalid persistence document");
    }

    if (snapshot.schema_version !== SCHEMA_VERSION) {
        throw new Error("Unsupported persistence schema version");
    }

    const data = snapshot.simulation;

    if (!data || typeof data !== "object") {
        throw new Error("Missing simulation data");
    }

    try {
        validateSimulationDimensions(data.width, data.height);
    } catch {
        throw new Error("Invalid simulation dimensions");
    }

    if (
        !TOPOLOGIES.includes(data.topology) ||
        !Number.isInteger(data.generation) ||
        data.generation < 0
    ) {
        throw new Error("Invalid simulation configuration");
    }

    const capacity = data.width * data.height;

    function validateCells(cells, label) {
        if (!Array.isArray(cells)) {
            throw new Error(`Invalid ${label} cell list`);
        }

        const unique = new Set(cells);

        if (
            unique.size !== cells.length ||
            cells.some(index =>
                !Number.isInteger(index) ||
                index < 0 ||
                index >= capacity
            )
        ) {
            throw new Error(`Invalid ${label} cell indices`);
        }
    }

    validateCells(data.live, "current");

    if (!Array.isArray(data.history) || data.history.length === 0) {
        throw new Error("Simulation history is missing");
    }

    for (const item of data.history) {
        if (
            !Number.isInteger(item.generation) ||
            item.generation < 0 ||
            !Number.isInteger(item.population) ||
            item.population < 0
        ) {
            throw new Error("Invalid history entry");
        }

        validateCells(item.live, "history");

        if (item.population !== item.live.length) {
            throw new Error("History population mismatch");
        }

        if (
            item.center !== null &&
            (!item.center ||
                !Number.isFinite(item.center.x) ||
                !Number.isFinite(item.center.y))
        ) {
            throw new Error("Invalid history center");
        }
    }

    const last = data.history[data.history.length - 1];

    if (
        last.generation !== data.generation ||
        last.population !== data.live.length ||
        JSON.stringify(last.live) !== JSON.stringify(data.live)
    ) {
        throw new Error("Current state does not match final history entry");
    }

    return snapshot;
}

export async function saveSession(simulation, filePath) {
    const snapshot = validateSnapshot(createSnapshot(simulation));
    const target = resolve(filePath);
    const temporary = `${target}.tmp`;

    await mkdir(dirname(target), { recursive: true });

    try {
        await writeFile(
            temporary,
            JSON.stringify(snapshot, null, 2),
            "utf8"
        );

        await rename(temporary, target);
    } catch (error) {
        await rm(temporary, { force: true });
        throw error;
    }

    return snapshot;
}

export async function loadSession(filePath) {
    const target = resolve(filePath);
    const content = await readFile(target, "utf8");

    let snapshot;

    try {
        snapshot = JSON.parse(content);
    } catch {
        throw new Error("Persistence file contains invalid JSON");
    }

    return validateSnapshot(snapshot);
}


export function restoreSimulation(snapshot) {
    validateSnapshot(snapshot);

    const data = snapshot.simulation;

    const simulation = new Simulation(
        data.width,
        data.height,
        data.topology
    );

    simulation.generation = data.generation;
    simulation.cells = new Set(data.live);

    simulation.history = data.history.map(item => ({
        generation: item.generation,
        population: item.population,

        center: item.center === null
            ? null
            : {
                x: item.center.x,
                y: item.center.y
            },

        live: [...item.live]
    }));

    return simulation;
}

export async function restoreSession(filePath) {
    const snapshot = await loadSession(filePath);
    return restoreSimulation(snapshot);
}
