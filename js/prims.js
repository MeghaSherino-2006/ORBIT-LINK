/**
 * ORBIT-LINK: Prim's Algorithm Implementation & Step Recorder
 * 
 * ACADEMIC DAA IMPLEMENTATION:
 * Implements Prim's Minimum Spanning Tree algorithm explicitly.
 * Generates an immutable, fine-grained sequence of execution step snapshots
 * capturing Key array, Parent array, Visited set, Candidate cut edges,
 * selected/rejected edges, rationales, and active pseudocode line numbers.
 */

class PrimsAlgorithmEngine {
    /**
     * Standard Academic Pseudocode Line Reference:
     * 1: Prim(G, start):
     * 2:   for each vertex v in V:
     * 3:     key[v] = Infinity, parent[v] = NULL, visited[v] = false
     * 4:   key[start] = 0
     * 5:   repeat until all operational vertices are visited:
     * 6:     u = extract_min_key(unvisited)
     * 7:     visited[u] = true
     * 8:     if parent[u] != NULL: add_edge(parent[u], u) to MST
     * 9:     for each neighbor v of u:
     * 10:      if v is unvisited and weight(u,v) < key[v]:
     * 11:        key[v] = weight(u,v)
     * 12:        parent[v] = u
     */
    static PSEUDOCODE = [
        "algorithm Prim(Graph G, Vertex start):",
        "    for each vertex v ∈ G.V:",
        "        key[v] ← ∞, parent[v] ← NULL, visited[v] ← false",
        "    key[start] ← 0",
        "    while ∃ unvisited vertices:",
        "        u ← vertex with min key[u] where visited[u] = false",
        "        visited[u] ← true",
        "        if parent[u] ≠ NULL: MST ← MST ∪ {(parent[u], u)}",
        "        for each neighbor v of u where link(u,v) is active:",
        "            if visited[v] = false and weight(u,v) < key[v]:",
        "                key[v] ← weight(u,v)",
        "                parent[v] ← u",
        "    return MST"
    ];

    /**
     * Execute Prim's algorithm on a SatelliteGraph and return the complete step timeline.
     * @param {SatelliteGraph} graph 
     * @param {string} startNodeId 
     * @returns {{ steps: Array<object>, finalMST: Array<object>, totalCost: number, isConnected: boolean, startNodeId: string }}
     */
    static run(graph, startNodeId) {
        const activeNodes = graph.getActiveNodes();
        const activeEdges = graph.getActiveEdges();
        const adj = graph.getAdjacencyList();

        // Edge case: empty or 0 active nodes
        if (activeNodes.length === 0) {
            return {
                steps: [{
                    stepNumber: 1,
                    action: "EMPTY_GRAPH",
                    pseudocodeLine: 1,
                    visited: [],
                    unvisited: [],
                    key: {},
                    parent: {},
                    candidateCutEdges: [],
                    selectedEdge: null,
                    mstEdges: [],
                    totalCost: 0,
                    rationale: "No operational satellites exist in the constellation."
                }],
                finalMST: [],
                totalCost: 0,
                isConnected: true,
                startNodeId: ""
            };
        }

        // Validate start node; fallback to first active node if not found/inactive
        let start = startNodeId;
        if (!activeNodes.some(n => n.id === start)) {
            start = activeNodes[0].id;
        }

        // Edge case: single active satellite
        if (activeNodes.length === 1) {
            const singleId = activeNodes[0].id;
            return {
                steps: [{
                    stepNumber: 1,
                    action: "SINGLE_SATELLITE",
                    currentNode: singleId,
                    pseudocodeLine: 4,
                    visited: [singleId],
                    unvisited: [],
                    key: { [singleId]: 0 },
                    parent: { [singleId]: null },
                    candidateCutEdges: [],
                    selectedEdge: null,
                    mstEdges: [],
                    totalCost: 0,
                    rationale: `Only one satellite (${singleId}) exists. No communication links required. Total MST cost = 0.`
                }],
                finalMST: [],
                totalCost: 0,
                isConnected: true,
                startNodeId: singleId
            };
        }

        // 1. Initialize data structures
        const key = {};
        const parent = {};
        const visited = new Set();
        const unvisited = new Set(activeNodes.map(n => n.id));
        const mstEdges = [];
        let totalCost = 0;
        const steps = [];
        let stepCount = 0;

        for (const n of activeNodes) {
            key[n.id] = Infinity;
            parent[n.id] = null;
        }
        key[start] = 0;

        // Helper to capture a deep snapshot of current state
        const createSnapshot = (data) => {
            stepCount++;
            // Compute current candidate edges crossing the cut (u in visited, v in unvisited)
            const candidateCutEdges = [];
            for (const edge of activeEdges) {
                const uVisited = visited.has(edge.u);
                const vVisited = visited.has(edge.v);
                if ((uVisited && !vVisited) || (!uVisited && vVisited)) {
                    candidateCutEdges.push({
                        id: edge.id,
                        u: edge.u,
                        v: edge.v,
                        weight: edge.weight,
                        fromInTree: uVisited ? edge.u : edge.v,
                        toOutTree: uVisited ? edge.v : edge.u
                    });
                }
            }
            // Sort candidate cut edges by weight for clear visualization
            candidateCutEdges.sort((a, b) => a.weight - b.weight);

            return {
                stepNumber: stepCount,
                pseudocodeLine: data.pseudocodeLine,
                action: data.action,
                currentNode: data.currentNode || null,
                evaluatingNeighbor: data.evaluatingNeighbor || null,
                evaluatingEdge: data.evaluatingEdge || null,
                selectedEdge: data.selectedEdge || null,
                rejectedEdge: data.rejectedEdge || null,
                rejectedReason: data.rejectedReason || null,
                updatedKeyNode: data.updatedKeyNode || null,
                visited: Array.from(visited),
                unvisited: Array.from(unvisited),
                key: { ...key },
                parent: { ...parent },
                candidateCutEdges,
                mstEdges: [...mstEdges],
                totalCost,
                rationale: data.rationale
            };
        };

        // Snapshot: Initialization
        steps.push(createSnapshot({
            action: "INIT",
            pseudocodeLine: 3,
            currentNode: start,
            rationale: `Initialized Prim's data structures: key[v] = ∞, parent[v] = NULL for all ${activeNodes.length} satellites. Starting satellite ${start} designated with key[${start}] = 0.`
        }));

        // 2. Main Prim's Loop
        while (unvisited.size > 0) {
            // Find unvisited vertex with minimum key
            let minKey = Infinity;
            let u = null;

            for (const vId of unvisited) {
                if (key[vId] < minKey) {
                    minKey = key[vId];
                    u = vId;
                }
            }

            // If minKey is still Infinity, unvisited vertices are unreachable -> Graph is disconnected
            if (u === null || minKey === Infinity) {
                const unreachable = Array.from(unvisited);
                steps.push(createSnapshot({
                    action: "DISCONNECTED_ERROR",
                    pseudocodeLine: 6,
                    rationale: `⚠ NETWORK DISCONNECTED: Operational satellites [${unreachable.join(", ")}] have key = ∞ and are unreachable from the current tree. A full Minimum Spanning Tree cannot be formed.`
                }));
                return {
                    steps,
                    finalMST: mstEdges,
                    totalCost,
                    isConnected: false,
                    startNodeId: start
                };
            }

            // Step: Extract Min Vertex
            steps.push(createSnapshot({
                action: "SELECT_MIN_KEY",
                pseudocodeLine: 6,
                currentNode: u,
                rationale: `Examined unvisited satellites: ${u} has the minimum key value (${minKey}). Selecting ${u} to join the active communication tree.`
            }));

            // Mark u as visited
            unvisited.delete(u);
            visited.add(u);

            // If u is not the start node, add edge (parent[u], u) to the MST
            let addedEdge = null;
            if (parent[u] !== null) {
                const p = parent[u];
                const edgeObj = graph.getEdge(p, u);
                const edgeWeight = edgeObj ? edgeObj.weight : key[u];
                addedEdge = {
                    id: edgeObj ? edgeObj.id : `${Math.min(p, u)}-${Math.max(p, u)}`,
                    u: p,
                    v: u,
                    weight: edgeWeight
                };
                mstEdges.push(addedEdge);
                totalCost += edgeWeight;

                steps.push(createSnapshot({
                    action: "ADD_MST_EDGE",
                    pseudocodeLine: 8,
                    currentNode: u,
                    selectedEdge: addedEdge,
                    rationale: `Established MST link (${p} ⟷ ${u}) with communication cost ${edgeWeight}. Satellite ${u} is now officially online in the network.`
                }));
            } else {
                steps.push(createSnapshot({
                    action: "VISIT_START_NODE",
                    pseudocodeLine: 7,
                    currentNode: u,
                    rationale: `Marked starting satellite ${u} as visited. Searching for adjacent communication links...`
                }));
            }

            // 3. Relax outgoing edges from u to all adjacent active neighbors
            const neighbors = adj.get(u) || [];
            // Sort neighbors for deterministic step order
            neighbors.sort((a, b) => a.neighbor.localeCompare(b.neighbor));

            for (const { neighbor: v, weight: w, edgeId } of neighbors) {
                const edgeObj = { id: edgeId, u, v, weight: w };

                if (!visited.has(v)) {
                    // Check if relaxation is beneficial
                    if (w < key[v]) {
                        const oldKey = key[v];
                        key[v] = w;
                        parent[v] = u;

                        steps.push(createSnapshot({
                            action: "UPDATE_KEY",
                            pseudocodeLine: 11,
                            currentNode: u,
                            evaluatingNeighbor: v,
                            evaluatingEdge: edgeObj,
                            updatedKeyNode: v,
                            rationale: `Relaxed link (${u} ⟷ ${v}): cost ${w} is lower than key[${v}] (${oldKey === Infinity ? "∞" : oldKey}). Updated key[${v}] = ${w}, parent[${v}] = ${u}.`
                        }));
                    } else {
                        steps.push(createSnapshot({
                            action: "REJECT_NEIGHBOR",
                            pseudocodeLine: 10,
                            currentNode: u,
                            evaluatingNeighbor: v,
                            evaluatingEdge: edgeObj,
                            rejectedEdge: edgeObj,
                            rejectedReason: `Communication cost (${w}) is ≥ current key[${v}] (${key[v]}). Existing candidate link is more efficient.`,
                            rationale: `Inspected link (${u} ⟷ ${v}, cost ${w}): skipped because key[${v}] already has a better/equal route with cost ${key[v]}.`
                        }));
                    }
                } else {
                    steps.push(createSnapshot({
                        action: "REJECT_NEIGHBOR",
                        pseudocodeLine: 10,
                        currentNode: u,
                        evaluatingNeighbor: v,
                        evaluatingEdge: edgeObj,
                        rejectedEdge: edgeObj,
                        rejectedReason: `Satellite ${v} is already visited (already in MST). Connecting would create a cycle.`,
                        rationale: `Ignored link (${u} ⟷ ${v}): satellite ${v} is already part of the MST. Adding this would introduce a redundant cycle.`
                    }));
                }
            }
        }

        // 4. Algorithm Complete
        steps.push(createSnapshot({
            action: "COMPLETE",
            pseudocodeLine: 13,
            rationale: `✓ MINIMUM SPANNING TREE COMPLETE: All ${activeNodes.length} operational satellites successfully interconnected using ${mstEdges.length} links with minimum total cost = ${totalCost}.`
        }));

        return {
            steps,
            finalMST: mstEdges,
            totalCost,
            isConnected: true,
            startNodeId: start
        };
    }

    /**
     * Cycle detection verification on edge list using Union-Find (Disjoint Set)
     * @param {Array<string>} nodeIds 
     * @param {Array<{ u: string, v: string, weight: number }>} edgeList 
     * @returns {{ hasCycle: boolean, isConnectedTree: boolean }}
     */
    static verifyTreeProperties(nodeIds, edgeList) {
        const parent = {};
        for (const id of nodeIds) parent[id] = id;

        const find = (i) => {
            if (parent[i] === i) return i;
            parent[i] = find(parent[i]);
            return parent[i];
        };

        const union = (i, j) => {
            const rootI = find(i);
            const rootJ = find(j);
            if (rootI === rootJ) return false; // Cycle detected!
            parent[rootI] = rootJ;
            return true;
        };

        let hasCycle = false;
        for (const edge of edgeList) {
            if (!union(edge.u, edge.v)) {
                hasCycle = true;
                break;
            }
        }

        // Check if all active vertices belong to a single connected component
        const roots = new Set(nodeIds.map(id => find(id)));
        const isConnectedTree = !hasCycle && roots.size === 1 && edgeList.length === (nodeIds.length - 1);

        return { hasCycle, isConnectedTree };
    }
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = { PrimsAlgorithmEngine };
} else {
    window.PrimsAlgorithmEngine = PrimsAlgorithmEngine;
}
