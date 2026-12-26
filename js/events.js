/**
 * ORBIT-LINK V3: Mission Progression & Events Controller
 * 
 * Manages the three structured gameplay missions:
 * Mission 01: Initial Constellation Optimization (8 Sats)
 * Mission 02: Communication Link Failure Recovery (S1-S2 or S3-S5)
 * Mission 03: Satellite Failure Recovery (S4 offline)
 */

class MissionEventsController {
    constructor(app) {
        this.app = app;
        this.currentMissionNumber = 1;
    }

    /**
     * Start a specific mission (1, 2, or 3)
     */
    loadMission(missionNumber) {
        this.currentMissionNumber = missionNumber;
        this.resetAllEvents(false); // Reset to base topology first

        if (missionNumber === 1) {
            this.app.log("MISSION 01: Connect all 8 operational satellites at minimum total communication cost.", "SYS");
        } else if (missionNumber === 2) {
            // Disable S1-S2 link
            const targetEdge = this.app.graph.getEdge("S1", "S2") || this.app.graph.getEdge("S3", "S5");
            if (targetEdge) targetEdge.status = "disabled";
            this.app.log("MISSION 02: Link S1 — S2 failed! Re-optimize the communication network around the severed link.", "ALERT");
        } else if (missionNumber === 3) {
            // Take S4 offline
            const targetNode = this.app.graph.nodes.get("S4");
            if (targetNode) targetNode.status = "offline";
            if (this.app.startNodeId === "S4") this.app.startNodeId = "S1";
            this.app.log("MISSION 03: Satellite S4 lost power! Rebuild the optimal network for remaining operational satellites.", "ALERT");
        }

        this.app.onGraphStructureChanged();
    }

    /**
     * Trigger Link Failure
     */
    triggerLinkFailure() {
        const graph = this.app.graph;
        const activeEdges = graph.getActiveEdges();
        if (activeEdges.length <= 1) return false;

        const targetEdge = graph.getEdge("S1", "S2") || graph.getEdge("S2", "S4") || activeEdges[0];
        if (!targetEdge) return false;

        targetEdge.status = "disabled";
        this.app.log(`⚠ Link ${targetEdge.u} — ${targetEdge.v} failed (disabled). Re-optimizing network...`, "ALERT");
        this.app.onGraphStructureChanged();
        return true;
    }

    /**
     * Trigger Satellite Failure
     */
    triggerSatelliteFailure() {
        const graph = this.app.graph;
        const activeNodes = graph.getActiveNodes();
        if (activeNodes.length <= 2) return false;

        const targetNode = graph.nodes.get("S4") || activeNodes[1];
        if (!targetNode) return false;

        targetNode.status = "offline";
        if (this.app.startNodeId === targetNode.id) {
            const remaining = graph.getActiveNodes();
            this.app.startNodeId = remaining[0].id;
        }

        this.app.log(`⚠ Satellite ${targetNode.id} went offline. Re-optimizing network...`, "ALERT");
        this.app.onGraphStructureChanged();
        return true;
    }

    /**
     * Restore all satellites and links
     */
    resetAllEvents(logMessage = true) {
        this.app.graph.nodes.forEach(n => n.status = "active");
        this.app.graph.edges.forEach(e => {
            e.status = "active";
            e.weight = e.baseWeight;
        });
        if (logMessage) {
            this.app.log("All satellites and communication links restored to active status.", "SYS");
            this.app.onGraphStructureChanged();
        }
    }
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = { MissionEventsController };
} else {
    window.MissionEventsController = MissionEventsController;
}
