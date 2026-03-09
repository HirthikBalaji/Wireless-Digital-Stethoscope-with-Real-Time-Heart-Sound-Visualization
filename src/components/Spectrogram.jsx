import React, { useRef, useEffect } from 'react';

const Spectrogram = ({ analyser, isRecording }) => {
    const canvasRef = useRef(null);
    const lastDataRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !analyser) return;
        const ctx = canvas.getContext('2d', { alpha: false });
        const dpr = window.devicePixelRatio || 1;

        const resize = () => {
            const parent = canvas.parentElement;
            if (!parent) return;
            canvas.width = parent.clientWidth * dpr;
            canvas.height = parent.clientHeight * dpr;
            canvas.style.width = parent.clientWidth + 'px';
            canvas.style.height = parent.clientHeight + 'px';
            ctx.scale(dpr, dpr);
        };

        window.addEventListener('resize', resize);
        resize();

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        const smoothedData = new Float32Array(bufferLength);
        let animationFrame;

        const draw = () => {
            const width = canvas.width / dpr;
            const height = canvas.height / dpr;

            // Stable Background
            ctx.fillStyle = '#09090b';
            ctx.fillRect(0, 0, width, height);

            // Static Grid (Subtle)
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
            ctx.lineWidth = 1;
            for (let i = 0; i <= width; i += 50) {
                ctx.moveTo(i, 0); ctx.lineTo(i, height);
            }
            ctx.stroke();

            if (!isRecording) {
                animationFrame = requestAnimationFrame(draw);
                return;
            }

            analyser.getByteFrequencyData(dataArray);

            const barWidth = (width / bufferLength) * 2.8;
            let x = 0;

            for (let i = 0; i < bufferLength; i++) {
                // Apply subtle smoothing for visual stability
                smoothedData[i] += (dataArray[i] - smoothedData[i]) * 0.25;
                const barHeight = (smoothedData[i] / 255) * height * 0.9;

                if (barHeight > 2) {
                    // Precision Gradient
                    const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
                    gradient.addColorStop(0, '#4f46e5');
                    gradient.addColorStop(0.7, '#10b981');
                    gradient.addColorStop(1, '#6366f1');

                    ctx.fillStyle = gradient;
                    ctx.globalAlpha = 0.9;
                    ctx.fillRect(x, height - barHeight, barWidth - 1, barHeight);

                    // High-End Top Cap
                    if (smoothedData[i] > 80) {
                        ctx.fillStyle = '#fff';
                        ctx.globalAlpha = 0.3;
                        ctx.fillRect(x, height - barHeight, barWidth - 1, 1.5);
                    }
                    ctx.globalAlpha = 1.0;
                }

                x += barWidth;
            }

            // Frequency Scale Indicators (Static)
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.setLineDash([2, 10]);
            for (let i = 1; i < 4; i++) {
                const y = (height / 4) * i;
                ctx.moveTo(0, y); ctx.lineTo(width, y);
            }
            ctx.stroke();
            ctx.setLineDash([]);

            animationFrame = requestAnimationFrame(draw);
        };

        draw();

        return () => {
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(animationFrame);
        };
    }, [analyser, isRecording]);

    return (
        <canvas
            ref={canvasRef}
            className="w-full h-full"
            style={{ imageRendering: 'auto' }}
        />
    );
};

export default Spectrogram;
