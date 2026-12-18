import * as THREE from "../vendor/three/three.module.js";
import { OrbitControls } from "../vendor/three/controls/OrbitControls.js";

const API = "/api";

const viewport = document.getElementById("viewport");
const connection = document.getElementById("connection");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090e16);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
camera.position.set(17, 20, 24);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
viewport.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0, 0);

scene.add(new THREE.AmbientLight(0xffffff, 1.5));

const light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(10, 20, 12);
scene.add(light);

let grid = null;
let viewWidth = null;
let viewHeight = null;

const cellGeometry = new THREE.SphereGeometry(0.31, 20, 16);
const cellMaterial = new THREE.MeshStandardMaterial({
    color: 0x65c7e8,
    roughness: 0.35,
    metalness: 0.15
});

const cellsGroup = new THREE.Group();
scene.add(cellsGroup);

const trajectoryMaterial = new THREE.LineBasicMaterial({
    color: 0xf0b65e
});

let trajectoryLine = null;
let simulationState = null;
let running = false;
let timer = null;
let busy = false;

const experimentName = document.getElementById("experiment-name");
const experimentDescription = document.getElementById("experiment-description");
const experimentStatus = document.getElementById("experiment-status");
const experimentList = document.getElementById("experiment-list");

const configWidth = document.getElementById("config-width");
const configHeight = document.getElementById("config-height");
const configTopology = document.getElementById("config-topology");
const configStatus = document.getElementById("config-status");
const configButton = document.getElementById("apply-configuration");

function resize() {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
}

window.addEventListener("resize", resize);
resize();

function updateManifoldView(width, height) {
    if (grid) {
        scene.remove(grid);
        grid.geometry.dispose();
        grid.material.dispose();
    }

    const vertices = [];

    // Vertical grid lines.
    for (let x = 0; x <= width; x++) {
        const worldX = x - width / 2;

        vertices.push(
            worldX, 0, -height / 2,
            worldX, 0, height / 2
        );
    }

    // Horizontal grid lines.
    for (let y = 0; y <= height; y++) {
        const worldY = y - height / 2;

        vertices.push(
            -width / 2, 0, worldY,
            width / 2, 0, worldY
        );
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(vertices, 3)
    );

    const material = new THREE.LineBasicMaterial({
        color: 0x26394b
    });

    grid = new THREE.LineSegments(geometry, material);
    scene.add(grid);

    viewWidth = width;
    viewHeight = height;

    // Adapt camera distance to the manifold dimensions.
    const distance = Math.max(width, height, 8) * 2;

    camera.near = 0.1;
    camera.far = Math.max(1000, distance * 10);

    camera.position.set(
        distance * 0.65,
        distance * 0.75,
        distance
    );

    camera.updateProjectionMatrix();

    controls.target.set(0, 0, 0);
    controls.update();
}

function drawCells(live, width, height) {
    while (cellsGroup.children.length) {
        const object = cellsGroup.children[0];
        cellsGroup.remove(object);
        object.material.dispose();
    }

    for (const index of live) {
        const x = index % width;
        const y = Math.floor(index / width);

        const mesh = new THREE.Mesh(
            cellGeometry,
            cellMaterial.clone()
        );

        mesh.position.set(
            x - (width - 1) / 2,
            0.36,
            y - (height - 1) / 2
        );

        cellsGroup.add(mesh);
    }
}

function drawTrajectory(points, width, height) {
    if (trajectoryLine) {
        scene.remove(trajectoryLine);
        trajectoryLine.geometry.dispose();
        trajectoryLine = null;
    }

    if (points.length < 2) return;

    const vertices = points.map(point => new THREE.Vector3(
        point.x - (width - 1) / 2,
        0.08,
        point.y - (height - 1) / 2
    ));

    const geometry = new THREE.BufferGeometry().setFromPoints(vertices);

    trajectoryLine = new THREE.Line(geometry, trajectoryMaterial);
    scene.add(trajectoryLine);
}

function updateInterface(state) {
    simulationState = state;

    configWidth.value = String(state.width);
    configHeight.value = String(state.height);
    configTopology.value = state.topology;

    setConfigurationStatus(
        `Active: ${state.width} × ${state.height} · ${state.topology.toUpperCase()}`
    );

    if (viewWidth !== state.width || viewHeight !== state.height) {
        updateManifoldView(state.width, state.height);
    }

    document.getElementById("generation").textContent = state.generation;
    document.getElementById("population").textContent = state.population;

    document.getElementById("dimensions").textContent =
        `${state.width} × ${state.height}`;

    document.getElementById("topology").textContent =
        state.topology.toUpperCase();

    document.getElementById("trajectory-count").textContent =
        state.trajectory.length;

    document.getElementById("history-length").textContent =
        state.history_length;

    document.getElementById("center-x").textContent =
        state.center ? state.center.x.toFixed(3) : "—";

    document.getElementById("center-y").textContent =
        state.center ? state.center.y.toFixed(3) : "—";

    drawCells(state.live, state.width, state.height);
    drawTrajectory(state.trajectory, state.width, state.height);
}

async function request(path, method = "GET", body = undefined) {
    const options = { method };

    if (body !== undefined) {
        options.headers = {
            "Content-Type": "application/json"
        };
        options.body = JSON.stringify(body);
    }

    const response = await fetch(`${API}${path}`, options);

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error(`HTTP ${response.status}: Invalid server response`);
    }

    if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`);
    }

    return data;
}

async function perform(path, method = "GET") {
    if (busy) return;

    busy = true;

    try {
        const state = await request(path, method);
        updateInterface(state);
        connection.textContent = "CONNECTED";
    } catch (error) {
        connection.textContent = "API ERROR";
        console.error(error);
        stop();
    } finally {
        busy = false;
    }
}

function stop() {
    running = false;

    if (timer !== null) {
        clearInterval(timer);
        timer = null;
    }

    document.getElementById("run").textContent = "RUN";
}

async function applyConfiguration() {
    stop();

    const width = Number(configWidth.value);
    const height = Number(configHeight.value);
    const topology = configTopology.value;

    if (
        !Number.isInteger(width) ||
        !Number.isInteger(height) ||
        width < 1 ||
        height < 1 ||
        width > 256 ||
        height > 256 ||
        width * height > 65536
    ) {
        setConfigurationStatus(
            "Dimensions must be 1–256; maximum 65,536 cells.",
            true
        );
        return;
    }

    const allowedTopologies = [
        "plane",
        "cylinder",
        "mobius",
        "torus",
        "klein",
        "projective"
    ];

    if (!allowedTopologies.includes(topology)) {
        setConfigurationStatus("Invalid topology.", true);
        return;
    }

    configButton.disabled = true;

    try {
        // Wait for any in-flight simulation request to finish.
        while (busy) {
            await new Promise(resolve => setTimeout(resolve, 10));
        }

        busy = true;

        const state = await request("/configure", "POST", {
            width,
            height,
            topology
        });

        updateInterface(state);
        connection.textContent = "CONNECTED";

        setConfigurationStatus(
            `Applied: ${width} × ${height} · ${topology.toUpperCase()} · Generation 0`
        );

    } catch (error) {
        setConfigurationStatus(
            `Configuration failed: ${error.message}`,
            true
        );

        console.error(error);

    } finally {
        busy = false;
        configButton.disabled = false;
    }
}

function start() {
    if (running) return;

    running = true;
    document.getElementById("run").textContent = "PAUSE";

    const interval = Number(document.getElementById("speed").value);

    timer = setInterval(() => {
        perform("/step", "POST");
    }, interval);
}

function setExperimentStatus(message, isError = false) {
    experimentStatus.textContent = message;
    experimentStatus.style.color = isError ? "#e8a0a0" : "#8bc6a5";
}

function setConfigurationStatus(message, isError = false) {
    configStatus.textContent = message;
    configStatus.style.color = isError ? "#e8a0a0" : "#8bc6a5";
}

function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString();
}

function createExperimentElement(experiment) {
    const item = document.createElement("div");
    item.className = "experiment-item";

    const name = document.createElement("div");
    name.className = "experiment-name";
    name.textContent = experiment.name;

    const description = document.createElement("div");
    description.className = "experiment-description";
    description.textContent = experiment.description || "No description";

    const meta = document.createElement("div");
    meta.className = "experiment-meta";
    meta.textContent =
        `Generation: ${experiment.generation} · ` +
        `Population: ${experiment.population} · ` +
        `Topology: ${experiment.topology.toUpperCase()}`;

    const date = document.createElement("div");
    date.className = "experiment-meta";
    date.textContent = `Created: ${formatDate(experiment.created_at)}`;

    const actions = document.createElement("div");
    actions.className = "experiment-actions";

    const loadButton = document.createElement("button");
    loadButton.textContent = "LOAD";
    loadButton.dataset.action = "load";
    loadButton.dataset.id = experiment.id;
    loadButton.className = "primary";

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "DELETE";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.id = experiment.id;
    deleteButton.className = "delete-experiment";

    actions.append(loadButton, deleteButton);

    item.append(name, description, meta, date, actions);

    return item;
}

async function refreshExperiments() {
    try {
        const result = await request("/experiments");

        experimentList.replaceChildren();

        if (result.experiments.length === 0) {
            const empty = document.createElement("div");
            empty.className = "empty-experiments";
            empty.textContent = "No saved experiments.";
            experimentList.appendChild(empty);
        } else {
            for (const experiment of result.experiments) {
                experimentList.appendChild(
                    createExperimentElement(experiment)
                );
            }
        }

        setExperimentStatus(
            `${result.experiments.length} experiment(s) available.`
        );

    } catch (error) {
        setExperimentStatus(
            `Cannot load experiments: ${error.message}`,
            true
        );
    }
}

async function saveExperiment() {
    const name = experimentName.value.trim();
    const description = experimentDescription.value.trim();

    if (!name) {
        setExperimentStatus("Enter an experiment name.", true);
        experimentName.focus();
        return;
    }

    const button = document.getElementById("save-experiment");
    button.disabled = true;

    try {
        const result = await request("/experiments", "POST", {
            name,
            description
        });

        experimentName.value = "";
        experimentDescription.value = "";

        setExperimentStatus(
            `Saved: ${result.experiment.name}`
        );

        await refreshExperiments();

    } catch (error) {
        setExperimentStatus(
            `Save failed: ${error.message}`,
            true
        );
    } finally {
        button.disabled = false;
    }
}

async function loadExperiment(id) {
    stop();

    try {
        const result = await request(
            `/experiments/${encodeURIComponent(id)}/load`,
            "POST"
        );

        updateInterface(result.state);

        connection.textContent = "CONNECTED";

        setExperimentStatus(
            `Loaded: ${result.experiment.name}`
        );

        await refreshExperiments();

    } catch (error) {
        setExperimentStatus(
            `Load failed: ${error.message}`,
            true
        );
    }
}

async function removeExperiment(id, name) {
    const confirmed = window.confirm(
        `Delete experiment "${name}"?\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    try {
        await request(
            `/experiments/${encodeURIComponent(id)}`,
            "DELETE"
        );

        setExperimentStatus(`Deleted: ${name}`);
        await refreshExperiments();

    } catch (error) {
        setExperimentStatus(
            `Delete failed: ${error.message}`,
            true
        );
    }
}

document.getElementById("apply-configuration")
    .addEventListener("click", applyConfiguration);

document.getElementById("save-experiment")
    .addEventListener("click", saveExperiment);

document.getElementById("refresh-experiments")
    .addEventListener("click", refreshExperiments);

experimentList.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const { action, id } = button.dataset;

    if (action === "load") {
        loadExperiment(id);
    }

    if (action === "delete") {
        const item = button.closest(".experiment-item");
        const name = item.querySelector(".experiment-name").textContent;

        removeExperiment(id, name);
    }
});

document.getElementById("step").addEventListener("click", () => {
    stop();
    perform("/step", "POST");
});

document.getElementById("run").addEventListener("click", () => {
    if (running) stop();
    else start();
});

document.getElementById("reset").addEventListener("click", () => {
    stop();
    perform("/reset", "POST");
});

document.getElementById("speed").addEventListener("input", event => {
    document.getElementById("speed-value").textContent =
        `${event.target.value} ms`;

    if (running) {
        stop();
        start();
    }
});

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}

animate();

perform("/state");
refreshExperiments();
