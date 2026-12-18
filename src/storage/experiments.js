import {
    mkdir,
    readFile,
    readdir,
    rename,
    writeFile,
    rm
} from "node:fs/promises";

import { resolve, join, dirname } from "node:path";
import { randomUUID } from "node:crypto";

import {
    createSnapshot,
    restoreSimulation
} from "./persistence.js";

const EXPERIMENT_SCHEMA_VERSION = 1;

function validateId(id) {
    if (
        typeof id !== "string" ||
        !/^[a-z0-9-]+$/i.test(id)
    ) {
        throw new Error("Invalid experiment ID");
    }

    return id;
}

function validateExperiment(document) {
    if (
        !document ||
        typeof document !== "object" ||
        document.schema_version !== EXPERIMENT_SCHEMA_VERSION
    ) {
        throw new Error("Invalid experiment document");
    }

    if (
        typeof document.id !== "string" ||
        typeof document.name !== "string" ||
        !document.name.trim() ||
        typeof document.description !== "string" ||
        typeof document.created_at !== "string"
    ) {
        throw new Error("Invalid experiment metadata");
    }

    validateId(document.id);

    if (!document.snapshot) {
        throw new Error("Experiment snapshot is missing");
    }

    restoreSimulation(document.snapshot);

    return document;
}

async function atomicWrite(filePath, content) {
    const target = resolve(filePath);
    const temporary = `${target}.tmp`;

    await mkdir(dirname(target), { recursive: true });

    try {
        await writeFile(temporary, content, "utf8");
        await rename(temporary, target);
    } catch (error) {
        await rm(temporary, { force: true });
        throw error;
    }
}

export async function createExperiment(
    simulation,
    options,
    directory
) {
    if (!options || typeof options.name !== "string") {
        throw new Error("Experiment name is required");
    }

    const name = options.name.trim();

    if (!name) {
        throw new Error("Experiment name cannot be empty");
    }

    const description = options.description || "";

    if (typeof description !== "string") {
        throw new Error("Experiment description must be a string");
    }

    const id = `${Date.now()}-${randomUUID()}`;

    const document = {
        schema_version: EXPERIMENT_SCHEMA_VERSION,
        id,
        name,
        description,
        created_at: new Date().toISOString(),
        snapshot: createSnapshot(simulation)
    };

    validateExperiment(document);

    const filePath = join(
        resolve(directory),
        `${id}.json`
    );

    await atomicWrite(
        filePath,
        JSON.stringify(document, null, 2)
    );

    return {
        id,
        name,
        description,
        created_at: document.created_at,
        generation: simulation.generation,
        population: simulation.cells.size,
        topology: simulation.topology
    };
}

export async function listExperiments(directory) {
    const root = resolve(directory);

    await mkdir(root, { recursive: true });

    const files = await readdir(root);
    const experiments = [];

    for (const file of files) {
        if (!file.endsWith(".json")) continue;

        const filePath = join(root, file);
        const content = await readFile(filePath, "utf8");

        let document;

        try {
            document = JSON.parse(content);
        } catch {
            throw new Error(`Invalid JSON in experiment file: ${file}`);
        }

        validateExperiment(document);

        experiments.push({
            id: document.id,
            name: document.name,
            description: document.description,
            created_at: document.created_at,
            generation: document.snapshot.simulation.generation,
            population: document.snapshot.simulation.live.length,
            topology: document.snapshot.simulation.topology
        });
    }

    return experiments.sort((a, b) =>
        b.created_at.localeCompare(a.created_at)
    );
}

export async function loadExperiment(id, directory) {
    validateId(id);

    const filePath = join(
        resolve(directory),
        `${id}.json`
    );

    const content = await readFile(filePath, "utf8");

    let document;

    try {
        document = JSON.parse(content);
    } catch {
        throw new Error("Experiment file contains invalid JSON");
    }

    validateExperiment(document);

    if (document.id !== id) {
        throw new Error("Experiment ID does not match filename");
    }

    return {
        metadata: {
            id: document.id,
            name: document.name,
            description: document.description,
            created_at: document.created_at
        },
        simulation: restoreSimulation(document.snapshot)
    };
}

export async function deleteExperiment(id, directory) {
    validateId(id);

    const filePath = join(
        resolve(directory),
        `${id}.json`
    );

    await rm(filePath);

    return { id, deleted: true };
}
