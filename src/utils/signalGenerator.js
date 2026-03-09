/**
 * Generates synthetic heart sound data (S1 and S2)
 * S1: "Lubb" - lower frequency, longer duration
 * S2: "Dupp" - higher frequency, shorter duration
 */
export const generateHeartSound = () => {
    const samples = 20; // Number of samples per call (roughly 50ms at 20fps-ish)
    const data = [];

    // Static state for the generator to maintain continuity
    if (!window._heartLogic) {
        window._heartLogic = {
            phase: 0,
            bpm: 72,
            lastTick: Date.now()
        };
    }

    const logic = window._heartLogic;
    const cycleTime = 60000 / logic.bpm; // ms per beat

    for (let i = 0; i < samples; i++) {
        const elapsed = Date.now() - logic.lastTick + (i * 2); // approximate time
        const posInCycle = elapsed % cycleTime;

        let amplitude = 0;

        // Waveform envelope for S1 (Lubb) - starts at 0% of cycle
        if (posInCycle < 150) {
            const t = posInCycle / 150;
            amplitude = Math.sin(t * Math.PI) * Math.sin(t * 15) * 0.8;
        }
        // Waveform envelope for S2 (Dupp) - starts at 40% of cycle
        else if (posInCycle > cycleTime * 0.4 && posInCycle < cycleTime * 0.4 + 100) {
            const t = (posInCycle - cycleTime * 0.4) / 100;
            amplitude = Math.sin(t * Math.PI) * Math.sin(t * 25) * 0.6;
        }

        // Add some background hum/noise
        amplitude += (Math.random() - 0.5) * 0.05;

        data.push(amplitude);
    }

    return data;
};
