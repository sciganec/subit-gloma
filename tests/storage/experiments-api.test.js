import test from "node:test";
import assert from "node:assert/strict";

import { createServer } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Simulation } from "../../src/core/simulation.js";
import { createApiHandler } from "../../src/server/api.js";
import { restoreSession } from "../../src/storage/persistence.js";

test("experiment API supports complete lifecycle", async (t) => {
    const directory = await mkdtemp(
        join(tmpdir(), "subit-gloma-api-")
    );

    const experimentsDirectory = join(directory, "experiments");
    const sessionPath = join(directory, "session.json");

    const simulation = new Simulation(20, 20, "torus");

    simulation.step();
    simulation.step();

    const server = createServer(
        createApiHandler(simulation, {
            sessionPath,
            experimentsDirectory
        })
    );

    await new Promise(resolve => {
        server.listen(0, "127.0.0.1", resolve);
    });

    const address = server.address();
    const base = `http://127.0.0.1:${address.port}`;

    t.after(async () => {
        await new Promise(resolve => server.close(resolve));
        await rm(directory, { recursive: true, force: true });
    });

    const createResponse = await fetch(`${base}/api/experiments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: "API lifecycle test",
            description: "Integration test"
        })
    });

    assert.equal(createResponse.status, 201);

    const created = await createResponse.json();
    const id = created.experiment.id;

    assert.ok(id);

    const listResponse = await fetch(`${base}/api/experiments`);
    assert.equal(listResponse.status, 200);

    const list = await listResponse.json();
    assert.equal(list.experiments.length, 1);
    assert.equal(list.experiments[0].id, id);

    await fetch(`${base}/api/step`, { method: "POST" });
    await fetch(`${base}/api/step`, { method: "POST" });

    assert.equal(simulation.generation, 4);

    const loadResponse = await fetch(
        `${base}/api/experiments/${id}/load`,
        { method: "POST" }
    );

    assert.equal(loadResponse.status, 200);

    const loaded = await loadResponse.json();

    assert.equal(loaded.experiment.id, id);
    assert.equal(loaded.state.generation, 2);
    assert.equal(loaded.state.population, 5);
    assert.equal(loaded.state.history_length, 3);

    const restored = await restoreSession(sessionPath);

    assert.equal(restored.generation, 2);
    assert.equal(restored.cells.size, 5);
    assert.equal(restored.history.length, 3);

    const deleteResponse = await fetch(
        `${base}/api/experiments/${id}`,
        { method: "DELETE" }
    );

    assert.equal(deleteResponse.status, 200);

    const finalListResponse = await fetch(`${base}/api/experiments`);
    const finalList = await finalListResponse.json();

    assert.equal(finalList.experiments.length, 0);
});

test("experiment API rejects malformed JSON", async (t) => {
    const directory = await mkdtemp(
        join(tmpdir(), "subit-gloma-api-invalid-")
    );

    const server = createServer(
        createApiHandler(new Simulation(), {
            experimentsDirectory: directory
        })
    );

    await new Promise(resolve => {
        server.listen(0, "127.0.0.1", resolve);
    });

    t.after(async () => {
        await new Promise(resolve => server.close(resolve));
        await rm(directory, { recursive: true, force: true });
    });

    const address = server.address();

    const response = await fetch(
        `http://127.0.0.1:${address.port}/api/experiments`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{invalid"
        }
    );

    assert.equal(response.status, 400);
});
