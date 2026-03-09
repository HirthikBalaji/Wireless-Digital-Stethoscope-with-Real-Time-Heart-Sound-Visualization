import React, { useRef, useEffect } from 'react';

const Spectrogram = ({ analyser, isRecording }) => {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !analyser) return;
        const ctx = canvas.getContext('2d');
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
        let animationFrame;

        const draw = () => {
            if (!isRecording) {
                ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
                animationFrame = requestAnimationFrame(draw);
                return;
            }

            const width = canvas.width / dpr;
            const height = canvas.height / dpr;

            analyser.getByteFrequencyData(dataArray);

            ctx.fillStyle = 'rgb(9, 9, 11)';
            ctx.fillRect(0, 0, width, height);

            const barWidth = (width / bufferLength) * 2.5;
            let barHeight;
            let x = 0;

            for (let i = 0; i < bufferLength; i++) {
                barHeight = (dataArray[i] / 255) * height;

                // Create a gradient for the bars
                const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
                gradient.addColorStop(0, '#4f46e5');
                gradient.addColorStop(1, '#10b981');

                ctx.fillStyle = gradient;
                ctx.fillRect(x, height - barHeight, barWidth, barHeight);

                x += barWidth + 1;
            }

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
            className="w-full h-full rounded-xl"
        />
    );
};

export default Spectrogram;
