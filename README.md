 <div align="center">

# STRATA

### The Intelligence Layer for Software.

**Understand your codebase. Visualize its architecture. Investigate its risks.**

[![Node.js](https://img.shields.io/badge/Node.js-22.5%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![SQLite](https://img.shields.io/badge/Database-SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://sqlite.org/)
[![JavaScript](https://img.shields.io/badge/Language-JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![License](https://img.shields.io/badge/License-MIT-8A63D2?style=for-the-badge)](LICENSE)

[**Explore the Live App**](https://strata-psi-azure.vercel.app) · [**View Source Code**](https://github.com/Yaman-Dahal/strata)

</div>

---


## Overview

Modern software projects grow quickly. As codebases become larger, understanding their internal architecture becomes increasingly difficult.

Dependencies become interconnected. Circular relationships emerge. Important modules accumulate responsibility. A small change in one file can affect multiple parts of an application.

**STRATA** is a local-first codebase intelligence platform designed to make these relationships visible.

It scans source code, builds dependency graphs, analyzes architectural metrics, detects circular dependencies, simulates potential change impact, and identifies suspicious security patterns.

Instead of treating a codebase as a collection of files, STRATA helps developers understand it as an interconnected system.

## What STRATA Does

| Capability | Description |
|---|---|
| Architecture Mapping | Visualizes relationships between files and modules. |
| Dependency Intelligence | Analyzes incoming and outgoing dependencies. |
| Circular Dependency Detection | Identifies strongly connected components using Tarjan's algorithm. |
| Blast Radius Simulation | Uses BFS to explore the potential impact of changing a module. |
| Architectural Metrics | Calculates PageRank gravity, coupling, instability, and complexity metrics. |
| Static Security Analysis | Identifies suspicious code patterns and potential vulnerabilities. |
| Secret Detection | Uses pattern matching and Shannon entropy to identify possible exposed credentials. |
| Architecture Drift | Compares snapshots to identify changes in project structure and health. |
| Interactive Exploration | Provides topology visualization, treemaps, dependency matrices, and module inspection. |

---

## Core Features

### 01. Interactive Architecture Topology

Explore the internal structure of a codebase through an interactive dependency graph.

- Force-directed layout
- Layered hierarchical layout
- Radial layout
- Interactive node dragging
- Pan and zoom
- Dependency highlighting
- Circular dependency halos
- Hover spotlight
- SVG graph export

The topology canvas helps developers understand how individual modules connect to the wider system.

### 02. Graph Intelligence Engine

STRATA applies established graph algorithms and architectural metrics to analyze software dependencies.

**Tarjan's Strongly Connected Components**

Identifies groups of modules that are mutually reachable, helping expose circular dependency structures.

**PageRank Architectural Gravity**

Measures the relative influence of modules within the dependency network, helping identify highly connected architectural components.

**Afferent and Efferent Coupling**

- Afferent Coupling (`Ca`): Incoming dependencies.
- Efferent Coupling (`Ce`): Outgoing dependencies.

**Instability Metric**

Uses coupling relationships to help assess a module's architectural stability.

### 03. Blast Radius Simulator

Understand the potential impact of changing a module before making the change.

STRATA uses Breadth-First Search (BFS) to traverse dependency relationships and identify reachable affected modules.

The simulator provides:

- Selected module analysis
- Transitive dependency exploration
- Hop-by-hop propagation
- Impacted module visualization
- Reach percentage
- Impacted lines of code


The result is an interactive representation of potential change impact across a codebase.

### 04. Static Security Intelligence

STRATA includes a static security analysis engine designed to identify suspicious source-code patterns.

Detection categories include:

- Hardcoded provider tokens
- High-entropy credential assignments
- Unsafe `eval` usage
- Shell command execution sinks
- DOM-based XSS patterns
- Weak hash usage
- SQL string interpolation

**Shannon Entropy Analysis**

STRATA uses Shannon entropy as one signal for identifying potentially sensitive high-entropy strings.

Security findings can be investigated through a persistent triage workflow:

`Open → Acknowledged → Resolved`

Findings are fingerprinted and stored in SQLite to support review across rescans.

> Static analysis identifies potential risks. Findings require manual review and do not guarantee that an application is vulnerable or secure.

### 05. Hotspot Treemap

Identify modules that deserve architectural attention.

The treemap supports proportional visualization based on:

- Lines of Code
- Cyclomatic Complexity
- Architectural Gravity

Risk and circular dependency information help developers investigate complex areas of a project.

### 06. Dependency Structure Matrix

The Dependency Structure Matrix (DSM) provides a matrix-based view of module relationships.

It helps reveal:

- Incoming and outgoing relationships
- Mutual dependencies
- Circular structures
- Coupling patterns

### 07. Snapshot Drift Analysis

Architecture changes over time.

STRATA stores point-in-time analysis snapshots and allows developers to compare them.

Compare changes in:

- Architectural health
- Complexity
- Dependency edges
- Added and removed modules
- Security findings
- Resolved alerts

This makes it possible to investigate how a codebase evolves between scans.

### 08. Module Inspector

Inspect individual modules without leaving the workspace.

Explore:

- Source code
- Extracted functions and classes
- Incoming dependencies
- Outgoing dependencies
- Related security findings
- Persistent architectural notes

The source viewer includes path safeguards to prevent arbitrary file access.

### 09. Command Palette

Use the keyboard-driven command palette to navigate the workspace.

Press:

`Ctrl + K` or `⌘ + K`

Jump between modules, symbols, findings, views, and export actions.

### 10. Live Analysis Telemetry

STRATA uses Server-Sent Events (SSE) to communicate analysis progress to the frontend.

The workspace can display live progress during directory scanning and static analysis.

---


## How It Works

STRATA combines source scanning, lexical analysis, graph algorithms, static security checks, and local persistence.

```mermaid
flowchart TD
    A["Select Local Codebase"] --> B["Safe Directory Scanner"]
    B --> C["Multi-Language Lexer"]
    C --> D["Dependency Extraction"]
    C --> E["Complexity Analysis"]
    C --> F["Static Security Analysis"]
    D --> G["Graph Intelligence Engine"]
    G --> H["Tarjan SCC"]
    G --> I["PageRank & Coupling"]
    G --> J["BFS Blast Radius"]
    E --> K["Architecture Metrics"]
    F --> L["Security Findings"]
    H --> M["SQLite Storage"]
    I --> M
    J --> M
    K --> M
    L --> M
    M --> N["Interactive STRATA Workspace"]
```


### Processing Pipeline

1. **Scan:** Safely crawls the selected project directory.
2. **Lex:** Tokenizes supported source files while accounting for comments and string literals.
3. **Analyze:** Extracts dependencies, symbols, complexity metrics, and potential security findings.
4. **Build:** Constructs a graph representing module relationships.
5. **Compute:** Runs graph algorithms and architectural calculations.
6. **Persist:** Stores workspace data, snapshots, notes, and security triage in SQLite.
7. **Visualize:** Presents the results through interactive analysis views.

---

## Supported Languages

STRATA currently includes lexical analysis and source extraction support for:

| Language / Format | Support |
|---|---|
| JavaScript | Yes |
| TypeScript | Yes |
| PHP | Yes |
| Python | Yes |
| CSS | Yes |
| HTML | Yes |

Language support is based on STRATA's current lexer and extraction capabilities. It should not be interpreted as full compiler-level semantic analysis.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Backend | Native Node.js HTTP server |
| Frontend | HTML, CSS, JavaScript |
| Visualization | HTML5 Canvas 2D, SVG |
| Database | SQLite |
| Database API | `node:sqlite` |
| Persistence | SQLite Write-Ahead Logging (WAL) |
| Graph Algorithms | Tarjan SCC, PageRank, BFS |
| Communication | REST JSON, Server-Sent Events |
| Testing | Native Node.js test runner |

STRATA uses native Node.js capabilities for its core server, scanning, graph analysis, database, and testing workflows. The package also declares Vercel Speed Insights as a dependency.

---

## Getting Started

### Requirements

- Node.js `22.5.0` or newer.
- A modern web browser.
- Git.

Node.js 24 or newer is recommended.

### Installation

Clone the repository:

```bash
git clone https://github.com/Yaman-Dahal/strata.git
```

Move into the project:

```bash
cd strata
```

Install the declared dependencies:

```bash
npm install
```

### Configuration

Create your local environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Available configuration:

| Variable | Default | Description |
|---|---|---|
| `STRATA_PORT` | `4310` | HTTP server port |
| `STRATA_HOST` | `127.0.0.1` | Server bind address |
| `STRATA_DB_PATH` | `./data/strata.db` | SQLite database location |
| `STRATA_MAX_FILES` | `2500` | Maximum scanned files |
| `STRATA_MAX_FILE_SIZE_KB` | `512` | Maximum file size |
| `STRATA_ALLOWED_ROOTS` | Empty | Optional allowed scan directories |
| `STRATA_LOG_LEVEL` | `info` | Logging verbosity |

### Run STRATA

Start the application:

```bash
npm start
```

For development with automatic restart:

```bash
npm run dev
```

Open your browser:

```text
http://127.0.0.1:4310
```

On first launch, STRATA seeds two sample workspaces:

- Sentinel Payments Engine
- Nexus PHP Core

Explore the sample architectures or select **Scan Directory** to analyze a local codebase.

---

## Testing

Run the automated test suite:

```bash
npm test
```

The native Node.js test runner covers areas including:

- Lexical analysis and dependency extraction
- Circular dependency detection
- Graph metrics and coupling
- BFS blast-radius calculations
- Shannon entropy and security detection
- Input validation and filesystem path safeguards
- HTTP, SQLite persistence, snapshot comparison, and export workflows

---

## Project Structure

```text
strata/
│
├── .env.example
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── package.json
│
├── samples/
│   ├── sentinel-payments/
│   └── nexus-php-core/
│
├── src/
│   ├── config.js
│   ├── server.js
│   │
│   ├── db/
│   │   ├── database.js
│   │   └── repository.js
│   │
│   ├── engine/
│   │   ├── scanner.js
│   │   ├── lexer.js
│   │   ├── metrics.js
│   │   ├── security.js
│   │   ├── graph.js
│   │   ├── diff.js
│   │   └── exporter.js
│   │
│   └── utils/
│       ├── logger.js
│       └── validation.js
│
├── public/
│   ├── index.html
│   ├── styles/
│   │   └── strata.css
│   └── js/
│
└── tests/
```

---

## Design Philosophy

STRATA is built around a few engineering principles:

- **Local-first:** Analyze source code on the machine running STRATA.
- **Clarity:** Turn complex dependency relationships into understandable visual models.
- **Practical analysis:** Combine architecture metrics, graph theory, and static security checks.
- **Persistence:** Preserve snapshots, notes, and security triage between sessions.
- **Modularity:** Keep scanning, analysis, graph computation, persistence, and visualization separated.
- **Safety:** Apply filesystem and input validation throughout the analysis workflow.

---

## Roadmap

Potential future directions:

- [ ] Deeper AST-based analysis.
- [ ] Additional language support, including Go, Rust, and Java.
- [ ] Git history-based architecture evolution.
- [ ] SARIF security report export.
- [ ] Custom security rule packs.
- [ ] Headless CLI analysis.
- [ ] CI integration for architecture checks.
- [ ] More advanced dependency visualization.

---

## Contributing

Contributions, suggestions, and bug reports are welcome.

Before submitting changes, read [CONTRIBUTING.md](CONTRIBUTING.md).

Run the test suite before opening a pull request:

```bash
npm test
```

---


## License

STRATA is released under the [MIT License](LICENSE).

---


<div align="center">

### STRATA

**See the hidden structure. Understand the impact.**

Built to make software architecture easier to explore and understand.

[GitHub Repository](https://github.com/Yaman-Dahal/strata) · [Live Application](https://strata-psi-azure.vercel.app)

</div>
