# ORBIT-LINK V3 🛰

**An Interactive Satellite Communication Network Optimizer & Prim's Algorithm Game**
*A Design and Analysis of Algorithms (DAA) Academic Project*

---

> **Sophisticated underneath, simple, colourful and intuitive on the surface.**

## 🌟 Project Overview

**ORBIT-LINK V3** transforms Prim's Minimum Spanning Tree (MST) Algorithm demonstration into an **interactive algorithm game**. Instead of merely watching passive animations, the user acts as a Satellite Network Controller making real-time greedy decisions to establish an optimal inter-satellite communication backbone.

---

## 🎮 Interactive Gameplay: Manual Decision Mode

### 1. Mission Progression
- **Mission 01 — Establish Constellation Network:** Connect all 8 operational satellites at minimum total communication cost.
- **Mission 02 — Link Failure Recovery:** Communication link `S1 — S2` is severed! Re-optimize the network around the break.
- **Mission 03 — Satellite Power Failure:** Satellite `S4` goes offline! Rebuild the optimal tree connecting the remaining 7 active satellites.

### 2. Algorithmic Decision-Making & Immediate Feedback
- At each step, eligible candidate communication links crossing the current MST cut are highlighted in **Gold** both on the SVG space viewport and as clickable decision cards.
- The user can click a candidate link directly on the canvas or from the decision panel:
  - **✓ Correct Choice (Minimum Cost Candidate):** The link joins the MST, glows in solid **Emerald Green**, updates Visited/Key/Parent state, and explains the algorithmic cut property rationale.
  - **✗ Sub-Optimal Choice:** Displays friendly educational feedback explaining why Prim's algorithm selects the lower-cost crossing edge. Does not punish or fail the mission.
- **Auto-Play Mode:** Toggleable at any time for automated demonstration with speed control and step scrubber.

---

## 🎨 V3 Visual Language & Colour System

- **Hero Space Canvas (68% width):** Scalable, high-contrast SVG showing Earth, orbital rings, enlarged spacecraft glyphs with solar arrays, and animated data packet flows.
- **Strict Semantic Colour System:**
  - `Cyan / Blue`: Active satellites & available communication links.
  - `Gold / Yellow`: Current algorithm focus, candidate edges crossing the cut.
  - `Emerald Green`: Verified Minimum Spanning Tree branches & correct decisions.
  - `Crimson Red`: Failed/offline satellites & severed links.
  - `Purple`: Designated starting satellite.
- **Interactive Hover Tooltips:** Instant telemetry info on satellites and communication links without screen clutter.

---

## 📊 Default Deterministic Constellation

- **8 Satellites ($V = 8$):** `S1` through `S8`
- **14 Candidate Links ($E = 14$)**
- **Verified Minimum Spanning Tree ($E_{MST} = 7$):**
  1. `S1 ⟷ S2` (15)
  2. `S3 ⟷ S4` (18)
  3. `S2 ⟷ S4` (20)
  4. `S7 ⟷ S8` (22)
  5. `S5 ⟷ S6` (28)
  6. `S3 ⟷ S5` (30)
  7. `S5 ⟷ S7` (40)
- **Total Minimum Cost:** **`173`**

---

## 🔬 Algorithm Lab Mode

The academic companion to Mission Control:
- Live `Key[v]`, `Parent[v]`, `Visited[v]` state tracking table.
- Line-by-line executing pseudocode tracker with active line highlight.
- Time Complexity: $\mathcal{O}(V^2)$, Space Complexity: $\mathcal{O}(V^2)$ (Adjacency Matrix / Array Key Search implementation).

---

## 🧪 Automated Verification Suite

Run all automated tests via Node.js:

```bash
node test/test_prims.js
```

**Result:** `365 / 365 ASSERTIONS PASSED (100% SUCCESS)`

---

## 💻 How to Run

Simply open **`index.html`** in any modern web browser. No servers or build tools required.

---

## 📂 Project Architecture

```
Orbit-link/
├── index.html               # Semantic HTML shell with Mission Control & Lab views
├── README.md                # Project documentation & DAA viva reference
├── css/
│   ├── main.css             # Base theme, typography, header, control deck
│   ├── mission-control.css  # Mission Control view, interactive decision cards
│   ├── algorithm-lab.css    # Algorithm Lab view, state table, pseudocode
│   └── components.css       # Modals, tooltips, buttons
├── js/
│   ├── graph.js             # Graph data model & deterministic scenario
│   ├── prims.js             # Explicit Prim's algorithm step recording engine
│   ├── visualizer.js        # Responsive SVG constellation renderer with interactions
│   ├── events.js            # Mission progression controller (Missions 1, 2, 3)
│   └── app.js               # Application coordinator & interactive game engine
└── test/
    └── test_prims.js        # 365 automated verification assertions
```
