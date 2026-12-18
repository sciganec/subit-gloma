import test from "node:test";
import assert from "node:assert/strict";
import { Simulation } from "../../src/core/simulation.js";

test("default simulation initializes on 20x20 torus", () => {
    const sim = new Simulation();
    const state = sim.state();

    assert.equal(state.width, 20);
    assert.equal(state.height, 20);
    assert.equal(state.topology, "torus");
    assert.equal(state.generation, 0);
    assert.equal(state.population, 5);
    assert.equal(state.history_length, 1);

    assert.deepEqual(state.live, [106, 127, 145, 146, 147]);
});

test("each step records a new history entry", () => {
    const sim = new Simulation();

    for (let i = 0; i < 4; i++) {
        sim.step();
    }

    const state = sim.state();

    assert.equal(state.generation, 4);
    assert.equal(state.population, 5);
    assert.equal(state.history_length, 5);
    assert.equal(state.trajectory.length, 5);
});

test("torus glider center moves approximately one cell per period", () => {
    const sim = new Simulation();

    const initial = sim.state().center;

    for (let i = 0; i < 4; i++) {
        sim.step();
    }

    const final = sim.state().center;

    assert.ok(Math.abs(final.x - initial.x - 1) < 1e-9);
    assert.ok(Math.abs(final.y - initial.y - 1) < 1e-9);
});

test("reset restores the initial state and clears history", () => {
    const sim = new Simulation();

    for (let i = 0; i < 8; i++) {
        sim.step();
    }

    const state = sim.reset();

    assert.equal(state.generation, 0);
    assert.equal(state.population, 5);
    assert.equal(state.history_length, 1);
    assert.deepEqual(state.live, [106, 127, 145, 146, 147]);
});

test("empty population has no center", () => {
    const sim = new Simulation();
    sim.cells = new Set();
    sim.generation = 1;
    sim.record();

    assert.equal(sim.state().center, null);
    assert.equal(sim.state().trajectory.length, 1);
});
