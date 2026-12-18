/**
 * SUBIT-GLOMA — Cellular Automaton Core
 * Conway's Game of Life: B3/S23.
 *
 * Neighbourhood construction belongs to the topology layer.
 * Every entry in a neighbour list counts independently.
 * Duplicate neighbours therefore preserve multiplicity.
 */

/**
 * Calculate one generation.
 *
 * @param {Set<number>} cells - Live cell indices.
 * @param {Array<Array<number>>} neighbours - Neighbour list for each cell.
 * @returns {Set<number>} Live cells in the next generation.
 */
export function nextGeneration(cells, neighbours) {
    const counts = new Map();

    for (const cell of cells) {
        for (const neighbour of neighbours[cell]) {
            counts.set(
                neighbour,
                (counts.get(neighbour) ?? 0) + 1
            );
        }
    }

    const next = new Set();

    for (const [cell, count] of counts) {
        if (count === 3 || (count === 2 && cells.has(cell))) {
            next.add(cell);
        }
    }

    return next;
}

/**
 * Run multiple generations.
 *
 * @param {Set<number>} cells
 * @param {Array<Array<number>>} neighbours
 * @param {number} generations
 * @returns {Set<number>}
 */
export function evolve(cells, neighbours, generations = 1) {
    let state = new Set(cells);

    for (let i = 0; i < generations; i++) {
        state = nextGeneration(state, neighbours);
    }

    return state;
}
