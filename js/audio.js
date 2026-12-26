/**
 * ORBIT-LINK: Mission Control Audio Synthesizer (Web Audio API)
 * 
 * Generates futuristic aerospace sound effects procedurally without any audio files.
 * Default is MUTED (OFF) per requirements.
 */

class MissionAudio {
    constructor() {
        this.ctx = null;
        this.isMuted = true; // OFF by default
    }

    /**
     * Lazy initialization of AudioContext upon user gesture
     */
    initAudioContext() {
        if (!this.ctx && typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext)) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === "suspended") {
            this.ctx.resume();
        }
    }

    /**
     * Toggle sound on/off
     */
    toggleMute() {
        this.isMuted = !this.isMuted;
        if (!this.isMuted) {
            this.initAudioContext();
            this.playClick();
        }
        return this.isMuted;
    }

    setMuted(muted) {
        this.isMuted = muted;
        if (!this.isMuted) {
            this.initAudioContext();
        }
    }

    /**
     * Button click tick
     */
    playClick() {
        if (this.isMuted) return;
        this.initAudioContext();
        if (!this.ctx) return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = this.ctx.currentTime;

        osc.type = "sine";
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(400, t + 0.04);

        gain.gain.setValueAtTime(0.08, t);
        gain.gain.linearRampToValueAtTime(0.001, t + 0.04);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.04);
    }

    /**
     * Step blip during algorithm execution
     */
    playStep() {
        if (this.isMuted) return;
        this.initAudioContext();
        if (!this.ctx) return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = this.ctx.currentTime;

        osc.type = "triangle";
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.exponentialRampToValueAtTime(650, t + 0.06);

        gain.gain.setValueAtTime(0.07, t);
        gain.gain.linearRampToValueAtTime(0.001, t + 0.06);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.06);
    }

    /**
     * Key relaxation / update chime
     */
    playKeyUpdate() {
        if (this.isMuted) return;
        this.initAudioContext();
        if (!this.ctx) return;

        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = this.ctx.currentTime;

        osc1.type = "sine";
        osc2.type = "sine";
        osc1.frequency.setValueAtTime(600, t);
        osc1.frequency.exponentialRampToValueAtTime(900, t + 0.08);
        osc2.frequency.setValueAtTime(750, t);
        osc2.frequency.exponentialRampToValueAtTime(1125, t + 0.08);

        gain.gain.setValueAtTime(0.06, t);
        gain.gain.linearRampToValueAtTime(0.001, t + 0.08);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.ctx.destination);

        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + 0.08);
        osc2.stop(t + 0.08);
    }

    /**
     * MST Link established harmonic lock
     */
    playMSTLock() {
        if (this.isMuted) return;
        this.initAudioContext();
        if (!this.ctx) return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = this.ctx.currentTime;

        osc.type = "sine";
        osc.frequency.setValueAtTime(440, t);
        osc.frequency.setValueAtTime(880, t + 0.06);

        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.22);
    }

    /**
     * Alert / Failure warning sound
     */
    playAlert() {
        if (this.isMuted) return;
        this.initAudioContext();
        if (!this.ctx) return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = this.ctx.currentTime;

        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(320, t);
        osc.frequency.setValueAtTime(240, t + 0.12);

        gain.gain.setValueAtTime(0.12, t);
        gain.gain.linearRampToValueAtTime(0.001, t + 0.25);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.25);
    }

    /**
     * Network Online MST Completion Fanfare
     */
    playComplete() {
        if (this.isMuted) return;
        this.initAudioContext();
        if (!this.ctx) return;

        const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const t = this.ctx.currentTime + i * 0.08;

            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, t);

            gain.gain.setValueAtTime(0.09, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(t);
            osc.stop(t + 0.35);
        });
    }
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = { MissionAudio };
} else {
    window.MissionAudio = MissionAudio;
}
