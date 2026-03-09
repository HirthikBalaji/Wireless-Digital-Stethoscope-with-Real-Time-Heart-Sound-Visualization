import React, { useRef, useEffect } from 'react';

const Phonocardiogram = ({ data, isRecording, color = '#4f46e5' }) => {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;

        // Handle resizing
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
        const draw = () => {
            const width = canvas.width / dpr;
            const height = canvas.height / dpr;

            // Clear with slight persistence for motion blur effect
            ctx.fillStyle = 'rgba(9, 9, 11, 0.2)';
            ctx.fillRect(0, 0, width, height);

            // Draw Grid
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
            ctx.lineWidth = 1;
            for (let i = 0; i < width; i += 40) {
                ctx.moveTo(i, 0);
                ctx.lineTo(i, height);
            }
            for (let i = 0; i < height; i += 40) {
                ctx.moveTo(0, i);
                ctx.lineTo(width, i);
            }
            ctx.stroke();

            // Draw Center Line
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.moveTo(0, height / 2);
            ctx.lineTo(width, height / 2);
            ctx.stroke();

            if (data.length > 0) {
                // Draw Waveform
                ctx.beginPath();
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = color;
                ctx.lineJoin = 'round';
                ctx.lineCap = 'round';

                const sliceWidth = width / (data.length - 1);
                let x = 0;

                for (let i = 0; i < data.length; i++) {
                    const v = data[i] * (height / 2.5);
                    const y = height / 2 + v;

                    if (i === 0) {
                        ctx.moveTo(x, y);
                    } else {
                        ctx.lineTo(x, y);
                    }
                    x += sliceWidth;
                }

                // Add a nice glow to the line
                ctx.shadowBlur = 15;
                ctx.shadowColor = color;
                ctx.stroke();
                ctx.shadowBlur = 0;

                // Draw active point
                if (isRecording) {
                    ctx.beginPath();
                    ctx.fillStyle = color;
                    ctx.shadowBlur = 20;
                    ctx.shadowColor = color;
                    ctx.arc(width - 5, height / 2 + data[data.length - 1] * (height / 2.5), 4, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.shadowBlur = 0;
                }
            }

            animationFrame = requestAnimationFrame(draw);
        };

        draw();

        return () => {
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(animationFrame);
        };
    }, [data, isRecording, color]);

    return (
        <canvas
            ref={canvasRef}
            className="w-full h-full cursor-crosshair"
        />
    );
};

export default Phonocardiogram;
