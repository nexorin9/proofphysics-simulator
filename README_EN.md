# ProofPhysics Simulator

An explanation of why mathematical proofs feel difficult using physics simulations. Modeling proof steps as particle motion on a potential energy surface, where complex proofs correspond to high-barrier potential energy landscapes.

## Introduction

ProofPhysics Simulator is an innovative visualization tool that transforms abstract mathematical proof processes into intuitive physical simulations:

- **Particles** represent individual steps in the proof construction process
- **Potential energy surfaces** represent the difficulty distribution of proofs (high barriers = hard-to-understand steps)
- **Particle motion** simulates the reasoning process of proofs (from simple to complex)

With this tool, you can:
- Visualize the logical structure of proofs
- Understand which steps are typically considered more difficult
- Explore different proof strategies
- Observe how "reasoning trajectories" unfold across the difficulty landscape

## Tech Stack

- **HTML5 Canvas**: For high-performance particle rendering
- **Vanilla JavaScript**: Pure JS implementation, no dependencies
- **Verlet Integration**: Numerical method for physics simulation
- **Responsive Design**: Supports desktop and mobile devices

## Quick Start

1. Download this project to your local machine
2. Open the `index.html` file (in your browser)
3. Observe particle motion on the potential energy surface
4. Try dragging nodes or adjusting parameters
5. Click "Autoplay" to watch the complete proof process

## Usage Guide

### Basic Operations

- **Autoplay**: Start/pause the simulation
- **Drag nodes**: Rearrange proof steps
- **Mouse wheel**: Zoom the view
- **Drag background**: Pan the canvas
- **Hint Mode**: Temporarily reduce node difficulty to aid understanding

### Common Proof Examples

Currently includes the following proof examples:

- `basic.json`: The classic proof that √2 is irrational
- `induction.json`: Mathematical induction example
- `algorithm.json`: Algorithm correctness proof

You can also create your own proof JSON files and add them to the `proofs/` directory.

## File Structure

```
proof-physics-simulator/
├── index.html          # Main page
├── css/
│   └── style.css       # Stylesheet
├── js/
│   ├── main.js         # Main program entry
│   ├── physics.js      # Physics engine (particles, constraints, potential energy)
│   ├── renderer.js     # Rendering system
│   └── profiler.js     # Proof data loader
├── proofs/             # Proof example JSON files
│   ├── basic.json
│   ├── induction.json
│   └── algorithm.json
└── data/               # User data (optional)
```

## Physics Metaphor Explanation

| Concept | Physical Correspondence |
|---------|------------------------|
| Proof step | Particle |
| Proof difficulty | Potential energy height |
| Logical dependency | Elastic connections |
| Reasoning process | Particle motion trajectory |
| High barrier | Hard-to-cross reasoning leap |
| Local minimum | Proof point where you easily get stuck |

## Development

This is a zero-dependency pure front-end project that runs in any modern browser.

## License

MIT License

---

## Support the Author

If you find this project helpful, welcome to support me with a donation!

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Coin | Address |
|------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
