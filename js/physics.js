/**
 * Physics Module - Verlet Integration Particle System
 * Implements particle physics with constraints and potential fields
 */

// Constants
const GRAVITY = 0.5;
const FRICTION = 0.98;
const RESTITUTION = 0.7;

/**
 * Particle Class
 * Represents a node in the proof structure
 * Uses Verlet integration for stable physics simulation
 */
class Particle {
    constructor(x, y, radius = 8, mass = 1) {
        this.x = x;
        this.y = y;
        this.prevX = x;
        this.prevY = y;
        this.radius = radius;
        this.mass = mass;
        this.acceleration = { x: 0, y: 0 };
        this.energy = 0; // Potential energy at this position
        this.state = 'exploring'; // exploring, stuck, burst
        this.proofNode = null; // Reference to proof data node
    }

    /**
     * Update particle position using Verlet integration
     * @param {number} dt - Time step
     */
    update(dt = 1) {
        // Calculate velocity from previous positions
        const velocityX = (this.x - this.prevX) * FRICTION;
        const velocityY = (this.y - this.prevY) * FRICTION;

        // Store current position
        const currentX = this.x;
        const currentY = this.y;

        // Apply Verlet integration: x_new = 2*x - x_prev + a * dt^2
        this.x = currentX + velocityX + this.acceleration.x * dt * dt;
        this.y = currentY + velocityY + this.acceleration.y * dt * dt;

        // Reset acceleration for next frame
        this.acceleration.x = 0;
        this.acceleration.y = 0;
    }

    /**
     * Apply force to particle
     * @param {Object} force - {x, y} force vector
     */
    applyForce(force) {
        this.acceleration.x += force.x / this.mass;
        this.acceleration.y += force.y / this.mass;
    }

    /**
     * Apply damping force
     */
    applyDamping() {
        const velocityX = this.x - this.prevX;
        const velocityY = this.y - this.prevY;
        this.prevX = this.x - velocityX * 0.9;
        this.prevY = this.y - velocityY * 0.9;
    }

    /**
     * Set particle to fixed position (for dragging)
     */
    fixed() {
        this.prevX = this.x;
        this.prevY = this.y;
    }

    /**
     * Check if particle is near a point
     * @param {Object} point - {x, y}
     * @param {number} threshold - Distance threshold
     */
    isNear(point, threshold = 20) {
        const dx = this.x - point.x;
        const dy = this.y - point.y;
        return Math.sqrt(dx * dx + dy * dy) < threshold;
    }
}

/**
 * Constraint Class
 * Defines relationships between particles
 */
class Constraint {
    constructor(particleA, particleB, length = null, stiffness = 1) {
        this.particleA = particleA;
        this.particleB = particleB;
        this.length = length || this.calculateRestLength();
        this.stiffness = stiffness;
    }

    calculateRestLength() {
        const dx = this.particleA.x - this.particleB.x;
        const dy = this.particleA.y - this.particleB.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    resolve() {
        const dx = this.particleA.x - this.particleB.x;
        const dy = this.particleA.y - this.particleB.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance === 0) return;

        const difference = (this.length - distance) / distance;
        const force = difference * this.stiffness;
        const forceX = dx * force * 0.5;
        const forceY = dy * force * 0.5;

        // Apply forces in opposite directions
        this.particleA.applyForce({ x: forceX, y: forceY });
        this.particleB.applyForce({ x: -forceX, y: -forceY });
    }

    // Boundary constraint - keep particles within canvas
    static applyBoundary(particle, width, height, margin = 0) {
        if (particle.x < margin + particle.radius) {
            particle.x = margin + particle.radius;
            particle.prevX = particle.x + (particle.x - particle.prevX) * 0.5;
        }
        if (particle.x > width - margin - particle.radius) {
            particle.x = width - margin - particle.radius;
            particle.prevX = particle.x + (particle.x - particle.prevX) * 0.5;
        }
        if (particle.y < margin + particle.radius) {
            particle.y = margin + particle.radius;
            particle.prevY = particle.y + (particle.y - particle.prevY) * 0.5;
        }
        if (particle.y > height - margin - particle.radius) {
            particle.y = height - margin - particle.radius;
            particle.prevY = particle.y + (particle.y - particle.prevY) * 0.5;
        }
    }
}

/**
 * Potential Field Calculator
 * Computes energy values based on position
 */
class PotentialField {
    constructor() {
        this.sources = []; // Array of {x, y, strength, radius}
        this.obstacles = []; // High energy regions
    }

    /**
     * Add a Gaussian potential source
     */
    addSource(x, y, strength, radius) {
        this.sources.push({ x, y, strength, radius });
    }

    /**
     * Add an obstacle (high energy region)
     */
    addObstacle(x, y, radius) {
        this.obstacles.push({ x, y, radius });
    }

    /**
     * Calculate potential energy at a point
     * Uses superposition of Gaussian potentials
     */
    calculateEnergy(x, y) {
        let energy = 0;

        // Add contributions from all sources
        for (const source of this.sources) {
            const dx = x - source.x;
            const dy = y - source.y;
            const distSq = dx * dx + dy * dy;
            const rSq = source.radius * source.radius;

            // Gaussian potential: E = strength * exp(-dist^2 / (2 * radius^2))
            const contribution = source.strength * Math.exp(-distSq / (2 * rSq));
            energy += contribution;
        }

        // Add obstacle contributions (high energy barriers)
        for (const obstacle of this.obstacles) {
            const dx = x - obstacle.x;
            const dy = y - obstacle.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < obstacle.radius) {
                // High energy inside obstacle
                energy += 1000 * (1 - dist / obstacle.radius);
            }
        }

        return energy;
    }

    /**
     * Calculate force from potential field at a point
     * Force is negative gradient of potential
     */
    calculateForce(x, y) {
        const epsilon = 0.1; // Numerical differentiation step
        const eX = this.calculateEnergy(x + epsilon, y);
        const eMinusX = this.calculateEnergy(x - epsilon, y);
        const eY = this.calculateEnergy(x, y + epsilon);
        const eMinusY = this.calculateEnergy(x, y - epsilon);

        const forceX = -(eX - eMinusX) / (2 * epsilon);
        const forceY = -(eY - eMinusY) / (2 * epsilon);

        return { x: forceX, y: forceY };
    }

    /**
     * Clear all sources and obstacles
     */
    clear() {
        this.sources = [];
        this.obstacles = [];
    }
}

// Export for use in main.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Particle, Constraint, PotentialField };
}
