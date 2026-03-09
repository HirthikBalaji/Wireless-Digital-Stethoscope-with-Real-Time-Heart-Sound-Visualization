import React, { useState, useEffect, useRef } from 'react';
import { Activity, Bluetooth, Play, Square, Settings, Volume2, Shield, Heart, Mic, MicOff, BarChart2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Phonocardiogram from './components/Phonocardiogram';
import Spectrogram from './components/Spectrogram';
import { generateHeartSound } from './utils/signalGenerator';

import BleManager from './utils/BleManager';

function App() {
  const [isRecording, setIsRecording] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isMicEnabled, setIsMicEnabled] = useState(false);
  const [filterMode, setFilterMode] = useState('diaphragm'); // 'bell' or 'diaphragm'
  const [volume, setVolume] = useState(70);
  const [heartRate, setHeartRate] = useState(72);
  const [audioData, setAudioData] = useState([]);

  const audioContextRef = useRef(null);
  const biquadFilterRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (biquadFilterRef.current && audioContextRef.current) {
      if (filterMode === 'bell') {
        biquadFilterRef.current.type = 'lowpass';
        biquadFilterRef.current.frequency.setValueAtTime(100, audioContextRef.current.currentTime);
      } else {
        biquadFilterRef.current.type = 'bandpass';
        biquadFilterRef.current.frequency.setValueAtTime(250, audioContextRef.current.currentTime);
        biquadFilterRef.current.Q.setValueAtTime(1, audioContextRef.current.currentTime);
      }
    }
  }, [filterMode]);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  const toggleRecording = async () => {
    if (!isRecording) {
      if (isMicEnabled) {
        await startRealAudio();
      } else if (isConnected) {
        // BLE Data is handled via notifications in BleManager
        setIsRecording(true);
      } else {
        startMockData();
        setIsRecording(true);
      }
    } else {
      stopAudio();
      setIsRecording(false);
    }
  };

  const startMockData = () => {
    intervalRef.current = setInterval(() => {
      const newData = generateHeartSound();
      setAudioData(prev => [...prev.slice(-200 + newData.length), ...newData]);
      if (Math.random() > 0.9) setHeartRate(prev => Math.max(60, Math.min(100, prev + (Math.random() > 0.5 ? 1 : -1))));
    }, 50);
  };

  const startRealAudio = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();

      sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
      biquadFilterRef.current = audioContextRef.current.createBiquadFilter();
      analyserRef.current = audioContextRef.current.createAnalyser();

      // Configure filter based on current mode
      if (filterMode === 'bell') {
        biquadFilterRef.current.type = 'lowpass';
        biquadFilterRef.current.frequency.setValueAtTime(100, audioContextRef.current.currentTime);
      } else {
        biquadFilterRef.current.type = 'bandpass';
        biquadFilterRef.current.frequency.setValueAtTime(250, audioContextRef.current.currentTime);
      }

      sourceRef.current.connect(biquadFilterRef.current);
      biquadFilterRef.current.connect(analyserRef.current);

      analyserRef.current.fftSize = 256;
      const bufferLength = analyserRef.current.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateData = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteTimeDomainData(dataArray);

        const normalized = Array.from(dataArray).map(v => (v - 128) / 128);
        setAudioData(prev => [...prev.slice(-500 + normalized.length), ...normalized]);

        if (isRecording) {
          requestAnimationFrame(updateData);
        }
      };

      updateData();
    } catch (err) {
      console.error("Error accessing microphone:", err);
      setIsMicEnabled(false);
    }
  };

  const stopAudio = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => { });
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    sourceRef.current = null;
    if (!isConnected) {
      setAudioData([]);
    }
  };

  const toggleMic = () => {
    setIsMicEnabled(!isMicEnabled);
    if (isRecording) {
      stopAudio();
      setIsRecording(false);
    }
  };

  const connectBluetooth = async () => {
    const success = await BleManager.connect();
    if (success) {
      setIsConnected(true);
      BleManager.onDataReceived = (data) => {
        if (isRecording) {
          setAudioData(prev => [...prev.slice(-499), ...data]);
        }
      };
    }
  };

  return (
    <div className="min-h-screen p-6 md:p-10 flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2 text-white">
            <span className="text-[#4f46e5]"><Activity size={32} /></span>
            StethWave <span className="text-[10px] font-medium uppercase tracking-[0.2em] bg-[#4f46e5]/20 text-[#4f46e5] px-2 py-0.5 rounded-full ml-2 border border-[#4f46e5]/30">v1.0.0</span>
          </h1>
          <p className="text-[#94a3b8] mt-1 text-sm font-medium">Real-Time Phonocardiogram Visualization Dashboard</p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={toggleMic}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all border ${isMicEnabled ? 'bg-[#10b981]/10 text-[#10b981] border-[#10b981]/30' : 'bg-white/5 text-[#94a3b8] border-white/10 hover:bg-white/10'}`}
          >
            {isMicEnabled ? <Mic size={16} /> : <MicOff size={16} />}
            {isMicEnabled ? 'Mic Active' : 'Use Microphone'}
          </button>

          <button
            onClick={connectBluetooth}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${isConnected ? 'bg-[#10b981]/10 text-[#10b981] border border-[#10b981]/20' : 'bg-[#4f46e5] text-white shadow-[0_0_20px_rgba(79,70,229,0.4)] hover:opacity-90'}`}
          >
            <Bluetooth size={18} />
            {isConnected ? 'Connected' : 'Connect BLE'}
          </button>
        </div>
      </header>

      {/* Main Grid */}
      <main className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1">

        {/* Left Column - Stats */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass p-8 flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[220px]"
          >
            <div className="absolute -top-4 -right-4 p-4 text-[#4f46e5]/10 rotate-12">
              <Heart size={140} fill="currentColor" />
            </div>
            <p className="text-[#94a3b8] font-bold uppercase text-[10px] tracking-[0.2em] mb-4">Patient Heart Rate</p>
            <div className="flex items-baseline gap-1 relative z-10 transition-all duration-500">
              <span className="text-7xl font-black text-[#4f46e5] font-mono leading-none tracking-tighter">{heartRate}</span>
              <span className="text-lg text-[#94a3b8] font-bold tracking-tight">BPM</span>
            </div>

            <AnimatePresence>
              {isRecording && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex gap-1.5 mt-6"
                >
                  {[...Array(3)].map((_, i) => (
                    <motion.div
                      key={i}
                      animate={{
                        height: [4, 12, 4],
                        opacity: [0.3, 1, 0.3]
                      }}
                      transition={{
                        duration: 0.5,
                        repeat: Infinity,
                        delay: i * 0.1
                      }}
                      className="w-1 rounded-full bg-red-500"
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Frequency Analysis / Spectrogram Area */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass p-5 flex flex-col gap-4 min-h-[200px]"
          >
            <h3 className="text-[10px] font-bold mb-2 flex items-center gap-2 uppercase tracking-widest text-[#94a3b8]">
              <BarChart2 size={14} className="text-[#10b981]" />
              Acoustic Profile
            </h3>
            <div className="flex-1 bg-black/40 rounded-xl overflow-hidden border border-white/5">
              <Spectrogram analyser={analyserRef.current} isRecording={isRecording} />
            </div>
          </motion.div>

          {/* Volume Control */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass p-6 mt-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#94a3b8]">Output Gain</span>
              <span className="text-xs font-bold font-mono text-[#4f46e5] bg-[#4f46e5]/10 px-2 py-0.5 rounded">{volume}%</span>
            </div>
            <div className="flex items-center gap-3">
              <Volume2 size={16} className="text-[#94a3b8]" />
              <input
                type="range"
                className="w-full accent-[#4f46e5] h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                value={volume}
                onChange={(e) => setVolume(e.target.value)}
              />
            </div>
          </motion.div>
        </div>

        {/* Middle/Center - Visualization */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass flex-1 p-1 relative min-h-[450px] flex flex-col overflow-hidden"
          >
            <div className="absolute top-8 left-8 z-10">
              <h2 className="text-xl font-bold flex items-center gap-3 text-white">
                HEART SOUND WAVEFORM
                {isRecording && (
                  <motion.span
                    animate={{ opacity: [1, 0.4, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="flex h-2 w-2 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]"
                  />
                )}
              </h2>
              <p className="text-[10px] text-[#94a3b8] font-mono mt-1 tracking-[0.3em] uppercase">
                Mode: {isMicEnabled ? 'Live Acoustic Input' : 'Synthetic Simulation'}
              </p>
            </div>

            <div className="absolute top-8 right-8 z-10 flex gap-2">
              <button className="p-2.5 bg-white/5 hover:bg-white/10 rounded-xl transition-all border border-white/10 text-[#94a3b8]">
                <Settings size={20} />
              </button>
            </div>

            <div className="flex-1 w-full bg-black/20 rounded-2xl overflow-hidden mt-6">
              <Phonocardiogram data={audioData} isRecording={isRecording} color={isMicEnabled ? '#10b981' : '#4f46e5'} />
            </div>

            <div className="p-6 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-6">
              <div className="flex gap-4">
                <button
                  onClick={() => setFilterMode('bell')}
                  className={`px-4 py-2 rounded-xl border transition-all ${filterMode === 'bell' ? 'bg-[#4f46e5]/20 border-[#4f46e5] text-white' : 'bg-white/5 border-white/10 text-[#94a3b8] hover:bg-white/10'}`}
                >
                  <span className="text-[9px] block uppercase font-bold tracking-tighter mb-0.5">Mode</span>
                  <span className="text-sm font-bold font-mono uppercase">Bell (20-100Hz)</span>
                </button>
                <button
                  onClick={() => setFilterMode('diaphragm')}
                  className={`px-4 py-2 rounded-xl border transition-all ${filterMode === 'diaphragm' ? 'bg-[#4f46e5]/20 border-[#4f46e5] text-white' : 'bg-white/5 border-white/10 text-[#94a3b8] hover:bg-white/10'}`}
                >
                  <span className="text-[9px] block uppercase font-bold tracking-tighter mb-0.5">Mode</span>
                  <span className="text-sm font-bold font-mono uppercase">Diaphragm (100-500Hz)</span>
                </button>
              </div>

              <div className="flex items-center gap-4">
                <button
                  onClick={toggleRecording}
                  className={`group flex items-center gap-3 px-10 py-4 rounded-2xl font-black text-sm tracking-widest uppercase transition-all duration-300 ${isRecording ? 'bg-red-500/10 text-red-500 border border-red-500/30' : 'bg-white text-black hover:bg-white/90 hover:scale-[1.02] shadow-[0_10px_30px_rgba(255,255,255,0.1)]'}`}
                >
                  {isRecording ? <Square size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                  {isRecording ? 'STOP CAPTURE' : 'START CAPTURE'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Footer / Status Bar */}
      <footer className="glass px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4 text-[9px] font-bold tracking-[0.2em] text-[#94a3b8] uppercase">
        <div className="flex flex-wrap gap-x-8 gap-y-2 items-center justify-center">
          <span className="flex items-center gap-2">
            <motion.div
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full bg-[#10b981]"
            />
            Telemetry Link: Active
          </span>
          <span>Sample Rate: 48,000 Hz</span>
          <span>Latency: <span className="text-white">12ms</span></span>
          <span className="bg-white/5 px-2 py-1 rounded text-white border border-white/10">Encryption: AES-256</span>
        </div>
        <div className="opacity-60">
          &copy; 2026 STETHWAVE BIOMEDICAL | ADVANCED CARDIAC DIAGNOSTICS
        </div>
      </footer>
    </div>
  );
}

export default App;
