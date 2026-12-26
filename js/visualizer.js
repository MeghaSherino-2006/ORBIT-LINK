/**
 * ORBIT-LINK V3: Scalable SVG Constellation Visualizer
 * 
 * High-impact, colorful, interactive space visualization.
 * Features enlarged spacecraft glyphs, interactive communication links,
 * hover tooltips, clear colour states (Cyan=Active, Gold=Candidate, Green=MST, Red=Failed, Purple=Start),
 * and animated data packet flows along verified MST branches.
 */

class ConstellationVisualizer {
    constructor(svgElement, options = {}) {
        this.svg = svgElement;
        this.options = {
            showCostLabels: true,
            showKeyTags: false,
            onNodeClick: null,
            onLinkClick: null,
            onNodeHover: null,
            onLinkHover: null,
            onHoverLeave: null,
            ...options
        };

        this.graph = null;
        this.currentStepData = null;
        this.startNodeId = "S1";

        this.initSVGStructure();
    }

    /**
     * Create layered SVG hierarchy with enhanced filters and gradients
     */
    initSVGStructure() {
        this.svg.innerHTML = `
            <defs>
                <!-- Glow Filters -->
                <filter id="glow-cyan" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
                <filter id="glow-gold" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="5" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
                <filter id="glow-green" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="5" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
                <filter id="glow-red" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>

                <!-- Gradients -->
                <radialGradient id="earth-grad" cx="50%" cy="50%" r="50%" fx="35%" fy="35%">
                    <stop offset="0%" stop-color="#1e4976" />
                    <stop offset="60%" stop-color="#0b1b36" />
                    <stop offset="92%" stop-color="#040b18" />
                    <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.7" />
                </radialGradient>
                <radialGradient id="earth-atmosphere" cx="50%" cy="50%" r="50%">
                    <stop offset="82%" stop-color="#38bdf8" stop-opacity="0" />
                    <stop offset="94%" stop-color="#38bdf8" stop-opacity="0.35" />
                    <stop offset="100%" stop-color="#0284c7" stop-opacity="0.8" />
                </radialGradient>
            </defs>

            <!-- Background Space & Grid -->
            <g id="space-layer"></g>

            <!-- Central Earth & Atmosphere -->
            <g id="earth-layer"></g>

            <!-- Orbital Path Rings -->
            <g id="orbit-rings-layer"></g>

            <!-- Edges / Communication Links -->
            <g id="links-layer"></g>

            <!-- Edge Weight Badges -->
            <g id="edge-labels-layer"></g>

            <!-- Active Data Packets -->
            <g id="packets-layer"></g>

            <!-- Satellites / Vertices -->
            <g id="nodes-layer"></g>
        `;

        this.renderEarth();
        this.renderOrbitRings();
    }

    /**
     * Render the central Earth graphics
     */
    renderEarth() {
        const earthLayer = this.svg.querySelector("#earth-layer");
        const cx = 500, cy = 350, r = 74;

        earthLayer.innerHTML = `
            <!-- Earth Outer Glow Atmosphere -->
            <circle cx="${cx}" cy="${cy}" r="${r + 16}" fill="url(#earth-atmosphere)" />
            <!-- Earth Globe -->
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#earth-grad)" stroke="#38bdf8" stroke-width="1.8" stroke-opacity="0.7" />
            
            <!-- Lat/Long Coordinate Grid -->
            <ellipse cx="${cx}" cy="${cy}" rx="${r * 0.85}" ry="${r * 0.35}" fill="none" stroke="#38bdf8" stroke-width="0.8" stroke-dasharray="3,3" opacity="0.4" />
            <ellipse cx="${cx}" cy="${cy}" rx="${r * 0.85}" ry="${r * 0.7}" fill="none" stroke="#38bdf8" stroke-width="0.8" stroke-dasharray="3,3" opacity="0.3" />
            <line x1="${cx}" y1="${cy - r}" x2="${cx}" y2="${cy + r}" stroke="#38bdf8" stroke-width="0.9" stroke-dasharray="2,2" opacity="0.4" />
            <line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="#38bdf8" stroke-width="0.9" stroke-dasharray="2,2" opacity="0.4" />

            <!-- Core Hub Icon & Label -->
            <circle cx="${cx}" cy="${cy}" r="4.5" fill="#38bdf8" filter="url(#glow-cyan)" />
            <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="10" fill="#93c5fd" font-family="'Space Grotesk', sans-serif" font-weight="700" letter-spacing="1.5">EARTH</text>
        `;
    }

    /**
     * Render concentric orbital track rings
     */
    renderOrbitRings() {
        const orbitLayer = this.svg.querySelector("#orbit-rings-layer");
        const cx = 500, cy = 350;
        const orbits = [
            { radius: 184, name: "LEO Orbit", dash: "4,6", opacity: 0.22 },
            { radius: 270, name: "MEO Orbit", dash: "6,8", opacity: 0.18 },
            { radius: 332, name: "GEO Orbit", dash: "8,10", opacity: 0.15 }
        ];

        let html = "";
        orbits.forEach(o => {
            html += `
                <circle cx="${cx}" cy="${cy}" r="${o.radius}" fill="none" stroke="#38bdf8" stroke-width="1.2" stroke-dasharray="${o.dash}" opacity="${o.opacity}" />
                <text x="${cx}" y="${cy - o.radius - 5}" text-anchor="middle" font-size="9" fill="#64748b" font-family="'Space Grotesk', sans-serif" font-weight="600" letter-spacing="0.8">${o.name}</text>
            `;
        });
        orbitLayer.innerHTML = html;
    }

    /**
     * Bind and render a SatelliteGraph
     */
    setGraph(graph) {
        this.graph = graph;
        this.renderAll();
    }

    /**
     * Update visualization based on current algorithm step snapshot
     */
    updateStep(stepData, startNodeId) {
        this.currentStepData = stepData;
        this.startNodeId = startNodeId;
        this.renderAll();
    }

    /**
     * Full redraw of nodes, edges, labels, and packets
     */
    renderAll() {
        if (!this.graph) return;
        this.renderLinks();
        this.renderNodes();
        this.updatePackets();
    }

    /**
     * Render all communication links and interactive cost badges
     */
    renderLinks() {
        const linksLayer = this.svg.querySelector("#links-layer");
        const labelsLayer = this.svg.querySelector("#edge-labels-layer");
        if (!linksLayer || !labelsLayer) return;

        let linksHtml = "";
        let labelsHtml = "";

        const allEdges = Array.from(this.graph.edges.values());
        const step = this.currentStepData;

        // Set of edge IDs in current MST
        const mstEdgeIds = new Set(step ? step.mstEdges.map(e => e.id) : []);
        // Map of candidate edges crossing the cut
        const candidateCutMap = new Map(step ? step.candidateCutEdges.map(e => [e.id, e]) : []);
        // Currently evaluated edge
        const evalEdgeId = (step && step.evaluatingEdge) ? step.evaluatingEdge.id : null;
        // Selected edge in this step
        const selectedEdgeId = (step && step.selectedEdge) ? step.selectedEdge.id : null;
        // Rejected edge in this step
        const rejectedEdgeId = (step && step.rejectedEdge) ? step.rejectedEdge.id : null;

        allEdges.forEach(edge => {
            const uNode = this.graph.nodes.get(edge.u);
            const vNode = this.graph.nodes.get(edge.v);
            if (!uNode || !vNode) return;

            const x1 = uNode.x;
            const y1 = uNode.y;
            const x2 = vNode.x;
            const y2 = vNode.y;
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;

            const isEdgeDisabled = edge.status === "disabled" || uNode.status === "offline" || vNode.status === "offline";
            const isMST = mstEdgeIds.has(edge.id);
            const isCandidate = candidateCutMap.has(edge.id);
            const isEvaluating = evalEdgeId === edge.id;
            const isSelectedNow = selectedEdgeId === edge.id;
            const isRejectedNow = rejectedEdgeId === edge.id;

            // Visual properties based on strict semantic color language
            let strokeColor = "#334155";
            let strokeWidth = 2.0;
            let strokeDash = "none";
            let filter = "none";
            let opacity = 0.55;
            let badgeClass = "badge-idle";

            if (isEdgeDisabled) {
                strokeColor = "#ef4444"; // Red for Failed/Disabled
                strokeWidth = 2.0;
                strokeDash = "5,5";
                opacity = 0.45;
                badgeClass = "badge-disabled";
            } else if (isMST) {
                strokeColor = "#10b981"; // Emerald Green for Verified MST
                strokeWidth = 4.2;
                strokeDash = "none";
                filter = "url(#glow-green)";
                opacity = 1.0;
                badgeClass = "badge-mst";
            } else if (isSelectedNow) {
                strokeColor = "#38bdf8"; // Bright Cyan Selection
                strokeWidth = 4.5;
                filter = "url(#glow-cyan)";
                opacity = 1.0;
                badgeClass = "badge-selected";
            } else if (isEvaluating || isCandidate) {
                strokeColor = "#fbbf24"; // Vibrant Gold for Cut Candidate
                strokeWidth = 3.2;
                strokeDash = "6,4";
                filter = "url(#glow-gold)";
                opacity = 0.95;
                badgeClass = "badge-candidate";
            } else if (isRejectedNow) {
                strokeColor = "#f87171";
                strokeWidth = 2.2;
                strokeDash = "3,3";
                opacity = 0.75;
                badgeClass = "badge-rejected";
            }

            // Draw link line
            linksHtml += `
                <line id="link-${edge.id}"
                      x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
                      stroke="${strokeColor}"
                      stroke-width="${strokeWidth}"
                      stroke-dasharray="${strokeDash}"
                      filter="${filter}"
                      opacity="${opacity}"
                      data-edge-id="${edge.id}"
                      data-is-candidate="${isCandidate}"
                      class="comm-link ${isMST ? 'mst-link' : ''} ${isCandidate ? 'candidate-link clickable-link' : ''}" />
            `;

            // Draw enlarged, crisp cost label pill
            if (this.options.showCostLabels) {
                const labelText = isEdgeDisabled ? "OFFLINE" : `${edge.weight}`;
                const pillWidth = Math.max(30, labelText.length * 8 + 14);
                const pillHeight = 22;

                labelsHtml += `
                    <g class="cost-badge ${badgeClass} ${isCandidate ? 'badge-clickable' : ''}"
                       id="badge-${edge.id}"
                       data-edge-id="${edge.id}"
                       transform="translate(${mx}, ${my})">
                        <rect x="${-pillWidth / 2}" y="${-pillHeight / 2}"
                              width="${pillWidth}" height="${pillHeight}"
                              rx="11" ry="11" />
                        <text x="0" y="4.5" text-anchor="middle">${labelText}</text>
                    </g>
                `;
            }
        });

        linksLayer.innerHTML = linksHtml;
        labelsLayer.innerHTML = labelsHtml;

        // Attach interactive click and hover listeners to communication links & badges
        this.bindLinkInteractions();
    }

    /**
     * Bind click and hover events to communication links and badges
     */
    bindLinkInteractions() {
        const links = this.svg.querySelectorAll(".comm-link, .cost-badge");
        links.forEach(el => {
            const edgeId = el.getAttribute("data-edge-id");
            if (!edgeId) return;

            el.addEventListener("click", (e) => {
                e.stopPropagation();
                if (this.options.onLinkClick) {
                    this.options.onLinkClick(edgeId);
                }
            });

            el.addEventListener("mouseenter", (e) => {
                if (this.options.onLinkHover) {
                    this.options.onLinkHover(edgeId, e);
                }
            });

            el.addEventListener("mouseleave", () => {
                if (this.options.onHoverLeave) {
                    this.options.onHoverLeave();
                }
            });
        });
    }

    /**
     * Render enlarged satellite vertices with recognizable spacecraft bodies and badges
     */
    renderNodes() {
        const nodesLayer = this.svg.querySelector("#nodes-layer");
        if (!nodesLayer) return;

        let nodesHtml = "";
        const step = this.currentStepData;
        const visitedSet = new Set(step ? step.visited : []);
        const currentNodeId = step ? step.currentNode : null;
        const updatedKeyNodeId = step ? step.updatedKeyNode : null;
        const evaluatingNeighborId = step ? step.evaluatingNeighbor : null;

        this.graph.nodes.forEach(node => {
            const isOffline = node.status === "offline";
            const isVisited = visitedSet.has(node.id);
            const isCurrent = currentNodeId === node.id;
            const isEvaluating = evaluatingNeighborId === node.id;
            const isKeyUpdated = updatedKeyNodeId === node.id;
            const isStartNode = this.startNodeId === node.id;

            // Semantic colour assignment
            let ringColor = "#64748b"; // Unvisited steel
            let ringGlow = "none";
            let bodyColor = "#0f172a";
            let textColor = "#ffffff";
            let badgeBg = "#1e293b";

            if (isOffline) {
                ringColor = "#ef4444"; // Red for Offline
                bodyColor = "#2a0808";
                textColor = "#f87171";
                badgeBg = "#450a0a";
            } else if (isCurrent) {
                ringColor = "#fbbf24"; // Gold for Current focus
                ringGlow = "url(#glow-gold)";
                bodyColor = "#451a03";
                textColor = "#fbbf24";
                badgeBg = "#78350f";
            } else if (isKeyUpdated) {
                ringColor = "#fbbf24";
                ringGlow = "url(#glow-gold)";
                bodyColor = "#451a03";
                textColor = "#fbbf24";
                badgeBg = "#b45309";
            } else if (isVisited) {
                ringColor = "#10b981"; // Emerald Green for In-Tree
                ringGlow = "url(#glow-green)";
                bodyColor = "#064e3b";
                textColor = "#6ee7b7";
                badgeBg = "#047857";
            } else if (isStartNode) {
                ringColor = "#c084fc"; // Purple for Starting Satellite
                ringGlow = "none";
                textColor = "#e9d5ff";
                badgeBg = "#6b21a8";
            }

            // Key label text if enabled in Lab mode
            let keyText = "";
            let parentText = "";
            if (this.options.showKeyTags && step && step.key && step.key[node.id] !== undefined) {
                const kVal = step.key[node.id];
                keyText = kVal === Infinity ? "∞" : `${kVal}`;
                const pVal = step.parent[node.id];
                parentText = pVal ? `p:${pVal}` : "p:—";
            }

            // Enlarged SVG satellite spacecraft glyph (Radius 22)
            nodesHtml += `
                <g class="satellite-node ${isOffline ? 'node-offline' : ''} ${isVisited ? 'node-visited' : ''} ${isCurrent ? 'node-current' : ''}"
                   id="sat-group-${node.id}"
                   transform="translate(${node.x}, ${node.y})"
                   data-node-id="${node.id}"
                   style="cursor: pointer;">
                   
                    <!-- Pulse Wave if Current Node -->
                    ${isCurrent ? `
                        <circle cx="0" cy="0" r="32" fill="none" stroke="#fbbf24" stroke-width="1.8" opacity="0.7">
                            <animate attributeName="r" values="24;42;24" dur="2s" repeatCount="indefinite" />
                            <animate attributeName="opacity" values="0.8;0;0.8" dur="2s" repeatCount="indefinite" />
                        </circle>
                    ` : ''}

                    <!-- Outer Status Ring -->
                    <circle cx="0" cy="0" r="22" fill="${bodyColor}" stroke="${ringColor}" stroke-width="2.8" filter="${ringGlow}" />

                    <!-- Spacecraft Glyphs (Solar Panels & Chassis) -->
                    <g transform="scale(1.1)">
                        <!-- Left Solar Array Wing -->
                        <rect x="-17" y="-4" width="9" height="8" rx="1.5" fill="#38bdf8" opacity="0.85" />
                        <line x1="-12.5" y1="-4" x2="-12.5" y2="4" stroke="#0f172a" stroke-width="0.9" />
                        
                        <!-- Right Solar Array Wing -->
                        <rect x="8" y="-4" width="9" height="8" rx="1.5" fill="#38bdf8" opacity="0.85" />
                        <line x1="12.5" y1="-4" x2="12.5" y2="4" stroke="#0f172a" stroke-width="0.9" />
                        
                        <!-- Central Bus Chassis & Dish -->
                        <circle cx="0" cy="0" r="6" fill="#f8fafc" />
                        <circle cx="0" cy="0" r="3" fill="${ringColor}" />
                    </g>

                    <!-- Enlarged ID Badge -->
                    <g transform="translate(0, -28)">
                        <rect x="-18" y="-10" width="36" height="19" rx="5" fill="${badgeBg}" stroke="${ringColor}" stroke-width="1.2" />
                        <text x="0" y="4" text-anchor="middle" font-size="12" font-weight="700" fill="${textColor}" font-family="'Space Grotesk', sans-serif">${node.id}</text>
                    </g>

                    <!-- Optional DAA Key/Parent Tag in Lab Mode -->
                    ${(this.options.showKeyTags && keyText) ? `
                        <g class="daa-key-tag" transform="translate(0, 32)">
                            <rect x="-28" y="-8" width="56" height="17" rx="4" fill="#090d16" stroke="${ringColor}" stroke-width="0.8" opacity="0.95" />
                            <text x="0" y="4.5" text-anchor="middle" font-size="10" font-family="'JetBrains Mono', monospace" fill="${textColor}" font-weight="600">
                                k:${keyText} | ${parentText}
                            </text>
                        </g>
                    ` : ''}

                    <!-- Sector Label -->
                    <text x="0" y="52" text-anchor="middle" font-size="9.5" fill="#94a3b8" font-family="'Space Grotesk', sans-serif" font-weight="600" opacity="0.85">${node.label}</text>
                </g>
            `;
        });

        nodesLayer.innerHTML = nodesHtml;

        // Attach click and hover listeners to satellites
        this.bindNodeInteractions();
    }

    /**
     * Bind click and hover events to satellites
     */
    bindNodeInteractions() {
        const nodes = this.svg.querySelectorAll(".satellite-node");
        nodes.forEach(el => {
            const nodeId = el.getAttribute("data-node-id");
            if (!nodeId) return;

            el.addEventListener("click", (e) => {
                e.stopPropagation();
                if (this.options.onNodeClick) {
                    this.options.onNodeClick(nodeId);
                }
            });

            el.addEventListener("mouseenter", (e) => {
                if (this.options.onNodeHover) {
                    this.options.onNodeHover(nodeId, e);
                }
            });

            el.addEventListener("mouseleave", () => {
                if (this.options.onHoverLeave) {
                    this.options.onHoverLeave();
                }
            });
        });
    }

    /**
     * Animate data packets along established MST branches
     */
    updatePackets() {
        const packetsLayer = this.svg.querySelector("#packets-layer");
        if (!packetsLayer) return;

        const step = this.currentStepData;
        const mstEdges = (step && step.mstEdges) ? step.mstEdges : [];

        if (mstEdges.length === 0) {
            packetsLayer.innerHTML = "";
            return;
        }

        let packetsHtml = "";
        mstEdges.forEach((edge, idx) => {
            const uNode = this.graph.nodes.get(edge.u);
            const vNode = this.graph.nodes.get(edge.v);
            if (!uNode || !vNode) return;

            const dur = (1.6 + (idx % 3) * 0.4).toFixed(2);
            packetsHtml += `
                <circle r="3.5" fill="#34d399" filter="url(#glow-green)">
                    <animateMotion path="M ${uNode.x} ${uNode.y} L ${vNode.x} ${vNode.y}"
                                   dur="${dur}s"
                                   repeatCount="indefinite" />
                </circle>
            `;
        });

        packetsLayer.innerHTML = packetsHtml;
    }

    /**
     * Toggle cost labels visibility
     */
    toggleCostLabels(show) {
        this.options.showCostLabels = show !== undefined ? show : !this.options.showCostLabels;
        const labelsLayer = this.svg.querySelector("#edge-labels-layer");
        if (labelsLayer) {
            labelsLayer.style.display = this.options.showCostLabels ? "block" : "none";
        }
    }

    /**
     * Toggle DAA Key tags visibility
     */
    toggleKeyTags(show) {
        this.options.showKeyTags = show !== undefined ? show : !this.options.showKeyTags;
        this.renderNodes();
    }
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = { ConstellationVisualizer };
} else {
    window.ConstellationVisualizer = ConstellationVisualizer;
}
