import test from "node:test";
import assert from "node:assert/strict";

import {
    mkdtemp,
    rm
} from "node:fs/promises";

import { tmpdir } from "node:os";
import { join } from "node:path";

import { Simulation } from "../../src/core/simulation.js";

import {
    createExperiment,
    listExperiments,
    loadExperiment,
    deleteExperiment
} from "../../src/storage/experiments.js";

async function createTestDirectory() {
    return mkdtemp(join(tmpdir(), "subit-gloma-experiments-"));
}

async function cleanup(directory) {
    await rm(directory, { recursive: true, force: true });
}

test("creates an experiment with metadata and simulation snapshot", async () => {
    const directory = await createTestDirectory();

    try {
        const simulation = new Simulation(20, 20, "torus");
        simulation.step();
        simulation.step();

        const experiment = await createExperiment(
            simulation,
            {
                name: "Torus experiment",
                description: "Persistence integration test"
            },
            directory
        );

        assert.ok(experiment.id);
        assert.equal(experiment.name, "Torus experiment");
        assert.equal(experiment.generation, 2);
        assert.equal(experiment.population, simulation.cells.size);
        assert.equal(experiment.topology, "torus");

    } finally {
        await cleanup(directory);
    }
});

test("lists experiments in reverse chronological order", async () => {
    const directory = await createTestDirectory();

    try {
        const simulation = new Simulation();

        await createExperiment(
            simulation,
            { name: "Experiment A" },
            directory
        );

        await new Promise(resolve => setTimeout(resolve, 5));

        await createExperiment(
            simulation,
            { name: "Experiment B" },
            directory
        );

        const experiments = await listExperiments(directory);

        assert.equal(experiments.length, 2);
        assert.equal(experiments[0].name, "Experiment B");
        assert.equal(experiments[1].name, "Experiment A");

    } finally {
        await cleanup(directory);
    }
});

test("loads an experiment and restores its complete state", async () => {
    const directory = await createTestDirectory();

    try {
        const original = new Simulation(20, 20, "torus");

        for (let i = 0; i < 12; i++) {
            original.step();
        }

        const experiment = await createExperiment(
            original,
            { name: "Restoration test" },
            directory
        );

        const loaded = await loadExperiment(
            experiment.id,
            directory
        );

        assert.equal(loaded.metadata.name, "Restoration test");

        assert.deepEqual(
            loaded.simulation.state(),
            original.state()
        );

    } finally {
        await cleanup(directory);
    }
});

test("loaded experiment evolves identically to original simulation", async () => {
    const directory = await createTestDirectory();

    try {
        const original = new Simulation(20, 20, "torus");

        for (let i = 0; i < 15; i++) {
            original.step();
        }

        const experiment = await createExperiment(
            original,
            { name: "Evolution parity" },
            directory
        );

        const loaded = await loadExperiment(
            experiment.id,
            directory
        );

        for (let i = 0; i < 20; i++) {
            original.step();
            loaded.simulation.step();

            assert.deepEqual(
                loaded.simulation.state(),
                original.state()
            );
        }

    } finally {
        await cleanup(directory);
    }
});

test("creating an experiment does not mutate the original simulation", async () => {
    const directory = await createTestDirectory();

    try {
        const simulation = new Simulation(20, 20, "torus");

        for (let i = 0; i < 7; i++) {
            simulation.step();
        }

        const before = structuredClone(simulation.state());

        await createExperiment(
            simulation,
            { name: "Independent snapshot" },
            directory
        );

        assert.deepEqual(simulation.state(), before);

    } finally {
        await cleanup(directory);
    }
});

test("deletes an experiment without affecting other experiments", async () => {
    const directory = await createTestDirectory();

    try {
        const simulation = new Simulation();

        const first = await createExperiment(
            simulation,
            { name: "Delete me" },
            directory
        );

        const second = await createExperiment(
            simulation,
            { name: "Keep me" },
            directory
        );

        const result = await deleteExperiment(
            first.id,
            directory
        );

        assert.equal(result.deleted, true);

        const remaining = await listExperiments(directory);

        assert.equal(remaining.length, 1);
        assert.equal(remaining[0].id, second.id);

        await assert.rejects(
            loadExperiment(first.id, directory)
        );

    } finally {
        await cleanup(directory);
    }
});

test("rejects empty experiment names", async () => {
    const directory = await createTestDirectory();

    try {
        const simulation = new Simulation();

        await assert.rejects(
            createExperiment(
                simulation,
                { name: "   " },
                directory
            ),
            /name/i
        );

    } finally {
        await cleanup(directory);
    }
});

test("rejects invalid experiment identifiers", async () => {
    const directory = await createTestDirectory();

    try {
        await assert.rejects(
            loadExperiment("../session", directory),
            /Invalid experiment ID/
        );

        await assert.rejects(
            deleteExperiment("../session", directory),
            /Invalid experiment ID/
        );

    } finally {
        await cleanup(directory);
    }
});
