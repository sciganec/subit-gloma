import test from "node:test";
import assert from "node:assert/strict";

import {
    normalize,
    Manifold,
    TOPOLOGIES
} from "../../src/topology/flat.js";

test("all six reference topologies are available", () => {
    assert.deepEqual(TOPOLOGIES, [
        "plane",
        "cylinder",
        "mobius",
        "torus",
        "klein",
        "projective"
    ]);
});

test("plane rejects coordinates outside its boundary", () => {
    assert.equal(normalize(-1, 0, 4, 4, "plane"), null);
});

test("cylinder wraps x and preserves y", () => {
    assert.deepEqual(
        normalize(-1, 1, 4, 4, "cylinder"),
        [3, 1]
    );

    assert.equal(
        normalize(1, -1, 4, 4, "cylinder"),
        null
    );
});

test("torus wraps both axes without flipping", () => {
    assert.deepEqual(
        normalize(-1, 0, 4, 4, "torus"),
        [3, 0]
    );

    assert.deepEqual(
        normalize(0, -1, 4, 4, "torus"),
        [0, 3]
    );
});

test("Mobius and Klein flip y across the x boundary", () => {
    assert.deepEqual(
        normalize(-1, 0, 4, 4, "mobius"),
        [3, 3]
    );

    assert.deepEqual(
        normalize(-1, 0, 4, 4, "klein"),
        [3, 3]
    );
});

test("projective topology applies both identifications", () => {
    assert.deepEqual(
        normalize(-1, 0, 4, 4, "projective"),
        [3, 3]
    );

    assert.deepEqual(
        normalize(0, -1, 4, 4, "projective"),
        [3, 3]
    );
});

test("torus glider has five cells and returns after 80 generations", () => {
    const manifold = new Manifold(20, 20, "torus");
    const initial = manifold.glider(5, 5);

    assert.deepEqual(
        [...initial].sort((a, b) => a - b),
        [106, 127, 145, 146, 147]
    );

    let state = initial;

    for (let i = 0; i < 80; i++) {
        state = manifold.step(state);
    }

    assert.deepEqual(
        [...state].sort((a, b) => a - b),
        [...initial].sort((a, b) => a - b)
    );
});

test("tiny torus preserves duplicate neighbour entries", () => {
    const manifold = new Manifold(2, 2, "torus");
    const neighbours = manifold.neighbours[0];

    assert.equal(neighbours.length, 8);
    assert.ok(new Set(neighbours).size < neighbours.length);
});
