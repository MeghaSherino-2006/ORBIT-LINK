/**
 * ORBIT-LINK V3: Main Application Coordinator & Interactive Game Engine
 * 
 * Manages the interactive Prim's algorithm gameplay, manual vs auto mode,
 * mission progression, real-time cut candidate decision verification,
 * dynamic feedback, hover tooltips, and Algorithm Lab inspection.
 */

class OrbitLinkApp {
    constructor() {
        this.graph = GraphScenarios.createDefaultScenario();
        this.startNodeId = "S1";
        this.algorithmResult = null;
        this.currentStepIndex = 0;
        this.playMode = "manual"; // "manual" | "auto"
        this.isPlaying = false;
        this.playTimer = null;
        this.stepDelayMs = 1200;
        this.speedMultiplier = 1.0;
        this.currentMode = "mission-control"; // "mission-control" | "algorithm-lab"
        this.currentMissionNumber = 1;

        // Subsystems
        this.events = new MissionEventsController(this);
        this.visualizer = null;
        this.feedbackState = {
            visible: false,
            isSuccess: true,
            title: "",
            message: ""
        };
    }

    /**
     * Bootstrap the application on DOM ready
     */
    init() {
        const svgEl = document.getElementById("constellation-svg");
        this.visualizer = new ConstellationVisualizer(svgEl, {
            showCostLabels: true,
            showKeyTags: false,
            onNodeClick: (nodeId) => this.onSatelliteClicked(nodeId),
            onLinkClick: (edgeId) => this.onLinkClick(edgeId),
            onNodeHover: (nodeId, e) => this.showNodeTooltip(nodeId, e),
            onLinkHover: (edgeId, e) => this.showLinkTooltip(edgeId, e),
            onHoverLeave: () => this.hideTooltip()
        });

        this.bindUIEvents();
        this.populateStartSatelliteDropdown();
        this.visualizer.setGraph(this.graph);
        this.renderPseudocode();
        this.recomputeAlgorithm();
        this.setMission(1);
    }

    /**
     * Recompute Prim's timeline and refresh visualizer
     */
    recomputeAlgorithm() {
        this.algorithmResult = PrimsAlgorithmEngine.run(this.graph, this.startNodeId);
        this.currentStepIndex = 0;
        this.feedbackState.visible = false;
        this.updateView();
    }

    /**
     * Set active mission (1, 2, or 3)
     */
    setMission(missionNumber) {
        this.pause();
        this.currentMissionNumber = missionNumber;
        this.events.loadMission(missionNumber);
        
        // Update mission banner UI
        const bannerTitle = document.getElementById("mission-title-label");
        const bannerDesc = document.getElementById("mission-desc-label");
        const missionBadge = document.getElementById("current-mission-badge");

        if (missionBadge) missionBadge.textContent = `MISSION 0${missionNumber}`;

        if (missionNumber === 1) {
            if (bannerTitle) bannerTitle.textContent = "ESTABLISH CONSTELLATION NETWORK";
            if (bannerDesc) bannerDesc.textContent = "Connect all 8 operational satellites using communication links with minimum possible total cost.";
        } else if (missionNumber === 2) {
            if (bannerTitle) bannerTitle.textContent = "COMMUNICATION LINK FAILURE RECOVERY";
            if (bannerDesc) bannerDesc.textContent = "Link S1 — S2 has failed! Re-optimize the communication network around the severed link.";
        } else if (missionNumber === 3) {
            if (bannerTitle) bannerTitle.textContent = "SATELLITE BUS POWER FAILURE";
            if (bannerDesc) bannerDesc.textContent = "Satellite S4 has lost power! Rebuild the optimal network connecting the remaining 7 active satellites.";
        }

        // Highlight active mission tab button
        document.querySelectorAll(".mission-selector-btn").forEach(btn => {
            const mNum = parseInt(btn.getAttribute("data-mission"), 10);
            btn.classList.toggle("active-mission-btn", mNum === missionNumber);
        });

        this.recomputeAlgorithm();
    }

    /**
     * Populate Starting Satellite select menu
     */
    populateStartSatelliteDropdown() {
        const select = document.getElementById("start-satellite-select");
        if (!select) return;

        const activeNodes = this.graph.getActiveNodes();
        select.innerHTML = activeNodes.map(n => `
            <option value="${n.id}" ${n.id === this.startNodeId ? "selected" : ""}>
                ${n.id} (${n.label})
            </option>
        `).join("");
    }

    /**
     * Handle clicking a satellite node
     */
    onSatelliteClicked(nodeId) {
        if (this.isPlaying) return;
        const node = this.graph.nodes.get(nodeId);
        if (!node || node.status === "offline") {
            this.log(`Satellite ${nodeId} is OFFLINE and cannot be chosen as starting node.`, "ALERT");
            return;
        }

        this.startNodeId = nodeId;
        this.populateStartSatelliteDropdown();
        this.log(`Starting satellite set to ${nodeId}.`, "DISPATCH");
        this.recomputeAlgorithm();
    }

    /**
     * Handle user clicking a communication link in Manual Game Mode
     */
    onLinkClick(edgeId) {
        if (this.playMode !== "manual" || this.isPlaying) return;
        this.handleManualDecision(edgeId);
    }

    /**
     * Process user's algorithmic edge selection in Manual Mode
     */
    handleManualDecision(edgeId) {
        if (!this.algorithmResult) return;
        const step = this.algorithmResult.steps[this.currentStepIndex];

        // If algorithm is already completed
        if (step.action === "COMPLETE") {
            this.feedbackState = {
                visible: true,
                isSuccess: true,
                title: "NETWORK ALREADY OPTIMIZED ✓",
                message: "All operational satellites are already connected with minimum cost. Proceed to the next mission!"
            };
            this.updateView();
            return;
        }

        const candidateCutEdges = step.candidateCutEdges || [];
        if (candidateCutEdges.length === 0) {
            // Find next step with candidates or advance
            this.advanceToNextDecisionStep();
            return;
        }

        // Check if selected edge is an eligible cut candidate
        const chosenCandidate = candidateCutEdges.find(c => c.id === edgeId);

        if (!chosenCandidate) {
            const edgeObj = this.graph.edges.get(edgeId);
            const isUVisited = step.visited.includes(edgeObj ? edgeObj.u : "");
            const isVVisited = step.visited.includes(edgeObj ? edgeObj.v : "");

            let reason = "This link does not cross the current cut.";
            if (isUVisited && isVVisited) {
                reason = "Both satellites are already connected in the MST. Adding this link would create a cycle!";
            } else if (!isUVisited && !isVVisited) {
                reason = "Neither satellite is connected to the current MST tree yet.";
            }

            this.feedbackState = {
                visible: true,
                isSuccess: false,
                title: "INVALID CANDIDATE LINK",
                message: reason
            };
            this.updateView();
            return;
        }

        // Optimal Prim's choice is always candidateCutEdges[0] (sorted by lowest weight)
        const optimalCandidate = candidateCutEdges[0];

        if (chosenCandidate.weight === optimalCandidate.weight || chosenCandidate.id === optimalCandidate.id) {
            // --- CORRECT CHOICE ---
            this.feedbackState = {
                visible: true,
                isSuccess: true,
                title: `✓ CORRECT CHOICE: ${chosenCandidate.u} ⟷ ${chosenCandidate.v}`,
                message: `Cost: ${chosenCandidate.weight}. This is the minimum-weight eligible edge crossing the cut between the active MST and unvisited satellites.`
            };

            this.log(`✓ Established MST Link ${chosenCandidate.u} ⟷ ${chosenCandidate.v} (Cost: ${chosenCandidate.weight})`, "MST");

            // Advance timeline to the step that establishes this edge
            this.advanceToNextDecisionStep();
        } else {
            // --- INCORRECT (SUB-OPTIMAL) CHOICE ---
            this.feedbackState = {
                visible: true,
                isSuccess: false,
                title: "NOT THE OPTIMAL CHOICE",
                message: `You selected cost ${chosenCandidate.weight}. Prim's Algorithm would choose ${optimalCandidate.u} ⟷ ${optimalCandidate.v} (Cost: ${optimalCandidate.weight}) because it has the lowest communication cost crossing the current cut. Try again!`
            };
            this.updateView();
        }
    }

    /**
     * Advance to the next meaningful decision step in the Prim timeline
     */
    advanceToNextDecisionStep() {
        if (!this.algorithmResult) return;
        const totalSteps = this.algorithmResult.steps.length;

        // Search forward for next ADD_MST_EDGE or COMPLETE step
        let targetIndex = this.currentStepIndex + 1;
        while (targetIndex < totalSteps - 1) {
            const act = this.algorithmResult.steps[targetIndex].action;
            if (act === "ADD_MST_EDGE" || act === "COMPLETE" || act === "SELECT_MIN_KEY") {
                break;
            }
            targetIndex++;
        }

        this.currentStepIndex = Math.min(targetIndex, totalSteps - 1);
        this.updateView();
    }

    /**
     * Switch view between Mission Control and Algorithm Lab
     */
    setMode(mode) {
        this.currentMode = mode;
        const mcView = document.getElementById("mission-control-view");
        const labView = document.getElementById("algorithm-lab-view");
        const btnMC = document.getElementById("btn-mode-mc");
        const btnLab = document.getElementById("btn-mode-lab");
        const svgEl = document.getElementById("constellation-svg");

        if (mode === "mission-control") {
            if (mcView) mcView.classList.remove("hidden");
            if (labView) labView.classList.add("hidden");
            if (btnMC) btnMC.classList.add("active");
            if (btnLab) btnLab.classList.remove("active");
            if (svgEl) document.getElementById("mc-svg-container")?.appendChild(svgEl);
            this.visualizer.toggleKeyTags(false);
        } else {
            if (mcView) mcView.classList.add("hidden");
            if (labView) labView.classList.remove("hidden");
            if (btnMC) btnMC.classList.remove("active");
            if (btnLab) btnLab.classList.add("active");
            if (svgEl) document.getElementById("lab-svg-container")?.appendChild(svgEl);
            this.visualizer.toggleKeyTags(true);
        }

        this.updateView();
    }

    /**
     * Switch play mode between Manual Decision Mode and Auto-Play Mode
     */
    setPlayMode(mode) {
        this.playMode = mode;
        const btnManual = document.getElementById("btn-playmode-manual");
        const btnAuto = document.getElementById("btn-playmode-auto");
        const autoControls = document.getElementById("auto-playback-controls");

        if (mode === "manual") {
            this.pause();
            if (btnManual) btnManual.classList.add("active-toggle");
            if (btnAuto) btnAuto.classList.remove("active-toggle");
            if (autoControls) autoControls.classList.add("hidden");
        } else {
            if (btnManual) btnManual.classList.remove("active-toggle");
            if (btnAuto) btnAuto.classList.add("active-toggle");
            if (autoControls) autoControls.classList.remove("hidden");
        }

        this.updateView();
    }

    /**
     * Step Navigation
     */
    goToStep(index) {
        if (!this.algorithmResult || !this.algorithmResult.steps.length) return;
        this.currentStepIndex = Math.max(0, Math.min(index, this.algorithmResult.steps.length - 1));
        this.feedbackState.visible = false;
        this.updateView();
    }

    nextStep() {
        if (!this.algorithmResult) return;
        if (this.currentStepIndex < this.algorithmResult.steps.length - 1) {
            this.currentStepIndex++;
            const step = this.algorithmResult.steps[this.currentStepIndex];

            if (step.action === "ADD_MST_EDGE" && step.selectedEdge) {
                this.log(`✓ ${step.selectedEdge.u} → ${step.selectedEdge.v} selected — Cost ${step.selectedEdge.weight}`, "MST");
            } else if (step.action === "COMPLETE") {
                this.log(`✓ Network optimization complete — Total Cost: ${step.totalCost}`, "ONLINE");
            }

            this.updateView();
        } else {
            this.pause();
        }
    }

    prevStep() {
        if (this.currentStepIndex > 0) {
            this.currentStepIndex--;
            this.feedbackState.visible = false;
            this.updateView();
        }
    }

    togglePlay() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }

    play() {
        if (!this.algorithmResult) return;
        if (this.currentStepIndex >= this.algorithmResult.steps.length - 1) {
            this.currentStepIndex = 0;
        }

        this.isPlaying = true;
        this.updatePlayButtonUI();
        this.scheduleNextStep();
    }

    pause() {
        this.isPlaying = false;
        if (this.playTimer) {
            clearTimeout(this.playTimer);
            this.playTimer = null;
        }
        this.updatePlayButtonUI();
    }

    scheduleNextStep() {
        if (!this.isPlaying) return;
        const delay = this.stepDelayMs / this.speedMultiplier;
        this.playTimer = setTimeout(() => {
            if (this.currentStepIndex < this.algorithmResult.steps.length - 1) {
                this.nextStep();
                this.scheduleNextStep();
            } else {
                this.pause();
            }
        }, delay);
    }

    setSpeed(speedVal) {
        this.speedMultiplier = parseFloat(speedVal);
        const label = document.getElementById("speed-val-label");
        if (label) label.textContent = `${this.speedMultiplier}x`;
    }

    /**
     * Update all UI layers
     */
    updateView() {
        if (!this.algorithmResult || !this.algorithmResult.steps.length) return;
        const step = this.algorithmResult.steps[this.currentStepIndex];
        const totalSteps = this.algorithmResult.steps.length;

        // 1. Update SVG Visualizer
        this.visualizer.updateStep(step, this.startNodeId);

        // 2. Update Header Status
        this.updateHeaderStatus(step);

        // 3. Update Scrubber & Labels
        const scrubber = document.getElementById("step-scrubber");
        if (scrubber) {
            scrubber.max = totalSteps - 1;
            scrubber.value = this.currentStepIndex;
        }
        const stepLabel = document.getElementById("step-counter-label");
        if (stepLabel) {
            stepLabel.textContent = `Step ${this.currentStepIndex + 1} / ${totalSteps}`;
        }

        // 4. Update Mission Control Interactive Panel
        this.updateMissionControlHUD(step);

        // 5. Update Algorithm Lab Tables & Pseudocode
        if (this.currentMode === "algorithm-lab") {
            this.updateAlgorithmLabHUD(step);
        }

        // 6. Highlight Pseudocode Line
        this.highlightPseudocode(step.pseudocodeLine);

        // 7. Handle Complete State
        if (step.action === "COMPLETE") {
            const nextMissionBtn = document.getElementById("btn-next-mission");
            if (nextMissionBtn && this.currentMissionNumber < 3) {
                nextMissionBtn.classList.remove("hidden");
                nextMissionBtn.textContent = `▶ Proceed to Mission 0${this.currentMissionNumber + 1}`;
            }
        }
    }

    /**
     * Update header status indicator
     */
    updateHeaderStatus(step) {
        const elStatus = document.getElementById("header-network-status");
        if (!elStatus) return;

        const isComplete = step && step.action === "COMPLETE";
        if (isComplete) {
            elStatus.innerHTML = `Network: <span class="status-badge status-online">OPTIMIZED ✓</span>`;
        } else if (this.graph.getActiveNodes().some(n => n.status === "offline") || this.graph.edges.size > this.graph.getActiveEdges().length) {
            elStatus.innerHTML = `Network: <span class="status-badge status-degraded">DEGRADED ⚠</span>`;
        } else {
            elStatus.innerHTML = `Network: <span class="status-badge status-ready">IN PROGRESS</span>`;
        }
    }

    /**
     * Update Mission Control Interactive HUD & Decision Cards
     */
    updateMissionControlHUD(step) {
        const activeNodesCount = this.graph.getActiveNodes().length;
        const mstLinksCount = step.mstEdges.length;

        // Metric Counters
        const elMstCost = document.getElementById("mc-mst-cost");
        const elMstLinks = document.getElementById("mc-mst-links");
        const elVisitedSet = document.getElementById("mc-visited-set-text");

        if (elMstCost) elMstCost.textContent = `${step.totalCost}`;
        if (elMstLinks) elMstLinks.textContent = `${mstLinksCount} / ${Math.max(0, activeNodesCount - 1)}`;
        if (elVisitedSet) {
            elVisitedSet.textContent = step.visited.length > 0 ? `{ ${step.visited.join(", ")} }` : `{ ${this.startNodeId} }`;
        }

        // Candidate Options in Decision Panel
        const candidateContainer = document.getElementById("mc-candidates-decision-list");
        if (candidateContainer) {
            if (step.action === "COMPLETE") {
                candidateContainer.innerHTML = `
                    <div class="mission-success-card">
                        <div class="success-title">✓ NETWORK OPTIMIZATION COMPLETE</div>
                        <p class="text-sm text-slate-300 mt-1">All operational satellites successfully interconnected with minimum total communication cost (${step.totalCost}).</p>
                    </div>
                `;
            } else if (step.candidateCutEdges.length === 0) {
                candidateContainer.innerHTML = `
                    <div class="text-sm text-slate-400 p-2">
                        Starting satellite <strong>${this.startNodeId}</strong> selected. Click <strong>Start</strong> or choose a candidate link.
                    </div>
                `;
            } else {
                candidateContainer.innerHTML = step.candidateCutEdges.map((cand, idx) => `
                    <button class="candidate-decision-btn" data-edge-id="${cand.id}">
                        <div class="cand-info">
                            <span class="cand-edge-name">${cand.u} ⟷ ${cand.v}</span>
                            <span class="cand-direction">(${cand.fromInTree} in tree ⟶ ${cand.toOutTree})</span>
                        </div>
                        <div class="cand-cost-pill">Cost: ${cand.weight}</div>
                    </button>
                `).join("");

                // Bind click events on candidate buttons
                candidateContainer.querySelectorAll(".candidate-decision-btn").forEach(btn => {
                    btn.addEventListener("click", () => {
                        const edgeId = btn.getAttribute("data-edge-id");
                        this.handleManualDecision(edgeId);
                    });
                });
            }
        }

        // Feedback Banner
        const feedbackBox = document.getElementById("mc-decision-feedback");
        if (feedbackBox) {
            if (this.feedbackState.visible) {
                feedbackBox.className = `decision-feedback-box ${this.feedbackState.isSuccess ? 'feedback-success' : 'feedback-error'}`;
                feedbackBox.innerHTML = `
                    <div class="feedback-title">${this.feedbackState.title}</div>
                    <div class="feedback-msg">${this.feedbackState.message}</div>
                `;
                feedbackBox.classList.remove("hidden");
            } else {
                feedbackBox.classList.add("hidden");
            }
        }
    }

    /**
     * Update Algorithm Lab Tables
     */
    updateAlgorithmLabHUD(step) {
        const tbody = document.getElementById("table-key-parent-body");
        if (!tbody) return;

        const activeNodes = this.graph.getActiveNodes();
        const visitedSet = new Set(step.visited);

        tbody.innerHTML = activeNodes.map(node => {
            const id = node.id;
            const kVal = step.key[id];
            const pVal = step.parent[id];
            const isVis = visitedSet.has(id);
            const isCur = step.currentNode === id;
            const isUpd = step.updatedKeyNode === id;

            let rowClass = "";
            if (isCur) rowClass = "row-current";
            else if (isUpd) rowClass = "row-updated";
            else if (isVis) rowClass = "row-visited";

            return `
                <tr class="${rowClass}">
                    <td class="font-bold font-mono">${id}</td>
                    <td class="font-mono ${isUpd ? 'text-gold font-bold' : ''}">
                        ${kVal === Infinity ? "∞" : kVal}
                    </td>
                    <td class="font-mono text-cyan">${pVal ? pVal : "—"}</td>
                    <td>
                        <span class="status-pill ${isVis ? 'pill-green' : 'pill-grey'}">
                            ${isVis ? "✓ Visited" : "Unvisited"}
                        </span>
                    </td>
                </tr>
            `;
        }).join("");

        // Lab step and current vertex display
        const labCurVertex = document.getElementById("lab-current-vertex");
        const labSelectedEdge = document.getElementById("lab-selected-edge");
        const labTotalCost = document.getElementById("lab-total-cost");

        if (labCurVertex) labCurVertex.textContent = step.currentNode || "—";
        if (labSelectedEdge) {
            labSelectedEdge.textContent = step.selectedEdge ? `${step.selectedEdge.u} ⟷ ${step.selectedEdge.v} (Cost: ${step.selectedEdge.weight})` : "—";
        }
        if (labTotalCost) labTotalCost.textContent = `${step.totalCost}`;
    }

    /**
     * Render pseudocode lines
     */
    renderPseudocode() {
        const container = document.getElementById("pseudocode-lines-container");
        if (!container) return;

        container.innerHTML = PrimsAlgorithmEngine.PSEUDOCODE.map((line, idx) => `
            <div class="pseudocode-line" id="pseudo-line-${idx + 1}">
                <span class="line-num">${idx + 1}</span>
                <span class="line-code">${line}</span>
            </div>
        `).join("");
    }

    /**
     * Highlight active pseudocode line
     */
    highlightPseudocode(lineIndex) {
        const lines = document.querySelectorAll(".pseudocode-line");
        lines.forEach(l => l.classList.remove("active-line"));

        if (lineIndex) {
            const target = document.getElementById(`pseudo-line-${lineIndex}`);
            if (target) target.classList.add("active-line");
        }
    }

    /**
     * Floating Tooltips on Satellite and Link Hover
     */
    showNodeTooltip(nodeId, e) {
        const tooltip = document.getElementById("floating-tooltip");
        if (!tooltip || !this.algorithmResult) return;

        const node = this.graph.nodes.get(nodeId);
        if (!node) return;

        const step = this.algorithmResult.steps[this.currentStepIndex];
        const isVisited = step.visited.includes(nodeId);
        const kVal = step.key[nodeId];
        const pVal = step.parent[nodeId];

        tooltip.innerHTML = `
            <div class="tooltip-header">SATELLITE ${node.id}</div>
            <div class="tooltip-row"><span>Status:</span> <strong class="${node.status === 'offline' ? 'text-red' : 'text-green'}">${node.status.toUpperCase()}</strong></div>
            <div class="tooltip-row"><span>Sector:</span> <span>${node.sector}</span></div>
            <div class="tooltip-row"><span>In MST:</span> <strong class="${isVisited ? 'text-green' : 'text-slate-400'}">${isVisited ? 'YES' : 'NO'}</strong></div>
            <div class="tooltip-row"><span>Key Value:</span> <strong class="text-gold font-mono">${kVal === Infinity ? '∞' : kVal}</strong></div>
            <div class="tooltip-row"><span>Parent:</span> <strong class="text-cyan font-mono">${pVal || 'NONE'}</strong></div>
        `;

        this.positionTooltip(tooltip, e);
        tooltip.classList.remove("hidden");
    }

    showLinkTooltip(edgeId, e) {
        const tooltip = document.getElementById("floating-tooltip");
        if (!tooltip || !this.algorithmResult) return;

        const edge = this.graph.edges.get(edgeId);
        if (!edge) return;

        const step = this.algorithmResult.steps[this.currentStepIndex];
        const isMST = step.mstEdges.some(m => m.id === edgeId);
        const isCandidate = step.candidateCutEdges.some(c => c.id === edgeId);

        let statusText = "Available Link";
        let statusClass = "text-cyan";

        if (edge.status === "disabled") {
            statusText = "FAILED / SEVERED";
            statusClass = "text-red";
        } else if (isMST) {
            statusText = "ACTIVE MST LINK";
            statusClass = "text-green";
        } else if (isCandidate) {
            statusText = "CUT CANDIDATE (CLICK TO SELECT)";
            statusClass = "text-gold";
        }

        tooltip.innerHTML = `
            <div class="tooltip-header">COMMUNICATION LINK</div>
            <div class="tooltip-row"><span>Route:</span> <strong class="text-cyan">${edge.u} ⟷ ${edge.v}</strong></div>
            <div class="tooltip-row"><span>Simulated Cost:</span> <strong class="text-gold font-mono">${edge.weight}</strong></div>
            <div class="tooltip-row"><span>Status:</span> <strong class="${statusClass}">${statusText}</strong></div>
        `;

        this.positionTooltip(tooltip, e);
        tooltip.classList.remove("hidden");
    }

    positionTooltip(tooltip, e) {
        const x = e.clientX + 16;
        const y = e.clientY + 16;
        tooltip.style.left = `${x}px`;
        tooltip.style.top = `${y}px`;
    }

    hideTooltip() {
        const tooltip = document.getElementById("floating-tooltip");
        if (tooltip) tooltip.classList.add("hidden");
    }

    /**
     * Simplified Chronological Log
     */
    log(message, tag = "INFO") {
        const logContainer = document.getElementById("mission-log-entries");
        if (!logContainer) return;

        const item = document.createElement("div");
        item.className = `log-entry log-${tag.toLowerCase()}`;
        item.textContent = message;

        logContainer.prepend(item);
        while (logContainer.children.length > 25) {
            logContainer.removeChild(logContainer.lastChild);
        }
    }

    /**
     * Play button UI toggle
     */
    updatePlayButtonUI() {
        const btnPlay = document.getElementById("btn-play-pause");
        if (btnPlay) {
            btnPlay.innerHTML = this.isPlaying ?
                `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> Pause` :
                `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg> Start`;
            btnPlay.classList.toggle("btn-playing", this.isPlaying);
        }
    }

    /**
     * Called when graph structure changes
     */
    onGraphStructureChanged() {
        this.populateStartSatelliteDropdown();
        this.visualizer.setGraph(this.graph);
        this.recomputeAlgorithm();
    }

    /**
     * Attach UI event listeners
     */
    bindUIEvents() {
        // Mode Switchers
        document.getElementById("btn-mode-mc")?.addEventListener("click", () => this.setMode("mission-control"));
        document.getElementById("btn-mode-lab")?.addEventListener("click", () => this.setMode("algorithm-lab"));

        // Play Mode Toggle (Manual vs Auto)
        document.getElementById("btn-playmode-manual")?.addEventListener("click", () => this.setPlayMode("manual"));
        document.getElementById("btn-playmode-auto")?.addEventListener("click", () => this.setPlayMode("auto"));

        // Mission Progression Tabs
        document.querySelectorAll(".mission-selector-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const missionNum = parseInt(btn.getAttribute("data-mission"), 10);
                this.setMission(missionNum);
            });
        });

        // Next Mission Proceed Button
        document.getElementById("btn-next-mission")?.addEventListener("click", () => {
            if (this.currentMissionNumber < 3) {
                this.setMission(this.currentMissionNumber + 1);
            }
        });

        // Playback Controls
        document.getElementById("btn-play-pause")?.addEventListener("click", () => this.togglePlay());
        document.getElementById("btn-step-next")?.addEventListener("click", () => { this.pause(); this.nextStep(); });
        document.getElementById("btn-step-prev")?.addEventListener("click", () => { this.pause(); this.prevStep(); });
        document.getElementById("btn-reset-sim")?.addEventListener("click", () => { 
            this.pause(); 
            this.recomputeAlgorithm(); 
            this.log("Mission reset to starting vertex.", "SYS"); 
        });

        // Scrubber
        document.getElementById("step-scrubber")?.addEventListener("input", (e) => {
            this.pause();
            this.goToStep(parseInt(e.target.value, 10));
        });

        // Speed Selector
        document.getElementById("speed-select")?.addEventListener("change", (e) => {
            this.setSpeed(e.target.value);
        });

        // Starting Satellite Dropdown
        document.getElementById("start-satellite-select")?.addEventListener("change", (e) => {
            this.pause();
            this.startNodeId = e.target.value;
            this.log(`Starting satellite set to ${this.startNodeId}`, "DISPATCH");
            this.recomputeAlgorithm();
        });

        // Toggle Cost Labels
        document.getElementById("btn-toggle-costs")?.addEventListener("click", (e) => {
            this.visualizer.toggleCostLabels();
            e.target.classList.toggle("active", this.visualizer.options.showCostLabels);
        });

        // Mission Events Buttons
        document.getElementById("btn-event-link-fail")?.addEventListener("click", () => this.events.triggerLinkFailure());
        document.getElementById("btn-event-sat-fail")?.addEventListener("click", () => this.events.triggerSatelliteFailure());
        document.getElementById("btn-event-reset")?.addEventListener("click", () => this.events.resetAllEvents());

        // Theory Modal
        document.getElementById("btn-open-theory")?.addEventListener("click", () => {
            document.getElementById("theory-modal")?.classList.remove("hidden");
        });
        document.getElementById("btn-close-theory")?.addEventListener("click", () => {
            document.getElementById("theory-modal")?.classList.add("hidden");
        });

        // Global Keyboard Shortcuts
        window.addEventListener("keydown", (e) => {
            if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
            if (e.code === "Space") {
                e.preventDefault();
                this.togglePlay();
            } else if (e.code === "ArrowRight") {
                e.preventDefault();
                this.pause();
                this.nextStep();
            } else if (e.code === "ArrowLeft") {
                e.preventDefault();
                this.pause();
                this.prevStep();
            }
        });
    }
}

// Global initialization
window.addEventListener("DOMContentLoaded", () => {
    window.app = new OrbitLinkApp();
    window.app.init();
});
