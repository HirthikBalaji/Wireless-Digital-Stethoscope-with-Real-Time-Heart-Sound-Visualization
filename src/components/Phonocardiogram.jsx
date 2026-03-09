import React, { useRef, useEffect } from 'react';

const Phonocardiogram = ({ data, isRecording, color = '#4f46e5' }) => {
    const canvasRef = useRef(null);
    const lastDataRef = useRef([]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { alpha: false }); // Better performance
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

        let animationFrame;
        let lastTimestamp = 0;

        const draw = (timestamp) => {
            const width = canvas.width / dpr;
            const height = canvas.height / dpr;
            const sliceWidth = width / (data.length - 1 || 1);

            // Clear with stable dark background
            ctx.fillStyle = '#09090b';
            ctx.fillRect(0, 0, width, height);

            // Precision Grid (Static)
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
            ctx.lineWidth = 1;
            for (let i = 0; i <= width; i += 60) {
                ctx.moveTo(i, 0); ctx.lineTo(i, height);
            }
            for (let i = 0; i <= height; i += 60) {
                ctx.moveTo(0, i); ctx.lineTo(width, i);
            }
            ctx.stroke();

            // Horizontal Midline
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.setLineDash([4, 12]);
            ctx.moveTo(0, height / 2); ctx.lineTo(width, height / 2);
            ctx.stroke();
            ctx.setLineDash([]);

            if (data.length > 1) {
                const amp = height / 2.8;

                // Layer 1: Bottom Ambient Glow
                ctx.beginPath();
                ctx.strokeStyle = color;
                ctx.lineWidth = 4;
                ctx.globalAlpha = 0.1;
                let x = 0;
                for (let i = 0; i < data.length; i++) {
                    const y = height / 2 + data[i] * amp;
                    if (i === 0) ctx.moveTo(x, y + 2);
                    else ctx.lineTo(x, y + 2);
                    x += sliceWidth;
                }
                ctx.stroke();
                ctx.globalAlpha = 1.0;

                // Layer 2: Core Waveform Trace
                ctx.beginPath();
                ctx.strokeStyle = color;
                ctx.lineWidth = 2.5;
                ctx.lineJoin = 'round';
                ctx.lineCap = 'round';
                ctx.shadowBlur = isRecording ? 15 : 0;
                ctx.shadowColor = color;

                x = 0;
                for (let i = 0; i < data.length; i++) {
                    const y = height / 2 + data[i] * amp;
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                    x += sliceWidth;
                }
                ctx.stroke();
                ctx.shadowBlur = 0;

                // Layer 3: Central Highlight Strip
                ctx.beginPath();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
                ctx.lineWidth = 0.8;
                x = 0;
                for (let i = 0; i < data.length; i++) {
                    const y = height / 2 + data[i] * amp;
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                    x += sliceWidth;
                }
                ctx.stroke();

                // Layer 4: Scanning Head (Stable & Modern)
                if (isRecording) {
                    const headX = width - 4;
                    const headY = height / 2 + data[data.length - 1] * amp;

                    // Scanning Ring
                    ctx.beginPath();
                    ctx.fillStyle = color;
                    ctx.globalAlpha = 0.4;
                    ctx.arc(headX, headY, 12, 0, Math.PI * 2);
                    ctx.fill();

                    // Bright Core
                    ctx.beginPath();
                    ctx.globalAlpha = 1.0;
                    ctx.fillStyle = '#fff';
                    ctx.shadowBlur = 20;
                    ctx.shadowColor = color;
                    ctx.arc(headX, headY, 3, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.shadowBlur = 0;
                }
            } else {
                // Static Placeholder State
                ctx.beginPath();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
                ctx.lineWidth = 1.5;
                ctx.moveTo(0, height / 2);
                ctx.lineTo(width, height / 2);
                ctx.stroke();
            }

            animationFrame = requestAnimationFrame(draw);
        };

        animationFrame = requestAnimationFrame(draw);

        return () => {
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(animationFrame);
        };
    }, [data, isRecording, color]);

    return (
        <canvas
            ref={canvasRef}
            className="w-full h-full"
            style={{ imageRendering: 'auto' }}
        />
    );
};

export default Phonocardiogram;
