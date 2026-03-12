/**
 * Main Module - ProofPhysics Simulator
 * Coordinates all components and handles user interaction
 */

// Global state
const state = {
    particles: [],
    constraints: [],
    potentialField: null,
    renderer: null,
    profiler: null,
    simulationRunning: false,
    simulationSpeed: 1,
    autoPlayStep: 0,
    selectedParticle: null,
    isDraggingNode: false,
    draggedNode: null,
    dragOffsetX: 0,
    dragOffsetY: 0,
    isDraggingCanvas: false,
    dragStartX: 0,
    dragStartY: 0,
    canvasViewX: 0,
    canvasViewY: 0,
    hintMode: false,
    hintNode: null,
    hintTimer: null
};

// DOM Elements
const canvas = document.getElementById('sim-canvas');
const context = canvas.getContext('2d');
const nodeLabels = document.getElementById('node-labels');

// Initialize simulation
function init() {
    // Initialize modules
    state.renderer = new Renderer(canvas, context);
    state.potentialField = new PotentialField();
    state.profiler = new Profiler();

    // Setup canvas
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Setup event listeners
    setupEventListeners();

    // Add initial demo particles
    createDemoParticles();

    // Initialize proof data
    loadProof('basic');

    // Start simulation loop
    requestAnimationFrame(simulationLoop);

    // Show instructions modal after delay
    setTimeout(showInstructions, 500);
}

// Resize canvas to fit window
function resizeCanvas() {
    const container = document.getElementById('main-view');
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    state.renderer.resize(canvas.width, canvas.height);
}

// Create demo particles for initial display
function createDemoParticles() {
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    // Create a simple chain of particles
    for (let i = 0; i < 5; i++) {
        const x = centerX + i * 60;
        const y = centerY;
        const particle = new Particle(x, y, 15, 2);
        particle.energy = 20 + i * 10;
        state.particles.push(particle);

        // Add to potential field
        state.potentialField.addSource(particle.x, particle.y, 50 - i * 5, 50);
    }

    // Create constraints between particles
    for (let i = 0; i < state.particles.length - 1; i++) {
        const constraint = new Constraint(
            state.particles[i],
            state.particles[i + 1],
            60,
            0.3
        );
        state.constraints.push(constraint);
    }

    updateInfoPanel();
}

// Load a proof from profiler
async function loadProof(proofName) {
    const proofData = state.profiler.getProof(proofName);

    if (!proofData) {
        console.error(`Proof "${proofName}" not found`);
        return;
    }

    const proofResult = state.profiler.createParticlesFromProof(proofData);

    // Clear existing particles and constraints
    state.particles = proofResult.particles;
    state.constraints = [];
    state.potentialField.clear();
    state.renderer.clearResidues();

    // Create constraints from proof edges
    proofResult.connections.forEach(edge => {
        const constraint = new Constraint(
            edge.from,
            edge.to,
            null,
            0.2
        );
        state.constraints.push(constraint);

        // Add potential sources based on node energy
        state.potentialField.addSource(
            edge.from.x,
            edge.from.y,
            edge.from.energy || 30,
            80
        );
    });

    // Center proof on screen
    centerProofOnScreen();

    // Update UI
    document.getElementById('info-proof-steps').textContent = state.particles.length;
    state.renderer.clearResidues();

    // Clear residues after 3 seconds
    setTimeout(() => {
        state.renderer.clearResidues();
    }, 3000);
}

// Center the proof on screen
function centerProofOnScreen() {
    if (state.particles.length === 0) return;

    // Calculate bounding box
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    state.particles.forEach(p => {
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y);
    });

    const proofWidth = maxX - minX;
    const proofHeight = maxY - minY;

    // Calculate scale to fit
    const padding = 50;
    const scaleX = (canvas.width - padding * 2) / proofWidth;
    const scaleY = (canvas.height - padding * 2) / proofHeight;
    const scale = Math.min(scaleX, scaleY, 1);

    // Calculate center position
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const proofCenterX = (minX + maxX) / 2;
    const proofCenterY = (minY + maxY) / 2;

    // Set view
    state.renderer.view.scale = scale;
    state.renderer.view.x = proofCenterX;
    state.renderer.view.y = proofCenterY;
}

// Main simulation loop
function simulationLoop() {
    // Clear canvas
    state.renderer.clear();

    // Render grid
    state.renderer.renderGrid(0, 0);

    // Render potential field (only every 5 frames for performance)
    if (Date.now() % 5 === 0) {
        state.renderer.renderPotentialField(state.potentialField, 10);
    }

    // Update physics
    updatePhysics();

    // Render constraints
    state.renderer.renderConstraints(state.constraints, state.particles);

    // Render residues
    state.renderer.renderResidues();

    // Render particles
    state.particles.forEach(particle => {
        state.renderer.addResidue(particle);
        state.renderer.renderParticle(particle);
    });

    // Render node labels
    state.renderer.renderNodeLabels(state.particles, nodeLabels);

    // Update energy bars
    updateEnergyBars();

    // Continue loop
    requestAnimationFrame(simulationLoop);
}

// Update physics for all particles
function updatePhysics() {
    // Apply forces from potential field
    state.particles.forEach(particle => {
        // Update energy based on position
        particle.energy = state.potentialField.calculateEnergy(particle.x, particle.y);

        // Apply force from potential field
        const force = state.potentialField.calculateForce(particle.x, particle.y);

        // Adjust force based on hint mode
        if (state.hintMode && state.hintNode === particle) {
            // Reduce force in hint mode
            force.x *= 0.1;
            force.y *= 0.1;
            particle.energy *= 0.1;
        }

        particle.applyForce({
            x: force.x * 0.05,
            y: force.y * 0.05
        });

        // Apply random thermal motion (Brownian)
        const temperature = parseFloat(document.getElementById('temp-slider').value) / 1000;
        particle.applyForce({
            x: (Math.random() - 0.5) * temperature,
            y: (Math.random() - 0.5) * temperature
        });

        // Update particle
        particle.update(state.simulationSpeed);
    });

    // Resolve constraints
    for (let i = 0; i < 3; i++) {
        state.constraints.forEach(constraint => constraint.resolve());
    }

    // Apply boundary constraints
    state.particles.forEach(particle => {
        Constraint.applyBoundary(particle, canvas.width, canvas.height, 20);
    });

    // Update particle state
    updateParticleStates();
}

// Update particle states based on energy
function updateParticleStates() {
    state.particles.forEach(particle => {
        if (particle.energy > 70) {
            particle.state = 'stuck';
        } else if (particle.energy > 50) {
            particle.state = 'exploring';
        } else {
            particle.state = 'burst';
        }

        // Reset hint if node exits hint mode
        if (!state.hintMode && particle === state.hintNode) {
            state.hintNode = null;
        }
    });
}

// Update energy bars in info panel
function updateEnergyBars() {
    // Update info panel
    const avgEnergy = state.particles.length > 0
        ? state.particles.reduce((sum, p) => sum + p.energy, 0) / state.particles.length
        : 0;

    document.getElementById('info-particle-count').textContent = state.particles.length;
    document.getElementById('info-avg-energy').textContent = avgEnergy.toFixed(1);
    document.getElementById('info-proof-steps').textContent = state.particles.length;

    if (state.selectedParticle) {
        document.getElementById('info-current-energy').textContent = state.selectedParticle.energy.toFixed(1);
    } else {
        document.getElementById('info-current-energy').textContent = avgEnergy.toFixed(1);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Play/Pause buttons
    document.getElementById('btn-play').addEventListener('click', togglePlay);
    document.getElementById('btn-pause').addEventListener('click', pauseSimulation);

    // Speed slider
    document.getElementById('speed-slider').addEventListener('input', (e) => {
        state.simulationSpeed = parseInt(e.target.value) / 5;
    });

    // Temperature slider
    document.getElementById('temp-slider').addEventListener('input', (e) => {
        // Temperature is used directly in physics update
    });

    // Export button
    document.getElementById('btn-export').addEventListener('click', () => {
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:]/g, '-');
        state.renderer.exportToImage(`proof-physics-${timestamp}.png`);
    });

    // Hint button
    const hintBtn = document.getElementById('btn-hint');
    hintBtn.addEventListener('click', () => {
        state.hintMode = !state.hintMode;
        hintBtn.classList.toggle('btn-danger', state.hintMode);
        hintBtn.classList.toggle('btn-secondary', !state.hintMode);
        hintBtn.textContent = state.hintMode ? '💡 提示 (启用)' : '💡 提示';
    });

    // Auto-fit button
    document.getElementById('btn-fit').addEventListener('click', centerProofOnScreen);

    // Add node button
    document.getElementById('btn-add-node').addEventListener('click', addNewNode);

    // Canvas mouse events
    canvas.addEventListener('mousedown', onCanvasMouseDown);
    canvas.addEventListener('mousemove', onCanvasMouseMove);
    canvas.addEventListener('mouseup', onCanvasMouseUp);
    canvas.addEventListener('wheel', onCanvasWheel);

    // Close modal
    document.getElementById('btn-close-modal').addEventListener('click', () => {
        document.getElementById('modal-overlay').style.display = 'none';
    });
}

// Play/Pause simulation
function togglePlay() {
    state.simulationRunning = !state.simulationRunning;
    document.getElementById('btn-play').textContent = state.simulationRunning ? '▶ 播放中' : '▶ 自动播放';
    document.getElementById('btn-pause').textContent = state.simulationRunning ? '⏸ 暂停' : '⏸ 暂停';

    if (state.simulationRunning) {
        state.simulationRunning = true;
        requestAnimationFrame(simulationLoop);
    }
}

// Pause simulation
function pauseSimulation() {
    state.simulationRunning = false;
    document.getElementById('btn-play').textContent = '▶ 自动播放';
    document.getElementById('btn-pause').textContent = '⏸ 暂停';
}

// Add new node to simulation
function addNewNode() {
    const x = canvas.width / 2;
    const y = canvas.height / 2;
    const particle = new Particle(x, y, 12);
    particle.energy = 30;
    particle.state = 'exploring';

    state.particles.push(particle);

    // Add to potential field
    state.potentialField.addSource(x, y, 30, 60);

    // Create constraint to last particle
    if (state.particles.length > 1) {
        const lastParticle = state.particles[state.particles.length - 2];
        const constraint = new Constraint(lastParticle, particle, 50, 0.2);
        state.constraints.push(constraint);
    }

    updateInfoPanel();
}

// Handle canvas mouse down
function onCanvasMouseDown(e) {
    e.preventDefault();

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const worldPos = state.renderer.toWorld(mouseX, mouseY);

    // Check for node click
    let clickedParticle = null;
    for (const particle of state.particles) {
        const dx = particle.x - worldPos.x;
        const dy = particle.y - worldPos.y;
        if (Math.sqrt(dx * dx + dy * dy) < 20) {
            clickedParticle = particle;
            break;
        }
    }

    if (clickedParticle) {
        // Select node
        if (state.selectedParticle) {
            state.selectedParticle.selected = false;
        }
        state.selectedParticle = clickedParticle;
        clickedParticle.selected = true;
        clickedParticle.fixed();

        state.isDraggingNode = true;
        state.draggedNode = clickedParticle;
        state.dragOffsetX = mouseX - (clickedParticle.x * state.renderer.view.scale + canvas.width / 2);
        state.dragOffsetY = mouseY - (clickedParticle.y * state.renderer.view.scale + canvas.height / 2);
    } else {
        // Start dragging canvas
        state.isDraggingCanvas = true;
        state.dragStartX = e.clientX;
        state.dragStartY = e.clientY;
    }
}

// Handle canvas mouse move
function onCanvasMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (state.isDraggingNode && state.draggedNode) {
        const worldPos = state.renderer.toWorld(mouseX, mouseY);
        state.draggedNode.x = worldPos.x;
        state.draggedNode.y = worldPos.y;
        state.draggedNode.prevX = worldPos.x;
        state.draggedNode.prevY = worldPos.y;

        // Update potential field source position
        state.potentialField.sources.forEach(source => {
            if (Math.abs(source.x - state.draggedNode.x) < 1 && Math.abs(source.y - state.draggedNode.y) < 1) {
                source.x = worldPos.x;
                source.y = worldPos.y;
            }
        });
    }

    if (state.isDraggingCanvas) {
        const dx = (e.clientX - state.dragStartX) / state.renderer.view.scale;
        const dy = (e.clientY - state.dragStartY) / state.renderer.view.scale;

        state.canvasViewX -= dx;
        state.canvasViewY -= dy;
        state.dragStartX = e.clientX;
        state.dragStartY = e.clientY;

        state.renderer.view.x = -state.canvasViewX;
        state.renderer.view.y = -state.canvasViewY;
    }
}

// Handle canvas mouse up
function onCanvasMouseUp(e) {
    if (state.isDraggingNode) {
        state.isDraggingNode = false;
        state.draggedNode = null;
    }

    if (state.isDraggingCanvas) {
        state.isDraggingCanvas = false;
    }
}

// Handle canvas wheel
function onCanvasWheel(e) {
    e.preventDefault();

    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = state.renderer.view.scale * zoomFactor;

    // Limit scale
    state.renderer.view.scale = Math.max(0.2, Math.min(newScale, 5));
}

// Show instructions modal
function showInstructions() {
    const modal = document.getElementById('modal-overlay');
    modal.style.display = 'flex';
}

// Update info panel
function updateInfoPanel() {
    document.getElementById('info-particle-count').textContent = state.particles.length;
    document.getElementById('info-proof-steps').textContent = state.particles.length;
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);

// Log library version
console.log('ProofPhysics Simulator initialized');
