/**
 * ORBIT-LINK: Comprehensive Automated Verification Test Suite
 * 
 * Verifies Prim's Algorithm implementation against theoretical graph guarantees:
 * 1. Default deterministic 8-satellite graph produces exact expected cost 173 with 7 links.
 * 2. Tree properties: Acyclic (0 cycles) and exactly V-1 edges.
 * 3. Invariance to starting vertex: Any start node (S1..S8) yields exact MST cost 173.
 * 4. Single satellite edge case (cost = 0, edges = 0).
 * 5. Disconnected graph detection (unreachable components detected).
 * 6. Dynamic Satellite Failure recovery.
 * 7. Dynamic Link Failure recovery.
 * 8. Cut Property & Manual Mode Candidate Decision Validation.
 */

const { SatelliteGraph, GraphScenarios, SatelliteNode } = require("../js/graph.js");
const { PrimsAlgorithmEngine } = require("../js/prims.js");

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
    totalTests++;
    if (condition) {
        passedTests++;
        console.log(`  [PASS] ${message}`);
    } else {
        console.error(`  [FAIL] ${message}`);
        throw new Error(`Assertion failed: ${message}`);
    }
}

console.log("==================================================================");
console.log("           ORBIT-LINK: PRIM'S ALGORITHM VERIFICATION SUITE       ");
console.log("==================================================================");

// --- TEST 1: Default Deterministic Graph ---
console.log("\n[TEST 1] Default Deterministic 8-Satellite Constellation:");
const defaultGraph = GraphScenarios.createDefaultScenario();
const resultS1 = PrimsAlgorithmEngine.run(defaultGraph, "S1");

assert(resultS1.isConnected === true, "Default graph is fully connected");
assert(resultS1.totalCost === 173, `Total MST cost is exactly 173 (actual: ${resultS1.totalCost})`);
assert(resultS1.finalMST.length === 7, `MST contains exactly V-1 = 7 links (actual: ${resultS1.finalMST.length})`);

const activeNodeIds = defaultGraph.getActiveNodes().map(n => n.id);
const treeCheck = PrimsAlgorithmEngine.verifyTreeProperties(activeNodeIds, resultS1.finalMST);
assert(treeCheck.hasCycle === false, "MST contains NO cycles (cycle-free)");
assert(treeCheck.isConnectedTree === true, "MST is a valid single spanning tree connecting all 8 vertices");

// --- TEST 2: Start Vertex Invariance ---
console.log("\n[TEST 2] Starting Vertex Invariance (S1 through S8):");
for (let i = 1; i <= 8; i++) {
    const startId = `S${i}`;
    const res = PrimsAlgorithmEngine.run(defaultGraph, startId);
    assert(res.totalCost === 173, `Starting from ${startId} yields exact MST cost = 173`);
    assert(res.finalMST.length === 7, `Starting from ${startId} yields 7 links`);
    const check = PrimsAlgorithmEngine.verifyTreeProperties(activeNodeIds, res.finalMST);
    assert(check.hasCycle === false && check.isConnectedTree === true, `Starting from ${startId} yields valid tree`);
}

// --- TEST 3: Single Satellite Edge Case ---
console.log("\n[TEST 3] Single Satellite Edge Case:");
const singleGraph = new SatelliteGraph();
singleGraph.addNode(new SatelliteNode("S1", "Solo Satellite", 500, 350));
const singleRes = PrimsAlgorithmEngine.run(singleGraph, "S1");
assert(singleRes.totalCost === 0, `Single satellite MST cost is 0 (actual: ${singleRes.totalCost})`);
assert(singleRes.finalMST.length === 0, `Single satellite has 0 edges (actual: ${singleRes.finalMST.length})`);
assert(singleRes.isConnected === true, "Single satellite is connected to itself");

// --- TEST 4: Disconnected Graph Detection ---
console.log("\n[TEST 4] Disconnected Graph Detection:");
const disconnGraph = new SatelliteGraph();
disconnGraph.addNode(new SatelliteNode("S1", "Sat-1", 400, 300));
disconnGraph.addNode(new SatelliteNode("S2", "Sat-2", 450, 300));
disconnGraph.addNode(new SatelliteNode("S3", "Sat-3 (Isolated)", 600, 300));
disconnGraph.addEdge("S1", "S2", 10); // S3 has no links
const disconnRes = PrimsAlgorithmEngine.run(disconnGraph, "S1");
assert(disconnRes.isConnected === false, "Disconnected graph is accurately detected as isConnected = false");
const lastStep = disconnRes.steps[disconnRes.steps.length - 1];
assert(lastStep.action === "DISCONNECTED_ERROR", "Algorithm logs a DISCONNECTED_ERROR step");

// --- TEST 5: Satellite Failure & Network Re-optimization ---
console.log("\n[TEST 5] Satellite Failure Event (S4 goes offline):");
const failNodeGraph = GraphScenarios.createDefaultScenario();
failNodeGraph.nodes.get("S4").status = "offline";
const failNodeRes = PrimsAlgorithmEngine.run(failNodeGraph, "S1");
assert(failNodeRes.isConnected === true, "Network remains connected without S4");
assert(failNodeRes.finalMST.length === 6, "New MST has 7-1 = 6 links");
const failNodeCheck = PrimsAlgorithmEngine.verifyTreeProperties(
    failNodeGraph.getActiveNodes().map(n => n.id),
    failNodeRes.finalMST
);
assert(!failNodeCheck.hasCycle && failNodeCheck.isConnectedTree, "New MST is valid cycle-free tree for remaining 7 satellites");

// --- TEST 6: Link Failure & Network Re-optimization ---
console.log("\n[TEST 6] Link Failure Event (S1-S2 severed):");
const failLinkGraph = GraphScenarios.createDefaultScenario();
failLinkGraph.getEdge("S1", "S2").status = "disabled";
const failLinkRes = PrimsAlgorithmEngine.run(failLinkGraph, "S1");
assert(failLinkRes.isConnected === true, "Network reroutes around severed S1-S2 link");
assert(failLinkRes.totalCost > 173, `Total cost increases due to reroute (new cost: ${failLinkRes.totalCost} > 173)`);
assert(!failLinkRes.finalMST.some(e => e.id === "S1-S2"), "Disabled link S1-S2 is NOT in the new MST");

// --- TEST 7: Cut Property & Manual Mode Candidate Decision Validation ---
console.log("\n[TEST 7] Cut Property & Candidate Decision Validation:");
resultS1.steps.forEach(step => {
    if (step.candidateCutEdges && step.candidateCutEdges.length > 0) {
        // Verify candidate cut edges strictly cross the cut (one visited, one unvisited)
        step.candidateCutEdges.forEach(cand => {
            const uVis = step.visited.includes(cand.u);
            const vVis = step.visited.includes(cand.v);
            assert((uVis && !vVis) || (!uVis && vVis), `Candidate edge ${cand.u}-${cand.v} strictly crosses the cut`);
        });

        // Verify candidates are sorted by weight ascending
        for (let k = 0; k < step.candidateCutEdges.length - 1; k++) {
            assert(step.candidateCutEdges[k].weight <= step.candidateCutEdges[k + 1].weight, "Candidate edges are sorted by ascending weight");
        }
    }
});

console.log("\n==================================================================");
console.log(`TEST RESULTS: ${passedTests} / ${totalTests} ASSERTIONS PASSED (100% SUCCESS)`);
console.log("==================================================================\n");
