import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Manifold, TOPOLOGIES } from "../../src/topology/flat.js";

const fixturePath = fileURLToPath(
    new URL("../fixtures/python-reference.json", import.meta.url)
);

const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));

test("Python reference parity: topology definitions", () => {
    assert.deepEqual(TOPOLOGIES, fixture.topologies);
});

test("Python reference parity: neighbour arrays", () => {
    for (const reference of fixture.manifolds) {
        const manifold = new Manifold(
            reference.width,
            reference.height,
            reference.topology,
            reference.distinct
        );

        assert.deepEqual(
            manifold.neighbours,
            reference.neighbours,
            `${reference.topology} ${reference.width}x${reference.height} distinct=${reference.distinct}`
        );
    }
});

test("Python reference parity: all glider generations", () => {
    for (const reference of fixture.runs) {
        const manifold = new Manifold(
            reference.width,
            reference.height,
            reference.topology,
            reference.distinct
        );

        let cells = manifold.glider(...reference.offset);

        for (let generation = 0; generation < reference.generations.length; generation++) {
            assert.deepEqual(
                [...cells].sort((a, b) => a - b),
                reference.generations[generation],
                `${reference.topology} ${reference.width}x${reference.height} distinct=${reference.distinct} offset=${reference.offset} generation=${generation}`
            );

            cells = manifold.step(cells);
        }
    }
});