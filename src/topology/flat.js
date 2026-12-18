import { nextGeneration } from "../core/life.js";

export const TOPOLOGIES = Object.freeze([
    "plane",
    "cylinder",
    "mobius",
    "torus",
    "klein",
    "projective"
]);

export const GLIDER = Object.freeze([
    [1, 0],
    [2, 1],
    [0, 2],
    [1, 2],
    [2, 2]
]);

/**
 * Normalize coordinates using the reference Python algorithm.
 * Returns [x, y] or null.
 */
export function normalize(x, y, W, H, topo) {
    for (let i = 0; i < 8; i++) {
        let changed = false;

        if (x < 0 || x >= W) {
            if (topo === "plane") {
                return null;
            }

            if (
                topo === "mobius" ||
                topo === "klein" ||
                topo === "projective"
            ) {
                y = H - 1 - y;
            }

            x = ((x % W) + W) % W;
            changed = true;
        }

        if (
            topo === "torus" ||
            topo === "klein" ||
            topo === "projective"
        ) {
            if (y < 0 || y >= H) {
                if (topo === "projective") {
                    x = W - 1 - x;
                }

                y = ((y % H) + H) % H;
                changed = true;
            }
        } else if (!(y >= 0 && y < H)) {
            return null;
        }

        if (!changed) {
            break;
        }
    }

    return (
        x >= 0 && x < W &&
        y >= 0 && y < H
    ) ? [x, y] : null;
}

export class Manifold {
    constructor(W, H, topo, distinct = false) {
        if (!Number.isInteger(W) || W <= 0) {
            throw new RangeError("W must be a positive integer");
        }

        if (!Number.isInteger(H) || H <= 0) {
            throw new RangeError("H must be a positive integer");
        }

        if (!TOPOLOGIES.includes(topo)) {
            throw new RangeError(`Unknown topology: ${topo}`);
        }

        this.W = W;
        this.H = H;
        this.topo = topo;
        this.distinct = distinct;
        this.neighbours = [];

        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                const ns = [];

                for (const dx of [-1, 0, 1]) {
                    for (const dy of [-1, 0, 1]) {
                        if (dx === 0 && dy === 0) {
                            continue;
                        }

                        const p = normalize(
                            x + dx,
                            y + dy,
                            W,
                            H,
                            topo
                        );

                        if (p !== null) {
                            ns.push(p[1] * W + p[0]);
                        }
                    }
                }

                this.neighbours.push(
                    distinct
                        ? [...new Set(ns.filter(
                            n => n !== y * W + x
                        ))].sort((a, b) => a - b)
                        : ns
                );
            }
        }
    }

    step(cells) {
        return nextGeneration(cells, this.neighbours);
    }

    glider(ox = 0, oy = 0) {
        const cells = new Set();

        for (const [dx, dy] of GLIDER) {
            const p = normalize(
                ox + dx,
                oy + dy,
                this.W,
                this.H,
                this.topo
            );

            if (p !== null) {
                cells.add(p[1] * this.W + p[0]);
            }
        }

        return cells;
    }
}
