/**
 * Profiler Module
 * Loads and manages proof data from JSON files
 */

class Profiler {
    constructor() {
        this.proofStore = {};
        this.currentProof = null;
        this.defaultProofs = {
            basic: {
                title: "√2 是无理数",
                description: "经典的反证法证明，证明根号2是无理数",
                nodes: [
                    { id: "assumption", text: "假设 √2 是有理数", position: { x: 0, y: 0 }, energy: 20 },
                    { id: "fraction", text: "√2 = a/b（a,b 互质）", position: { x: -100, y: 100 }, energy: 40 },
                    { id: "square", text: "2 = a²/b²", position: { x: -200, y: 200 }, energy: 30 },
                    { id: "a_squared", text: "a² = 2b²", position: { x: -300, y: 300 }, energy: 50 },
                    { id: "a_even", text: "a 是偶数", position: { x: -400, y: 400 }, energy: 60 },
                    { id: "a_2k", text: "设 a = 2k", position: { x: -500, y: 500 }, energy: 70 },
                    { id: "substitute", text: "代入得 4k² = 2b²", position: { x: -600, y: 600 }, energy: 50 },
                    { id: "b_squared", text: "b² = 2k²", position: { x: -700, y: 700 }, energy: 60 },
                    { id: "b_even", text: "b 也是偶数", position: { x: -800, y: 800 }, energy: 70 },
                    { id: "contradiction", text: "与 a,b 互质矛盾", position: { x: -900, y: 900 }, energy: 80 },
                    { id: "conclusion", text: "因此 √2 是无理数", position: { x: -1000, y: 1000 }, energy: 40 }
                ],
                edges: [
                    { from: "assumption", to: "fraction", type: "conclusion" },
                    { from: "fraction", to: "square", type: "conclusion" },
                    { from: "square", to: "a_squared", type: "conclusion" },
                    { from: "a_squared", to: "a_even", type: "conclusion" },
                    { from: "a_even", to: "a_2k", type: "premise" },
                    { from: "a_2k", to: "substitute", type: "conclusion" },
                    { from: "substitute", to: "b_squared", type: "conclusion" },
                    { from: "b_squared", to: "b_even", type: "conclusion" },
                    { from: "b_even", to: "contradiction", type: "conclusion" },
                    { from: "contradiction", to: "conclusion", type: "conclusion" }
                ]
            },
            induction: {
                title: "数学归纳法示例",
                description: "证明 1 + 2 + ... + n = n(n+1)/2",
                nodes: [
                    { id: "base", text: "基例: n=1 时成立", position: { x: 0, y: 0 }, energy: 30 },
                    { id: "induction_hypothesis", text: "归纳假设: n=k 时成立", position: { x: 150, y: 100 }, energy: 70 },
                    { id: "need_prove", text: "需证: n=k+1 时成立", position: { x: 300, y: 200 }, energy: 60 },
                    { id: "add_k1", text: "两边加 (k+1)", position: { x: 450, y: 300 }, energy: 50 },
                    { id: "simplify", text: "化简得 (k+1)(k+2)/2", position: { x: 600, y: 400 }, energy: 60 },
                    { id: "conclusion", text: "Q.E.D.", position: { x: 750, y: 500 }, energy: 30 }
                ],
                edges: [
                    { from: "base", to: "induction_hypothesis", type: "premise" },
                    { from: "induction_hypothesis", to: "need_prove", type: "conclusion" },
                    { from: "need_prove", to: "add_k1", type: "conclusion" },
                    { from: "add_k1", to: "simplify", type: "conclusion" },
                    { from: "simplify", to: "conclusion", type: "conclusion" }
                ]
            }
        };
    }

    /**
     * Load proof data from JSON
     */
    async loadProof(filename) {
        try {
            const response = await fetch(`proofs/${filename}`);
            if (!response.ok) {
                throw new Error(`Failed to load ${filename}`);
            }
            const data = await response.json();
            return this.parseProofData(data);
        } catch (error) {
            console.error("Error loading proof:", error);
            return null;
        }
    }

    /**
     * Parse and validate proof data
     */
    parseProofData(data) {
        if (!data.nodes || !data.edges) {
            throw new Error("Invalid proof format: missing nodes or edges");
        }

        return {
            title: data.title || "Untitled Proof",
            description: data.description || "",
            nodes: data.nodes,
            edges: data.edges
        };
    }

    /**
     * Get a proof by name
     */
    getProof(name) {
        if (this.proofStore[name]) {
            return this.proofStore[name];
        }

        if (this.defaultProofs[name]) {
            return this.defaultProofs[name];
        }

        return null;
    }

    /**
     * Create node particles from proof data
     */
    createParticlesFromProof(proofData) {
        const particles = [];
        const connections = [];

        // Create particles for each node
        proofData.nodes.forEach((node, index) => {
            const particle = new Particle(node.position.x, node.position.y, 12);
            particle.proofNode = node;
            particle.energy = node.energy || 30;
            particle.selected = false;

            // Set initial velocity based on energy
            particle.prevX = particle.x - (Math.random() - 0.5) * 5;
            particle.prevY = particle.y - (Math.random() - 0.5) * 5;

            particles.push(particle);
        });

        // Create connections based on edges
        proofData.edges.forEach(edge => {
            const fromIdx = proofData.nodes.findIndex(n => n.id === edge.from);
            const toIdx = proofData.nodes.findIndex(n => n.id === edge.to);

            if (fromIdx !== -1 && toIdx !== -1) {
                connections.push({
                    from: particles[fromIdx],
                    to: particles[toIdx],
                    type: edge.type || 'conclusion'
                });
            }
        });

        return { particles, connections };
    }

    /**
     * Load proofs from proofs directory
     */
    async scanProofsDirectory() {
        const proofFiles = ['basic.json', 'induction.json'];
        const proofs = {};

        for (const file of proofFiles) {
            try {
                const proof = await this.loadProof(file);
                if (proof) {
                    proofs[file.replace('.json', '')] = proof;
                }
            } catch (error) {
                console.warn(`Could not load proof from ${file}:`, error);
            }
        }

        return proofs;
    }

    /**
     * Get proof names
     */
    getProofNames() {
        return Object.keys(this.defaultProofs);
    }

    /**
     * Set current proof
     */
    setCurrentProof(name) {
        this.currentProof = this.getProof(name);
        return this.currentProof;
    }
}

// Export for use in main.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Profiler;
}
