import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { Simulation } from "../core/simulation.js";
import {
    saveSession,
    restoreSession
} from "../storage/persistence.js";

import { createApiHandler } from "./api.js";

const HOST = "127.0.0.1";
const PORT = Number(process.env.PORT || 8765);

const PROJECT_ROOT = resolve(
    fileURLToPath(new URL("../../", import.meta.url))
);

const ROOT = resolve(PROJECT_ROOT, "public");
const SESSION_PATH = resolve(PROJECT_ROOT, "data/session.json");
const EXPERIMENTS_DIR = resolve(PROJECT_ROOT, "data/experiments");

const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".ico": "image/x-icon"
};

async function initializeSimulation() {
    try {
        const simulation = await restoreSession(SESSION_PATH);

        console.log("Previous session restored.");
        console.log(`Generation: ${simulation.generation}`);
        console.log(`Population: ${simulation.cells.size}`);
        console.log(`Topology: ${simulation.topology}`);

        return simulation;

    } catch (error) {
        if (error.code !== "ENOENT") {
            throw new Error(
                `Cannot restore session: ${error.message}`,
                { cause: error }
            );
        }

        const simulation = new Simulation(20, 20, "torus");

        await saveSession(simulation, SESSION_PATH);

        console.log("New simulation initialized.");
        console.log("Initial session saved.");

        return simulation;
    }
}

const simulation = await initializeSimulation();

const apiHandler = createApiHandler(simulation, {
    sessionPath: SESSION_PATH,
    experimentsDirectory: EXPERIMENTS_DIR
});

const server = createServer(async (req, res) => {
    if (req.url.startsWith("/api/")) {
        apiHandler(req, res);
        return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
        res.writeHead(405, { "Content-Type": "text/plain" });
        res.end("Method Not Allowed");
        return;
    }

    try {
        const pathname = decodeURIComponent(
            new URL(req.url, "http://localhost").pathname
        );

        const relativePath = pathname === "/"
            ? "index.html"
            : pathname.replace(/^\/+/, "");

        const filePath = resolve(ROOT, relativePath);

        if (
            filePath !== ROOT &&
            !filePath.startsWith(ROOT + sep)
        ) {
            res.writeHead(403);
            res.end("Forbidden");
            return;
        }

        const info = await stat(filePath);

        if (!info.isFile()) {
            res.writeHead(404);
            res.end("Not Found");
            return;
        }

        const content = await readFile(filePath);

        const contentType =
            MIME_TYPES[extname(filePath).toLowerCase()] ||
            "application/octet-stream";

        res.writeHead(200, {
            "Content-Type": contentType,
            "Content-Length": content.length,
            "Cache-Control": "no-cache"
        });

        if (req.method === "HEAD") {
            res.end();
        } else {
            res.end(content);
        }

    } catch (error) {
        res.writeHead(error.code === "ENOENT" ? 404 : 500);
        res.end(error.code === "ENOENT" ? "Not Found" : "Server Error");
    }
});

server.listen(PORT, HOST, () => {
    console.log("");
    console.log(`SUBIT-GLOMA Standalone: http://${HOST}:${PORT}`);
    console.log("Frontend, API and persistence ready.");
});

let shuttingDown = false;

async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;

    console.log(`\nReceived ${signal}. Saving session...`);

    server.close(async () => {
        try {
            await apiHandler.flush();
            await saveSession(simulation, SESSION_PATH);

            console.log("Final session saved.");
            console.log("SUBIT-GLOMA stopped.");

            process.exit(0);

        } catch (error) {
            console.error("Final persistence error:", error);
            process.exit(1);
        }
    });
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));
