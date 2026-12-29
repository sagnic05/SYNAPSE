# SYNAPSE: Visual Logic & Automation Studio

**Connect logic. Build intelligence.**

A browser-based visual programming editor. Drag nodes onto a canvas, wire typed ports together and run the graph. Plain HTML, CSS and JavaScript modules, with no framework, build step, backend or dependencies.

![Editor](screenshots/editor.png)

| Intro | Template gallery | Mobile |
|---|---|---|
| ![Intro](screenshots/intro.png) | ![Templates](screenshots/templates.png) | <img src="screenshots/mobile.png" width="220" alt="Mobile"> |

## Run locally

ES modules do not load from `file://`, so serve the folder:

```bash
cd SYNAPSE
python3 -m http.server 8000      # Windows: py -m http.server 8000
```

Open <http://localhost:8000>. `npx serve` also works.

## Deploy to GitHub Pages

1. Create a repository and push the **contents** of this folder to the `main` branch:
   ```bash
   git init && git add . && git commit -m "SYNAPSE"
   git branch -M main
   git remote add origin https://github.com/<you>/synapse.git
   git push -u origin main
   ```
2. In the repository: **Settings → Pages → Deploy from a branch → main / (root)**.
3. The site appears at `https://<you>.github.io/synapse/`. All paths are relative, so any repository name works.

## Using the editor

- Add a node by clicking or dragging it from the library, or with `Ctrl+K`.
- Drag from an output port to an input port, or select one port and then the other.
- Drag a connected input away to move or remove its wire. Click a wire to inspect or delete it.
- **Run**, **Pause**/**Resume**, **Step** and **Stop** control execution. Settings changes the visual pace per node.
- Solid port rings are required inputs; dashed rings are optional.
- Counter and Toggle keep their state between runs. Use **Reset state** to clear it.
- Work autosaves to this browser. Use **Export → JSON** for a backup you can move.

## Keyboard shortcuts

| Keys | Action |
|---|---|
| Ctrl+K | Command palette |
| Delete / Backspace | Remove selected |
| Ctrl+Z, Ctrl+Y / Ctrl+Shift+Z | Undo, redo |
| Ctrl+C, Ctrl+V, Ctrl+D | Copy, paste, duplicate |
| Ctrl+A | Select all |
| Ctrl+S | Save |
| Space + drag, middle drag | Pan |
| Wheel / pinch, Shift+wheel | Zoom, scroll sideways |
| Arrow keys | Nudge selection |
| F | Fit workspace |
| Escape | Cancel |
| ? | Shortcut guide |

Use Cmd instead of Ctrl on macOS.

## Node library

| Category | Nodes |
|---|---|
| Input | Number Input, Text Input, Boolean Input, Slider Input, Array Input, Random Number, Timer, Date and Time |
| Math | Addition, Subtraction, Multiplication, Division, Modulo, Power, Square Root, Minimum, Maximum, Round, Clamp |
| Logic | AND, OR, NOT, XOR, Greater Than, Less Than, Equal, Conditional IF, Switch, Boolean Converter |
| Text | Concatenate, Uppercase, Lowercase, Text Length, Split, Replace, Template String |
| Data | Array Length, Array Sum, Array Filter, Array Map, Array Sort, Object Property, JSON Parse, JSON Stringify |
| Output | Display Value, Text Output, Number Output, Status Indicator, Chart Output, Console Output |
| Utility | Delay, Counter, Toggle, Merge, Relay |

## Templates

Smart Calculator, Temperature Converter, Grade Classification, Expense Calculator, BMI Calculator, Random Decision Generator, Text Processing Pipeline, Data Sorting Pipeline, Timer and Counter, Interactive Signal Dashboard.

## Architecture

```
js/
  app.js          controller connecting engine and views
  graph/          graph model, cycle checks, topological sort, layout, validation
  nodes/          node definitions (ports, configuration)
  execution/      node operations and runtime values
  engine/         scheduler: run, pause, step, stop
  connections/    port geometry and SVG wires
  editor/         node view, viewport, pointer and keyboard input, history, clipboard
  storage/        localStorage, import validation, SVG/PNG export
  templates/      the ten workflows
  ui/             library, inspector, console, dialogs, palette, intro
```

`graph/`, `nodes/`, `execution/` and `engine/` never touch the DOM, so they are tested in Node.

To add a node, declare it in `js/nodes/<category>.js` and add a function with the same key in `js/execution/ops/<category>.js`.

## Tests

```bash
npm test                 # graph and engine tests (Node 20+, no packages to install)
python3 tests/e2e.py     # browser tests; needs Python Playwright and Chromium
```

Last run before release: 77/77 Node tests and 83/83 browser checks passed (headless Chromium, desktop and emulated phone). The browser tests also regenerate the screenshots.

## Safety

No `eval`, no user code. A Content Security Policy blocks inline and remote scripts. Imported JSON is checked against the node definitions before loading (2 MB and 500 node limits).

## Limitations

- Tested in Chromium only. Firefox, Safari and real phones have not been tested.
- Desktop is the main editing experience. On phones, large graphs open zoomed out; pinch to zoom in.
- Wires are selected by pointer or touch. Keyboard users can rewire by connecting another source to the input.
- Data lives in `localStorage` (about 5 MB per site), and clearing site data removes it.
- Loops are not supported: graphs must be acyclic.

## License

MIT, see [LICENSE](LICENSE).
