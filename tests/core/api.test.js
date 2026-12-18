import test from "node:test";
import assert from "node:assert/strict";
import { createApiServer } from "../../src/server/api.js";
import { Simulation } from "../../src/core/simulation.js";

test("HTTP API exposes state, step and reset", async (t) => {
    const simulation = new Simulation();
    const server = createApiServer(simulation);

    await new Promise(resolve => {
        server.listen(0, "127.0.0.1", resolve);
    });

    t.after(() => new Promise(resolve => server.close(resolve)));

    const address = server.address();
    const base = `http://127.0.0.1:${address.port}`;

    const initialResponse = await fetch(`${base}/api/state`);
    assert.equal(initialResponse.status, 200);

    const initial = await initialResponse.json();
    assert.equal(initial.generation, 0);
    assert.equal(initial.population, 5);

    const stepResponse = await fetch(`${base}/api/step`, {
        method: "POST"
    });

    assert.equal(stepResponse.status, 200);

    const stepped = await stepResponse.json();
    assert.equal(stepped.generation, 1);
    assert.equal(stepped.history_length, 2);

    const resetResponse = await fetch(`${base}/api/reset`, {
        method: "POST"
    });

    assert.equal(resetResponse.status, 200);

    const reset = await resetResponse.json();
    assert.equal(reset.generation, 0);
    assert.equal(reset.population, 5);
    assert.equal(reset.history_length, 1);

    const missingResponse = await fetch(`${base}/api/unknown`);
    assert.equal(missingResponse.status, 404);
});
