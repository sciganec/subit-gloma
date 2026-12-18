import { Manifold } from "../topology/flat.js";
// Configuration limits
export const MAX_DIMENSION = 256;
export const MAX_CELLS = 65536;

export function validateSimulationDimensions(width, height) {
    if (!Number.isInteger(width) || !Number.isInteger(height) ||
        width < 1 || height < 1) {
        throw new Error("Width and height must be positive integers");
    }

    if (width > MAX_DIMENSION || height > MAX_DIMENSION ||
        width * height > MAX_CELLS) {
        throw new Error("Maximum grid size is 256 x 256 (65536 cells)");
    }
}

function circularMean(values, period) {
    if (values.length === 0) return null;

    let sinSum = 0;
    let cosSum = 0;

    for (const value of values) {
        const angle = 2 * Math.PI * value / period;
        sinSum += Math.sin(angle);
        cosSum += Math.cos(angle);
    }

    if (Math.abs(sinSum) < 1e-12 &&
        Math.abs(cosSum) < 1e-12) {
        return values.reduce((a, b) => a + b, 0) / values.length;
    }

    let angle = Math.atan2(sinSum, cosSum);
    if (angle < 0) angle += 2 * Math.PI;

    return angle * period / (2 * Math.PI);
}

export class Simulation {
    constructor(width = 20, height = 20, topology = "torus") {
        validateSimulationDimensions(width, height);
        if (!Number.isInteger(width) || width < 1 ||
            !Number.isInteger(height) || height < 1) {
            throw new Error("Width and height must be positive integers");
        }

        this.width = width;
        this.height = height;
        this.topology = topology;

        this.reset();
    }

    configure(width, height, topology) {
        validateSimulationDimensions(width, height);

        // Build the new manifold before modifying the current simulation.
        const manifold = new Manifold(width, height, topology);
        const cells = manifold.glider(5, 5);

        this.width = width;
        this.height = height;
        this.topology = topology;
        this.manifold = manifold;
        this.cells = cells;
        this.generation = 0;
        this.history = [];

        this.record();

        return this.state();
    }
    calculateCenter(cells = this.cells) {
        if (cells.size === 0) return null;

        const xs = [];
        const ys = [];

        for (const index of cells) {
            xs.push(index % this.width);
            ys.push(Math.floor(index / this.width));
        }

        return {
            x: circularMean(xs, this.width),
            y: circularMean(ys, this.height)
        };
    }

    record() {
        const center = this.calculateCenter();

        this.history.push({
            generation: this.generation,
            population: this.cells.size,
            center,
            live: [...this.cells].sort((a, b) => a - b)
        });
    }

    reset() {
        this.manifold = new Manifold(
            this.width,
            this.height,
            this.topology
        );

        this.cells = this.manifold.glider(5, 5);
        this.generation = 0;
        this.history = [];

        this.record();

        return this.state();
    }

    step() {
        this.cells = this.manifold.step(this.cells);
        this.generation++;

        this.record();

        return this.state();
    }

    state() {
        const current = this.history[this.history.length - 1];

        return {
            width: this.width,
            height: this.height,
            topology: this.topology,
            generation: this.generation,
            population: this.cells.size,
            live: [...this.cells].sort((a, b) => a - b),
            center: current.center,
            trajectory: this.history
                .filter(item => item.center !== null)
                .map(item => ({
                    generation: item.generation,
                    x: item.center.x,
                    y: item.center.y
                })),
            history_length: this.history.length
        };
    }
}
