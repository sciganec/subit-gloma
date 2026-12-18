import { createServer } from "node:http";

import {
    saveSession
} from "../storage/persistence.js";

import {
    createExperiment,
    listExperiments,
    loadExperiment,
    deleteExperiment
} from "../storage/experiments.js";

export function createApiHandler(simulation, options = {}) {
    const sessionPath = options.sessionPath || null;
    const experimentsDirectory = options.experimentsDirectory || null;

    let saveQueue = Promise.resolve();

    function persist() {
        if (!sessionPath) {
            return Promise.resolve();
        }

        saveQueue = saveQueue
            .catch(() => {})
            .then(() => saveSession(simulation, sessionPath));

        return saveQueue;
    }

    async function readBody(req) {
        let body = "";
        let size = 0;

        for await (const chunk of req) {
            size += chunk.length;

            if (size > 1024 * 1024) {
                throw new Error("Request body too large");
            }

            body += chunk.toString("utf8");
        }

        if (!body) return {};

        try {
            return JSON.parse(body);
        } catch {
            throw new Error("Invalid JSON request body");
        }
    }

    function send(res, status, data) {
        res.writeHead(status);
        res.end(JSON.stringify(data));
    }

    async function handler(req, res) {
        res.setHeader(
            "Content-Type",
            "application/json; charset=utf-8"
        );

        try {
            const url = new URL(
                req.url,
                "http://127.0.0.1"
            );

            const pathname = url.pathname;

            if (req.method === "GET" && pathname === "/api/state") {
                send(res, 200, simulation.state());
                return;
            }

            if (req.method === "POST" && pathname === "/api/step") {
                const state = simulation.step();

                await persist();

                send(res, 200, state);
                return;
            }

            if (req.method === "POST" && pathname === "/api/reset") {
                const state = simulation.reset();

                await persist();

                send(res, 200, state);
                return;
            }
            if (req.method === "POST" && pathname === "/api/configure") {
                const body = await readBody(req);

                let state;

                try {
                    state = simulation.configure(
                        body.width,
                        body.height,
                        body.topology
                    );
                } catch (error) {
                    send(res, 400, {
                        error: error.message
                    });
                    return;
                }

                await persist();

                send(res, 200, state);
                return;
            }

            if (pathname.startsWith("/api/experiments")) {
                if (!experimentsDirectory) {
                    send(res, 503, {
                        error: "Experiment storage is not configured"
                    });
                    return;
                }

                if (
                    req.method === "GET" &&
                    pathname === "/api/experiments"
                ) {
                    const experiments = await listExperiments(
                        experimentsDirectory
                    );

                    send(res, 200, { experiments });
                    return;
                }

                if (
                    req.method === "POST" &&
                    pathname === "/api/experiments"
                ) {
                    const body = await readBody(req);

                    const experiment = await createExperiment(
                        simulation,
                        {
                            name: body.name,
                            description: body.description
                        },
                        experimentsDirectory
                    );

                    send(res, 201, { experiment });
                    return;
                }

                const loadMatch = pathname.match(
                    /^\/api\/experiments\/([^/]+)\/load$/
                );

                if (
                    req.method === "POST" &&
                    loadMatch
                ) {
                    const id = decodeURIComponent(loadMatch[1]);

                    const loaded = await loadExperiment(
                        id,
                        experimentsDirectory
                    );

                    simulation.manifold = loaded.simulation.manifold;
                    simulation.width = loaded.simulation.width;
                    simulation.height = loaded.simulation.height;
                    simulation.topology = loaded.simulation.topology;
                    simulation.generation = loaded.simulation.generation;
                    simulation.cells = new Set(loaded.simulation.cells);

                    simulation.history = loaded.simulation.history.map(item => ({
                        generation: item.generation,
                        population: item.population,
                        center: item.center === null
                            ? null
                            : { ...item.center },
                        live: [...item.live]
                    }));

                    await persist();

                    send(res, 200, {
                        experiment: loaded.metadata,
                        state: simulation.state()
                    });

                    return;
                }

                const deleteMatch = pathname.match(
                    /^\/api\/experiments\/([^/]+)$/
                );

                if (
                    req.method === "DELETE" &&
                    deleteMatch
                ) {
                    const id = decodeURIComponent(deleteMatch[1]);

                    const result = await deleteExperiment(
                        id,
                        experimentsDirectory
                    );

                    send(res, 200, result);
                    return;
                }
            }

            send(res, 404, { error: "Not found" });

        } catch (error) {
            console.error("API error:", error);

            const status =
                error.message === "Invalid JSON request body" ? 400 :
                error.message === "Request body too large" ? 413 :
                error.code === "ENOENT" ? 404 :
                500;

            send(res, status, {
                error: error.message
            });
        }
    }

    handler.flush = () => saveQueue;

    return handler;
}

export function createApiServer(simulation, options = {}) {
    return createServer(createApiHandler(simulation, options));
}
