
# 🧠 SYNAPSE
### Visual Logic & Automation Studio

<p align="center">
  <img src="screenshots/editor.png" alt="SYNAPSE Visual Logic Editor" width="100%">
</p>

<p align="center">
  <strong>Connect logic. Build intelligence.</strong>
</p>

<p align="center">
  <a href="https://sagnic05.github.io/SYNAPSE/">
    <img src="https://img.shields.io/badge/🚀_LIVE_DEMO-Launch_SYNAPSE-00D4FF?style=for-the-badge" alt="Live Demo">
  </a>
  <a href="https://github.com/sagnic05/SYNAPSE">
    <img src="https://img.shields.io/badge/GitHub-Source_Code-181717?style=for-the-badge&logo=github" alt="Source Code">
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white">
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black">
  <img src="https://img.shields.io/badge/Dependencies-Zero-00C853?style=flat-square">
  <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square">
</p>

---

## 🌐 Live Experience

### [🚀 Launch SYNAPSE Studio](https://sagnic05.github.io/SYNAPSE/)

Build, connect, execute and experiment with visual logic directly inside your browser.

No installation. No backend. No framework. No build process.

---

## 🧩 About SYNAPSE

**SYNAPSE** is a browser-based visual programming and automation studio that transforms programming logic into interactive, connected node graphs.

Instead of writing traditional code, users can construct computational workflows by dragging nodes onto a canvas, connecting typed ports and executing the resulting graph.

The project combines visual programming, graph algorithms, real-time execution, interactive editing and modern frontend engineering.

### Core Philosophy

> Programming logic should be visible, interactive and accessible.

---

## ✨ Key Features

- 🧠 Visual node-based programming
- 🔗 Interactive typed-port connections
- ⚡ Real-time graph execution
- ⏯️ Run, pause, resume, step and stop controls
- 🎨 Interactive canvas workspace
- 📚 Categorized node library
- 🧩 Ten prebuilt workflow templates
- 🔍 Command palette
- ↩️ Undo and redo
- 📋 Copy, paste and duplicate
- 💾 Automatic local saving
- 📦 JSON workflow import and export
- 🖼️ SVG and PNG export
- 📊 Runtime output and visualization
- 📱 Responsive mobile workspace
- 🔒 No arbitrary user-code execution
- 🚀 Zero external dependencies

---

## 📸 Studio Preview

### Visual Logic Editor

![SYNAPSE Editor](screenshots/editor.png)

### Studio Interface

| Cinematic Intro | Template Gallery |
|:---:|:---:|
| ![Intro](screenshots/intro.png) | ![Templates](screenshots/templates.png) |

### Mobile Experience

<p align="center">
  <img src="screenshots/mobile.png" alt="Mobile interface" width="260">
</p>

---

## 🏗️ How It Works

```mermaid
flowchart LR
    A[Node Library] --> B[Visual Canvas]
    B --> C[Port Connections]
    C --> D[Graph Validation]
    D --> E[Execution Engine]
    E --> F[Runtime Outputs]
    B --> G[Local Storage]
    B --> H[Export System]
```

1. Select a node from the library.
2. Place it onto the workspace.
3. Connect compatible input and output ports.
4. Configure node parameters.
5. Execute the graph.
6. Inspect the results.
7. Save or export the workflow.

---

## 🧠 Node Library

SYNAPSE includes a versatile collection of computational and utility nodes.

| Category | Available Nodes |
|---|---|
| 📥 Input | Number, Text, Boolean, Slider, Array, Random, Timer, Date and Time |
| ➗ Math | Addition, Subtraction, Multiplication, Division, Modulo, Power, Square Root, Min, Max, Round, Clamp |
| 🧠 Logic | AND, OR, NOT, XOR, Greater Than, Less Than, Equal, IF, Switch, Boolean Converter |
| 📝 Text | Concatenate, Uppercase, Lowercase, Length, Split, Replace, Template String |
| 📊 Data | Array Length, Sum, Filter, Map, Sort, Object Property, JSON Parse, JSON Stringify |
| 📤 Output | Display Value, Text, Number, Status, Chart, Console |
| 🛠️ Utility | Delay, Counter, Toggle, Merge, Relay |

---

## 🧪 Workflow Templates

Start experimenting immediately with ten prebuilt workflows.

| Template | Purpose |
|---|---|
| 🧮 Smart Calculator | Mathematical operations |
| 🌡️ Temperature Converter | Unit conversion |
| 🎓 Grade Classification | Conditional decision-making |
| 💰 Expense Calculator | Financial calculations |
| ❤️ BMI Calculator | Formula-based computation |
| 🎲 Random Decision Generator | Randomized decisions |
| 📝 Text Processing Pipeline | String transformation |
| 📊 Data Sorting Pipeline | Array processing |
| ⏱️ Timer and Counter | Stateful execution |
| 📡 Interactive Signal Dashboard | Live signal visualization |

---

## ⚙️ Technical Architecture

```text
SYNAPSE/
│
├── index.html
├── screenshots/
│   ├── editor.png
│   ├── intro.png
│   ├── templates.png
│   └── mobile.png
│
├── js/
│   ├── app.js
│   ├── graph/
│   ├── nodes/
│   ├── execution/
│   ├── engine/
│   ├── connections/
│   ├── editor/
│   ├── storage/
│   ├── templates/
│   └── ui/
│
├── tests/
├── package.json
├── LICENSE
└── README.md
```

### Architecture Breakdown

| Module | Responsibility |
|---|---|
| `graph/` | Graph model, validation, cycle detection and topological sorting |
| `nodes/` | Node definitions and port configurations |
| `execution/` | Node operations and runtime values |
| `engine/` | Execution scheduling and playback controls |
| `connections/` | SVG wires and port geometry |
| `editor/` | Canvas interaction, history and clipboard |
| `storage/` | Persistence, import and export |
| `templates/` | Prebuilt workflows |
| `ui/` | Inspector, library, dialogs and command palette |

The core computational modules are separated from the DOM, enabling independent testing.

---

## 🛠️ Technology Stack

<p align="center">
  <img src="https://skillicons.dev/icons?i=html,css,js,nodejs,git,github,vscode&theme=dark" alt="Technology Stack">
</p>

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Interface and visual styling |
| JavaScript ES Modules | Application logic |
| SVG | Node connections and graphics |
| LocalStorage | Workspace persistence |
| Node.js | Core testing |
| Playwright | Browser testing |
| GitHub Pages | Live hosting |

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + K` | Open command palette |
| `Delete / Backspace` | Delete selection |
| `Ctrl + Z` | Undo |
| `Ctrl + Y` | Redo |
| `Ctrl + Shift + Z` | Redo |
| `Ctrl + C` | Copy |
| `Ctrl + V` | Paste |
| `Ctrl + D` | Duplicate |
| `Ctrl + A` | Select all |
| `Ctrl + S` | Save workspace |
| `Space + Drag` | Pan canvas |
| `Middle Mouse + Drag` | Pan canvas |
| `Mouse Wheel` | Zoom |
| `Shift + Wheel` | Horizontal scrolling |
| `Arrow Keys` | Nudge selection |
| `F` | Fit workspace |
| `Escape` | Cancel |
| `?` | Shortcut guide |

> On macOS, use Cmd instead of Ctrl.

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/sagnic05/SYNAPSE.git
```

### 2. Enter the Project Directory

```bash
cd SYNAPSE
```

### 3. Start the Local Server

**Windows**

```powershell
py -m http.server 8000
```

**Linux / macOS**

```bash
python3 -m http.server 8000
```

### 4. Open the Application

[http://localhost:8000](http://localhost:8000)

> A local server is required because JavaScript ES modules do not load directly through the file:// protocol.

---

## 🎮 Editor Controls

- Click or drag a node from the library to add it.
- Connect output ports to compatible input ports.
- Select wires to inspect or remove connections.
- Drag connected inputs to rewire them.
- Use execution controls to inspect graph behavior.
- Adjust execution speed through settings.
- Export workflows as JSON for portable backups.

### Port Indicators

- **Solid rings:** Required inputs.
- **Dashed rings:** Optional inputs.

Counter and Toggle nodes retain state between executions until reset.

---

## 🧪 Testing

### Core Engine Tests

```bash
npm test
```

Requires Node.js 20 or newer. No package installation is required.

### Browser Tests

```bash
python3 tests/e2e.py
```

Requires Python Playwright and Chromium.

### Release Test Results

| Test Suite | Passed | Status |
|---|---:|---|
| Node.js Core Tests | 77/77 | ✅ |
| Browser Checks | 83/83 | ✅ |
| Total | 160/160 | ✅ |

*Results recorded during the previous release validation using headless Chromium, desktop and emulated mobile environments.*

---

## 🔐 Safety & Validation

- No `eval()` execution.
- No arbitrary user-written code execution.
- Content Security Policy restrictions.
- Imported workflow validation.
- Maximum import size of 2 MB.
- Maximum graph size of 500 nodes.
- Typed-port compatibility checks.
- Cycle detection.

---

## 📋 Current Limitations

- Chromium is the tested browser environment.
- Firefox, Safari and physical mobile devices require further validation.
- Desktop provides the primary editing experience.
- Large mobile graphs may require pinch-to-zoom.
- Workflows must be acyclic.
- LocalStorage data can be lost when browser site data is cleared.

---

## 🌍 Deployment

SYNAPSE is deployed using GitHub Pages.

### Deploy Your Own Version

1. Fork this repository.
2. Open repository settings.
3. Navigate to **Pages**.
4. Select **Deploy from a branch**.
5. Choose `main` and `/root`.
6. Save the configuration.

### Official Deployment

**[https://sagnic05.github.io/SYNAPSE/](https://sagnic05.github.io/SYNAPSE/)**

---

## 💡 Engineering Highlights

- Directed acyclic graph processing
- Topological execution ordering
- Typed connection validation
- Modular execution architecture
- DOM-independent computational engine
- SVG-based connection rendering
- Stateful node operations
- Browser-side persistence
- Responsive canvas interaction
- Dependency-free deployment

---

## 🔮 Future Possibilities

- [ ] Collaborative graph editing
- [ ] Custom node creation
- [ ] Advanced debugging tools
- [ ] Nested workflow graphs
- [ ] Extended mathematical operations
- [ ] Workflow sharing system
- [ ] Progressive Web App support
- [ ] Expanded browser compatibility

---

## 👨‍💻 Developer

<p align="center">
  <img src="https://github.com/sagnic05.png" width="100" style="border-radius:50%" alt="Developer">
</p>

<h3 align="center">Sagnic Bhattacharyya</h3>

<p align="center">
  B.Tech CSE | Software Developer | Creative Frontend Engineer
</p>

<p align="center">
  <a href="https://github.com/sagnic05">
    <img src="https://img.shields.io/badge/GitHub-sagnic05-181717?style=for-the-badge&logo=github">
  </a>
  <a href="https://sagnic05.github.io/sagnic_portfolio2.0/">
    <img src="https://img.shields.io/badge/Portfolio-Visit-00D4FF?style=for-the-badge&logo=googlechrome&logoColor=white">
  </a>
  <a href="https://leetcode.com/u/Sagnic05/">
    <img src="https://img.shields.io/badge/LeetCode-Sagnic05-FFA116?style=for-the-badge&logo=leetcode&logoColor=black">
  </a>
</p>

---

## 📜 License

This project is licensed under the MIT License.

See the [LICENSE](LICENSE) file for details.

---

## ⭐ Support

If you find SYNAPSE interesting, consider giving this repository a star.

<p align="center">
  <a href="https://github.com/sagnic05/SYNAPSE">
    <img src="https://img.shields.io/github/stars/sagnic05/SYNAPSE?style=for-the-badge&color=yellow" alt="GitHub Stars">
  </a>
  <a href="https://github.com/sagnic05/SYNAPSE/fork">
    <img src="https://img.shields.io/github/forks/sagnic05/SYNAPSE?style=for-the-badge&color=blue" alt="GitHub Forks">
  </a>
</p>

---

<p align="center">
  <strong>🧠 SYNAPSE</strong><br>
  <em>Connect logic. Build intelligence.</em>
</p>

<p align="center">
  Made with passion by <a href="https://github.com/sagnic05">Sagnic Bhattacharyya</a>
</p>
