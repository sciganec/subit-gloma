import test from "node:test";
import assert from "node:assert/strict";

import { nextGeneration, evolve } from "../../src/core/life.js";

function gridNeighbours(width, height) {
    const result = [];

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const list = [];

            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    if (dx === 0 && dy === 0) continue;

                    const nx = x + dx;
                    const ny = y + dy;

                    if (
                        nx >= 0 && nx < width &&
                        ny >= 0 && ny < height
                    ) {
                        list.push(ny * width + nx);
                    }
                }
            }

            result.push(list);
        }
    }

    return result;
}

test("B3/S23: blinker changes orientation", () => {
    const neighbours = gridNeighbours(5, 5);

    const horizontal = new Set([
        11, 12, 13
    ]);

    const verticalExpected = new Set([
        7, 12, 17
    ]);

    assert.deepEqual(
        nextGeneration(horizontal, neighbours),
        verticalExpected
    );
});

test("B3/S23: blinker returns after two generations", () => {
    const neighbours = gridNeighbours(5, 5);

    const initial = new Set([11, 12, 13]);

    assert.deepEqual(
        evolve(initial, neighbours, 2),
        initial
    );
});

test("B3/S23: stable 2x2 block remains unchanged", () => {
    const neighbours = gridNeighbours(5, 5);

    const block = new Set([
        6, 7, 11, 12
    ]);

    assert.deepEqual(
        nextGeneration(block, neighbours),
        block
    );
});

test("Neighbour multiplicity is preserved", () => {
    const neighbours = [
        [1, 1, 1],
        [],
        [],
        []
    ];

    const initial = new Set([0]);

    assert.deepEqual(
        nextGeneration(initial, neighbours),
        new Set([1])
    );
});
