/**
 * Renderer Module
 * Handles canvas rendering for particles, potential field, and connections
 */

class Renderer {
    constructor(canvas, context) {
        this.canvas = canvas;
        this.ctx = context;
        this.width = canvas.width;
        this.height = canvas.height;
        this.view = { x: 0, y: 0, scale: 1 };
        this.particleResidues = []; // Stores historical positions for trails
        this.energyChartPoints = []; // Energy history for visualization
    }

    /**
     * Resize canvas to fit container
     */
    resize(width, height) {
        this.width = width;
        this.height = height;
        this.canvas.width = width;
        this.canvas.height = height;
        this.canvas.style.width = width + 'px';
        this.canvas.style.height = height + 'px';
    }

    /**
     * Transform world coordinates to screen coordinates
     */
    toScreen(x, y) {
        return {
            x: (x + this.view.x) * this.view.scale + this.width / 2,
            y: (y + this.view.y) * this.view.scale + this.height / 2
        };
    }

    /**
     * Transform screen coordinates to world coordinates
     */
    toWorld(x, y) {
        return {
            x: (x - this.width / 2) / this.view.scale - this.view.x,
            y: (y - this.height / 2) / this.view.scale - this.view.y
        };
    }

    /**
     * Render the potential field as a heat map
     */
    renderPotentialField(potentialField, resolution = 20) {
        const cols = Math.ceil(this.width / resolution);
        const rows = Math.ceil(this.height / resolution);

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                // Convert screen position to world position
                const screenX = c * resolution;
                const screenY = r * resolution;
                const worldPos = this.toWorld(screenX, screenY);

                // Calculate energy at this point
                const energy = potentialField.calculateEnergy(worldPos.x, worldPos.y);

                // Map energy to color (rainbow gradient)
                const color = this.energyToColor(energy);

                this.ctx.fillStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`;
                this.ctx.fillRect(screenX, screenY, resolution, resolution);
            }
        }
    }

    /**
     * Map energy value to rainbow color
     */
    energyToColor(energy) {
        // Normalize energy to 0-1 range (assuming energy typically between 0 and 100)
        const normalized = Math.min(Math.max(energy / 50, 0), 1);

        // Rainbow gradient: Blue (low) -> Cyan -> Green -> Yellow -> Red (high)
        let r, g, b;

        if (normalized < 0.2) {
            // Blue to Cyan
            const t = normalized / 0.2;
            r = Math.floor(0 + t * 0);
            g = Math.floor(0 + t * 255);
            b = Math.floor(255 + t * 0);
        } else if (normalized < 0.4) {
            // Cyan to Green
            const t = (normalized - 0.2) / 0.2;
            r = 0;
            g = 255;
            b = Math.floor(255 + t * (-255));
        } else if (normalized < 0.6) {
            // Green to Yellow
            const t = (normalized - 0.4) / 0.2;
            r = Math.floor(0 + t * 255);
            g = 255;
            b = 0;
        } else if (normalized < 0.8) {
            // Yellow to Orange
            const t = (normalized - 0.6) / 0.2;
            r = 255;
            g = Math.floor(255 + t * (-128));
            b = 0;
        } else {
            // Orange to Red
            const t = (normalized - 0.8) / 0.2;
            r = 255;
            g = Math.floor(127 + t * 128);
            b = 0;
        }

        // Map alpha to show energy strength
        const alpha = Math.min(Math.max(0.1 + normalized * 0.7, 0.1), 0.9);

        return { r, g, b, a: alpha };
    }

    /**
     * Render constraint connections between particles
     */
    renderConstraints(constraints, particles) {
        this.ctx.strokeStyle = '#4a4a60';
        this.ctx.lineWidth = 1;

        for (const constraint of constraints) {
            // Only render if both particles are in the constraints array
            const idxA = particles.indexOf(constraint.particleA);
            const idxB = particles.indexOf(constraint.particleB);

            if (idxA !== -1 && idxB !== -1) {
                const screenA = this.toScreen(constraint.particleA.x, constraint.particleA.y);
                const screenB = this.toScreen(constraint.particleB.x, constraint.particleB.y);

                // Check if particle is selected
                const isSelectedA = constraint.particleA-proofState?.selected;
                const isSelectedB = constraint.particleB-proofState?.selected;

                this.ctx.strokeStyle = isSelectedA || isSelectedB ? '#4a90d9' : '#4a4a60';
                this.ctx.lineWidth = isSelectedA || isSelectedB ? 2 : 1;

                this.ctx.beginPath();
                this.ctx.moveTo(screenA.x, screenA.y);
                this.ctx.lineTo(screenB.x, screenB.y);
                this.ctx.stroke();
            }
        }
    }

    /**
     * Render particle with energy-based coloring
     */
    renderParticle(particle) {
        const screenPos = this.toScreen(particle.x, particle.y);
        const size = particle.radius * this.view.scale;

        // Color based on state
        let color;
        switch (particle.state) {
            case 'burst':
                color = '#27ae60'; // Green
                break;
            case 'stuck':
                color = '#e74c3c'; // Red
                break;
            default:
                // Use energy-based color
                const energyColor = this.energyToColor(particle.energy);
                color = `rgba(${energyColor.r}, ${energyColor.g}, ${energyColor.b}, ${energyColor.a})`;
        }

        // Draw particle circle
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.arc(screenPos.x, screenPos.y, size, 0, Math.PI * 2);
        this.ctx.fill();

        // Draw border
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 1 / this.view.scale;
        this.ctx.stroke();

        // Draw state indicator
        if (particle.state === 'stuck') {
            this.ctx.fillStyle = '#e74c3c';
            this.ctx.beginPath();
            this.ctx.arc(screenPos.x, screenPos.y - size * 0.7, size * 0.3, 0, Math.PI * 2);
            this.ctx.fill();
        } else if (particle.state === 'burst') {
            this.ctx.fillStyle = '#27ae60';
            this.ctx.beginPath();
            this.ctx.arc(screenPos.x, screenPos.y - size * 0.7, size * 0.3, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    /**
     * Render particle residue trail
     */
    renderResidues() {
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 1 / this.view.scale;

        for (const residue of this.particleResidues) {
            if (residue.positions.length < 2) continue;

            this.ctx.beginPath();
            this.ctx.moveTo(this.toScreen(residue.positions[0].x, residue.positions[0].y).x,
                          this.toScreen(residue.positions[0].x, residue.positions[0].y).y);

            for (let i = 1; i < residue.positions.length; i++) {
                const pos = residue.positions[i];
                const screenPos = this.toScreen(pos.x, pos.y);
                this.ctx.lineTo(screenPos.x, screenPos.y);
            }

            // Gradient opacity based on position age
            this.ctx.globalAlpha = 0.3;
            this.ctx.stroke();
            this.ctx.globalAlpha = 1;
        }
    }

    /**
     * Draw energy bar for a particle
     */
    renderEnergyBar(particle, x, y) {
        const progressBarWidth = 50;
        const progressBarHeight = 6;

        // Energy ratio (0-1)
        const energyRatio = Math.min(particle.energy / 50, 1);

        // Draw background
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(x, y, progressBarWidth, progressBarHeight);

        // Draw fill (energy-based color)
        const color = this.energyToColor(particle.energy);
        this.ctx.fillStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`;
        this.ctx.fillRect(x, y, progressBarWidth * energyRatio, progressBarHeight);

        // Draw border
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 0.5;
        this.ctx.strokeRect(x, y, progressBarWidth, progressBarHeight);
    }

    /**
     * Render energy chart (history)
     */
    renderEnergyChart(particles, x, y, width, height) {
        if (particles.length === 0) return;

        // Get average energy
        const avgEnergy = particles.reduce((sum, p) => sum + p.energy, 0) / particles.length;

        // Update chart history
        if (this.energyChartPoints.length > 100) {
            this.energyChartPoints.shift();
        }
        this.energyChartPoints.push(avgEnergy);

        // Draw chart background
        this.ctx.fillStyle = 'rgba(26, 26, 36, 0.8)';
        this.ctx.fillRect(x, y, width, height);

        // Draw grid lines
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 0.5;
        for (let i = 0; i <= 4; i++) {
            const yPos = y + (height / 4) * i;
            this.ctx.beginPath();
            this.ctx.moveTo(x, yPos);
            this.ctx.lineTo(x + width, yPos);
            this.ctx.stroke();
        }

        // Draw energy line
        if (this.energyChartPoints.length > 1) {
            this.ctx.strokeStyle = '#4a90d9';
            this.ctx.lineWidth = 1.5;

            this.ctx.beginPath();
            const step = width / (this.energyChartPoints.length - 1);

            for (let i = 0; i < this.energyChartPoints.length; i++) {
                const energy = this.energyChartPoints[i];
                const normalized = Math.min(energy / 50, 1);
                const yPos = y + height - (normalized * height);

                if (i === 0) {
                    this.ctx.moveTo(x, yPos);
                } else {
                    this.ctx.lineTo(x + i * step, yPos);
                }
            }
            this.ctx.stroke();
        }
    }

    /**
     * Render node labels
     */
    renderNodeLabels(particles, labelContainer) {
        labelContainer.innerHTML = '';

        for (const particle of particles) {
            if (!particle.proofNode) continue;

            const screenPos = this.toScreen(particle.x, particle.y);
            const label = document.createElement('div');
            label.className = 'node-label';
            label.textContent = particle.proofNode.id || 'Node';
            label.style.left = screenPos.x + 'px';
            label.style.top = screenPos.y + 'px';

            // Highlight if selected
            if (particle.selected) {
                label.classList.add('selected');
            }

            labelContainer.appendChild(label);
        }
    }

    /**
     * Clear canvas
     */
    clear() {
        this.ctx.fillStyle = '#0d0d15';
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    /**
     * Draw a grid for reference
     */
    renderGrid(viewOriginX, viewOriginY, gridSize = 50) {
        this.ctx.strokeStyle = '#2a2a35';
        this.ctx.lineWidth = 0.5;
        this.ctx.beginPath();

        const offsetX = (viewOriginX * this.view.scale) % gridSize;
        const offsetY = (viewOriginY * this.view.scale) % gridSize;

        for (let x = offsetX; x < this.width; x += gridSize) {
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
        }

        for (let y = offsetY; y < this.height; y += gridSize) {
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
        }

        this.ctx.stroke();
    }

    /**
     * Add residue for a particle
     */
    addResidue(particle) {
        const existing = this.particleResidues.find(r => r.id === particle);
        if (existing) {
            existing.positions.push({ x: particle.x, y: particle.y });
            if (existing.positions.length > 20) {
                existing.positions.shift();
            }
        } else {
            this.particleResidues.push({
                id: particle,
                positions: [{ x: particle.x, y: particle.y }]
            });
        }
    }

    /**
     * Clear all residues
     */
    clearResidues() {
        this.particleResidues = [];
    }

    /**
     * Export canvas to image
     */
    exportToImage(filename = 'proof-physics-sim.png') {
        const link = document.createElement('a');
        link.download = filename;
        link.href = this.canvas.toDataURL('image/png');
        link.click();
    }
}

// Export for use in main.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Renderer;
}
