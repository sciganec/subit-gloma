import test from "node:test";
import assert from "node:assert/strict";

import {
    mkdtemp,
    readFile,
    rm,
    writeFile
} from "node:fs/promises";

import { tmpdir } from "node:os";
import { join } from "node:path";

import { Simulation } from "../../src/core/simulation.js";

import {
    saveSession,
    loadSession,
    restoreSimulation,
    restoreSession
} from "../../src/storage/persistence.js";

async function createTempDirectory() {
    return mkdtemp(join(tmpdir(), "subit-gloma-"));
}

test("Persistence saves and loads the initial simulation", async () => {
    const directory = await createTempDirectory();

    try {
        const simulation = new Simulation(20, 20, "torus");
        const file = join(directory, "session.json");

        await saveSession(simulation, file);

        const snapshot = await loadSession(file);

        assert.equal(snapshot.schema_version, 1);
        assert.equal(snapshot.simulation.generation, 0);
        assert.equal(snapshot.simulation.width, 20);
        assert.equal(snapshot.simulation.height, 20);
        assert.equal(snapshot.simulation.topology, "torus");

        assert.deepEqual(
            snapshot.simulation.live,
            [106, 127, 145, 146, 147]
        );
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("Persistence preserves complete simulation history", async () => {
    const directory = await createTempDirectory();

    try {
        const simulation = new Simulation(20, 20, "torus");

        for (let i = 0; i < 12; i++) {
            simulation.step();
        }

        const file = join(directory, "session.json");

        await saveSession(simulation, file);

        const snapshot = await loadSession(file);

        assert.equal(snapshot.simulation.generation, 12);
        assert.equal(snapshot.simulation.history.length, 13);

        assert.deepEqual(
            snapshot.simulation.history.at(-1).live,
            [...simulation.cells].sort((a, b) => a - b)
        );
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("Persistence rejects invalid JSON", async () => {
    const directory = await createTempDirectory();

    try {
        const file = join(directory, "invalid.json");

        await writeFile(file, "{ invalid json", "utf8");

        await assert.rejects(
            loadSession(file),
            /invalid JSON/
        );
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("Persistence rejects unsupported schema versions", async () => {
    const directory = await createTempDirectory();

    try {
        const file = join(directory, "unsupported.json");

        await writeFile(
            file,
            JSON.stringify({ schema_version: 999 }),
            "utf8"
        );

        await assert.rejects(
            loadSession(file),
            /Unsupported persistence schema version/
        );
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("Persistence rejects inconsistent history", async () => {
    const directory = await createTempDirectory();

    try {
        const simulation = new Simulation(20, 20, "torus");
        const file = join(directory, "inconsistent.json");

        await saveSession(simulation, file);

        const snapshot = JSON.parse(
            await readFile(file, "utf8")
        );

        snapshot.simulation.history[0].population = 999;

        await writeFile(
            file,
            JSON.stringify(snapshot),
            "utf8"
        );

        await assert.rejects(
            loadSession(file),
            /History population mismatch/
        );
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});


test("Restoration preserves the complete simulation state", async () => {
    const directory = await createTempDirectory();

    try {
        const original = new Simulation(20, 20, "torus");

        for (let i = 0; i < 17; i++) {
            original.step();
        }

        const file = join(directory, "session.json");

        await saveSession(original, file);

        const snapshot = await loadSession(file);
        const restored = restoreSimulation(snapshot);

        assert.deepEqual(restored.state(), original.state());
        assert.deepEqual(
            [...restored.cells].sort((a, b) => a - b),
            [...original.cells].sort((a, b) => a - b)
        );

        assert.equal(restored.history.length, original.history.length);
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("Restored simulation evolves identically to the original", async () => {
    const directory = await createTempDirectory();

    try {
        const original = new Simulation(20, 20, "torus");

        for (let i = 0; i < 23; i++) {
            original.step();
        }

        const file = join(directory, "session.json");

        await saveSession(original, file);

        const restored = await restoreSession(file);

        for (let i = 0; i < 20; i++) {
            const originalState = original.step();
            const restoredState = restored.step();

            assert.deepEqual(restoredState, originalState);
        }
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("Restoration rebuilds the topology engine", async () => {
    const directory = await createTempDirectory();

    try {
        const original = new Simulation(20, 20, "torus");
        original.step();

        const file = join(directory, "session.json");

        await saveSession(original, file);

        const restored = await restoreSession(file);

        assert.notEqual(restored.manifold, original.manifold);
        assert.equal(restored.topology, original.topology);
        assert.equal(restored.width, original.width);
        assert.equal(restored.height, original.height);

        assert.deepEqual(
            restored.step(),
            original.step()
        );
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("Persistence rejects dimensions exceeding the 256 limit", async () => {
    const directory = await createTempDirectory();

    try {
        const simulation = new Simulation(20, 20, "torus");
        const file = join(directory, "oversized.json");

        await saveSession(simulation, file);

        const snapshot = JSON.parse(
            await readFile(file, "utf8")
        );

        snapshot.simulation.width = 257;

        await writeFile(file, JSON.stringify(snapshot), "utf8");

        await assert.rejects(
            restoreSession(file),
            /Invalid simulation dimensions/
        );
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("Persistence rejects unknown topology", async () => {
    const directory = await createTempDirectory();

    try {
        const simulation = new Simulation(20, 20, "torus");
        const file = join(directory, "unknown-topology.json");

        await saveSession(simulation, file);

        const snapshot = JSON.parse(
            await readFile(file, "utf8")
        );

        snapshot.simulation.topology = "unknown";

        await writeFile(file, JSON.stringify(snapshot), "utf8");

        await assert.rejects(
            restoreSession(file),
            /Invalid simulation configuration/
        );
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});