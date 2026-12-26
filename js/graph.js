/**
 * ORBIT-LINK: Graph Data Model & Constellation Topologies
 * 
 * Represents satellites as vertices and simulated communication links as weighted undirected edges.
 * Contains the deterministic default scenario and preset topologies.
 */

class SatelliteNode {
    /**
     * @param {string} id Unique identifier e.g. "S1"
     * @param {string} label Display label e.g. "LEO-Alpha"
     * @param {number} x Visual X coordinate (0-1000 scale)
     * @param {number} y Visual Y coordinate (0-700 scale)
     * @param {number} orbitRadius Orbital distance from center for subtle motion
     * @param {number} baseAngle Initial orbit angle in radians
     * @param {string} sector Orbital zone e.g. "LEO Polar", "GEO Relay"
     */
    constructor(id, label, x, y, orbitRadius, baseAngle, sector) {
        this.id = id;
        this.label = label;
        this.x = x;
        this.y = y;
        this.orbitRadius = orbitRadius || 200;
        this.baseAngle = baseAngle || 0;
        this.currentAngle = this.baseAngle;
        this.sector = sector || "Standard Orbit";
        this.status = "active"; // "active" | "offline"
    }
}

class CommunicationLink {
    /**
     * @param {string} id Unique edge identifier e.g. "S1-S2"
     * @param {string} u Source satellite ID
     * @param {string} v Target satellite ID
     * @param {number} weight Simulated communication cost metric
     */
    constructor(id, u, v, weight) {
        this.id = id;
        this.u = u;
        this.v = v;
        this.weight = weight;
        this.baseWeight = weight;
        this.status = "active"; // "active" | "disabled"
    }

    /**
     * Helper to check if edge connects given node
     */
    connects(nodeId) {
        return this.u === nodeId || this.v === nodeId;
    }

    /**
     * Get opposite node given one endpoint
     */
    getOther(nodeId) {
        if (this.u === nodeId) return this.v;
        if (this.v === nodeId) return this.u;
        return null;
    }
}

class SatelliteGraph {
    constructor() {
        this.nodes = new Map(); // id -> SatelliteNode
        this.edges = new Map(); // id -> CommunicationLink
    }

    /**
     * Add or replace a satellite
     */
    addNode(node) {
        this.nodes.set(node.id, node);
    }

    /**
     * Add an undirected communication link
     */
    addEdge(u, v, weight) {
        // Ensure consistent sorted ID for undirected edge e.g. "S1-S2"
        const [first, second] = [u, v].sort();
        const id = `${first}-${second}`;
        const edge = new CommunicationLink(id, first, second, weight);
        this.edges.set(id, edge);
        return edge;
    }

    /**
     * Get edge by endpoints
     */
    getEdge(u, v) {
        const [first, second] = [u, v].sort();
        return this.edges.get(`${first}-${second}`) || null;
    }

    /**
     * Get all active nodes
     */
    getActiveNodes() {
        return Array.from(this.nodes.values()).filter(n => n.status === "active");
    }

    /**
     * Get all active edges connecting active nodes
     */
    getActiveEdges() {
        return Array.from(this.edges.values()).filter(e => {
            if (e.status !== "active") return false;
            const uNode = this.nodes.get(e.u);
            const vNode = this.nodes.get(e.v);
            return uNode && uNode.status === "active" && vNode && vNode.status === "active";
        });
    }

    /**
     * Build adjacency list for active graph
     * Map<nodeId, Array<{ neighbor: string, weight: number, edgeId: string }>>
     */
    getAdjacencyList() {
        const adj = new Map();
        for (const node of this.getActiveNodes()) {
            adj.set(node.id, []);
        }

        for (const edge of this.getActiveEdges()) {
            if (adj.has(edge.u) && adj.has(edge.v)) {
                adj.get(edge.u).push({ neighbor: edge.v, weight: edge.weight, edgeId: edge.id });
                adj.get(edge.v).push({ neighbor: edge.u, weight: edge.weight, edgeId: edge.id });
            }
        }
        return adj;
    }

    /**
     * Build adjacency matrix for active nodes
     * @returns {{ nodes: string[], matrix: (number|null)[][] }}
     */
    getAdjacencyMatrix() {
        const activeNodes = this.getActiveNodes().map(n => n.id).sort();
        const nodeIndex = new Map(activeNodes.map((id, idx) => [id, idx]));
        const size = activeNodes.length;
        const matrix = Array.from({ length: size }, () => Array(size).fill(null));

        for (let i = 0; i < size; i++) {
            matrix[i][i] = 0; // Self distance is 0
        }

        for (const edge of this.getActiveEdges()) {
            const uIdx = nodeIndex.get(edge.u);
            const vIdx = nodeIndex.get(edge.v);
            if (uIdx !== undefined && vIdx !== undefined) {
                matrix[uIdx][vIdx] = edge.weight;
                matrix[vIdx][uIdx] = edge.weight;
            }
        }

        return { nodes: activeNodes, matrix };
    }

    /**
     * Clone graph instance
     */
    clone() {
        const copy = new SatelliteGraph();
        for (const n of this.nodes.values()) {
            const nodeCopy = new SatelliteNode(n.id, n.label, n.x, n.y, n.orbitRadius, n.baseAngle, n.sector);
            nodeCopy.status = n.status;
            copy.addNode(nodeCopy);
        }
        for (const e of this.edges.values()) {
            const edgeCopy = copy.addEdge(e.u, e.v, e.weight);
            edgeCopy.baseWeight = e.baseWeight;
            edgeCopy.status = e.status;
        }
        return copy;
    }
}

/**
 * Predefined Scenarios & Topologies
 */
const GraphScenarios = {
    /**
     * Scenario 1: Default Deterministic 8-Satellite Constellation
     * Pre-verified MST:
     * Edges: (S1-S2: 15), (S3-S4: 18), (S2-S4: 20), (S7-S8: 22), (S5-S6: 28), (S3-S5: 30), (S5-S7: 40)
     * Total MST Cost: 173
     */
    createDefaultScenario() {
        const g = new SatelliteGraph();

        const cx = 500;
        const cy = 350;

        // Inner LEO Orbit
        g.addNode(new SatelliteNode("S1", "LEO-Polar Alpha", cx - 120, cy - 140, 184, -2.35, "LEO Polar"));
        g.addNode(new SatelliteNode("S2", "LEO-Polar Beta", cx + 120, cy - 140, 184, -0.78, "LEO Polar"));
        g.addNode(new SatelliteNode("S3", "LEO-Equator West", cx - 170, cy + 50, 177, 2.85, "LEO Equator"));
        g.addNode(new SatelliteNode("S4", "LEO-Equator East", cx + 170, cy + 50, 177, 0.29, "LEO Equator"));

        // Mid MEO Orbit
        g.addNode(new SatelliteNode("S5", "MEO-Relay North", cx - 70, cy + 260, 269, 1.83, "MEO Relay"));
        g.addNode(new SatelliteNode("S6", "MEO-Relay South", cx + 140, cy + 230, 269, 1.02, "MEO Relay"));

        // Outer GEO Orbit
        g.addNode(new SatelliteNode("S7", "GEO-Station West", cx - 290, cy - 160, 331, -2.63, "GEO Station"));
        g.addNode(new SatelliteNode("S8", "GEO-Station East", cx + 290, cy - 160, 331, -0.51, "GEO Station"));

        // Deterministic Edges with carefully calibrated weights
        g.addEdge("S1", "S2", 15);
        g.addEdge("S1", "S3", 25);
        g.addEdge("S1", "S5", 45);
        g.addEdge("S2", "S4", 20);
        g.addEdge("S2", "S6", 55);
        g.addEdge("S3", "S4", 18);
        g.addEdge("S3", "S5", 30);
        g.addEdge("S4", "S6", 35);
        g.addEdge("S5", "S6", 28);
        g.addEdge("S5", "S7", 40);
        g.addEdge("S6", "S8", 50);
        g.addEdge("S7", "S8", 22);
        g.addEdge("S3", "S7", 60);
        g.addEdge("S4", "S8", 65);

        return g;
    },

    /**
     * Scenario 2: Deep Space Relay Network (6 nodes)
     */
    createDeepSpaceScenario() {
        const g = new SatelliteGraph();
        const cx = 500, cy = 350;

        g.addNode(new SatelliteNode("S1", "Lunar Gateway", cx - 200, cy - 150, 250, -2.4, "Lunar Orbit"));
        g.addNode(new SatelliteNode("S2", "Earth Primary", cx, cy - 200, 200, -1.57, "Earth High LEO"));
        g.addNode(new SatelliteNode("S3", "Earth Backup", cx + 200, cy - 150, 250, -0.7, "Earth High LEO"));
        g.addNode(new SatelliteNode("S4", "Mars Probe Link", cx - 250, cy + 120, 277, 2.7, "Interplanetary"));
        g.addNode(new SatelliteNode("S5", "Sun Observer", cx, cy + 220, 220, 1.57, "Lagrange Point L1"));
        g.addNode(new SatelliteNode("S6", "Deep Array", cx + 250, cy + 120, 277, 0.45, "Lagrange Point L2"));

        g.addEdge("S1", "S2", 24);
        g.addEdge("S1", "S4", 38);
        g.addEdge("S2", "S3", 16);
        g.addEdge("S2", "S5", 42);
        g.addEdge("S3", "S6", 34);
        g.addEdge("S4", "S5", 29);
        g.addEdge("S5", "S6", 31);
        g.addEdge("S1", "S5", 52);
        g.addEdge("S3", "S5", 48);

        return g;
    },

    /**
     * Scenario 3: Polar Grid Constellation (7 nodes)
     */
    createPolarGridScenario() {
        const g = new SatelliteGraph();
        const cx = 500, cy = 350;

        g.addNode(new SatelliteNode("S1", "Polar North 1", cx, cy - 260, 260, -1.57, "Polar Orbit 1"));
        g.addNode(new SatelliteNode("S2", "Polar North 2", cx + 220, cy - 130, 255, -0.53, "Polar Orbit 1"));
        g.addNode(new SatelliteNode("S3", "Equatorial 1", cx + 240, cy + 100, 260, 0.4, "Equatorial"));
        g.addNode(new SatelliteNode("S4", "Polar South 1", cx, cy + 250, 250, 1.57, "Polar Orbit 2"));
        g.addNode(new SatelliteNode("S5", "Equatorial 2", cx - 240, cy + 100, 260, 2.74, "Equatorial"));
        g.addNode(new SatelliteNode("S6", "Polar North 3", cx - 220, cy - 130, 255, -2.61, "Polar Orbit 2"));
        g.addNode(new SatelliteNode("S7", "Central Hub", cx, cy, 0, 0, "Orbital Core"));

        g.addEdge("S1", "S2", 21);
        g.addEdge("S2", "S3", 26);
        g.addEdge("S3", "S4", 33);
        g.addEdge("S4", "S5", 19);
        g.addEdge("S5", "S6", 27);
        g.addEdge("S6", "S1", 23);
        g.addEdge("S7", "S1", 45);
        g.addEdge("S7", "S3", 39);
        g.addEdge("S7", "S4", 41);
        g.addEdge("S7", "S5", 36);

        return g;
    },

    /**
     * Scenario 4: Procedural Connected Constellation Generator
     */
    generateRandomScenario(nodeCount = 7) {
        const count = Math.max(5, Math.min(9, nodeCount));
        const g = new SatelliteGraph();
        const cx = 500, cy = 350;
        const radiusMin = 150, radiusMax = 300;

        const angleStep = (2 * Math.PI) / count;
        for (let i = 0; i < count; i++) {
            const id = `S${i + 1}`;
            const angle = i * angleStep + (Math.random() * 0.3 - 0.15);
            const radius = radiusMin + (i % 2 === 0 ? 0 : 70) + (Math.random() * 40 - 20);
            const x = cx + radius * Math.cos(angle);
            const y = cy + radius * Math.sin(angle);
            const sector = radius < 200 ? "LEO Orbital" : (radius < 260 ? "MEO Medium" : "GEO High");
            g.addNode(new SatelliteNode(id, `Sat-${id}`, x, y, radius, angle, sector));
        }

        const nodes = Array.from(g.nodes.values());

        const inTree = [nodes[0]];
        const outTree = [...nodes.slice(1)];

        while (outTree.length > 0) {
            const u = inTree[Math.floor(Math.random() * inTree.length)];
            const vIdx = Math.floor(Math.random() * outTree.length);
            const v = outTree.splice(vIdx, 1)[0];

            const dx = u.x - v.x;
            const dy = u.y - v.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const weight = Math.max(10, Math.round(dist * 0.08 + Math.random() * 8 + 5));

            g.addEdge(u.id, v.id, weight);
            inTree.push(v);
        }

        const extraEdgeCount = Math.floor(count * 0.8) + 2;
        for (let k = 0; k < extraEdgeCount; k++) {
            const u = nodes[Math.floor(Math.random() * count)];
            const v = nodes[Math.floor(Math.random() * count)];
            if (u.id !== v.id && !g.getEdge(u.id, v.id)) {
                const dx = u.x - v.x;
                const dy = u.y - v.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const weight = Math.max(12, Math.round(dist * 0.09 + Math.random() * 15 + 10));
                g.addEdge(u.id, v.id, weight);
            }
        }

        return g;
    }
};

if (typeof module !== "undefined" && module.exports) {
    module.exports = { SatelliteNode, CommunicationLink, SatelliteGraph, GraphScenarios };
} else {
    window.SatelliteNode = SatelliteNode;
    window.CommunicationLink = CommunicationLink;
    window.SatelliteGraph = SatelliteGraph;
    window.GraphScenarios = GraphScenarios;
}
