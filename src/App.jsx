import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Activity, Bluetooth, Play, Square, Settings, Volume2,
  Shield, Heart, Mic, MicOff, BarChart2, Zap,
  Info, Bell, Triangle, Layers, Cpu, Battery, SignalHigh
} from 'lucide-react';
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

  // Memoized filter labels for stability
  const filterOptions = useMemo(() => [
    { id: 'bell', label: 'BELL', freq: '20-100Hz', icon: <Bell size={14} /> },
    { id: 'diaphragm', label: 'DIAPHRAGM', freq: '100-500Hz', icon: <Triangle size={14} /> }
  ], []);

  useEffect(() => {
    if (biquadFilterRef.current && audioContextRef.current) {
      if (filterMode === 'bell') {
        biquadFilterRef.current.type = 'lowpass';
        biquadFilterRef.current.frequency.setTargetAtTime(100, audioContextRef.current.currentTime, 0.1);
      } else {
        biquadFilterRef.current.type = 'bandpass';
        biquadFilterRef.current.frequency.setTargetAtTime(250, audioContextRef.current.currentTime, 0.1);
        biquadFilterRef.current.Q.setTargetAtTime(1, audioContextRef.current.currentTime, 0.1);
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
      setAudioData(prev => [...prev.slice(-250 + newData.length), ...newData]);
      if (Math.random() > 0.98) setHeartRate(prev => Math.max(60, Math.min(100, prev + (Math.random() > 0.5 ? 1 : -1))));
    }, 45);
  };

  const startRealAudio = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();

      sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
      biquadFilterRef.current = audioContextRef.current.createBiquadFilter();
      analyserRef.current = audioContextRef.current.createAnalyser();

      if (filterMode === 'bell') {
        biquadFilterRef.current.type = 'lowpass';
        biquadFilterRef.current.frequency.setValueAtTime(100, audioContextRef.current.currentTime);
      } else {
        biquadFilterRef.current.type = 'bandpass';
        biquadFilterRef.current.frequency.setValueAtTime(250, audioContextRef.current.currentTime);
      }

      sourceRef.current.connect(biquadFilterRef.current);
      biquadFilterRef.current.connect(analyserRef.current);

      analyserRef.current.fftSize = 512;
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
    <div className="min-h-screen medical-grid flex flex-col p-4 md:p-10 gap-8 max-w-[1600px] mx-auto overflow-hidden text-text-primary">

      {/* --- Refined Header (No Shaking) --- */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 glass rounded-2xl flex items-center justify-center text-primary border-primary/20 glow-blue">
            <Activity size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight flex items-center gap-2">
              STETH<span className="text-primary">WAVE</span>
              <span className="text-[9px] font-bold uppercase tracking-[0.3em] bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20 ml-2">v1.2 Stable</span>
            </h1>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted mt-0.5">High-Precision Acoustic Diagnostics</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="hidden lg:flex items-center gap-6 px-6 py-2.5 glass rounded-xl text-[10px] font-black uppercase tracking-widest text-text-secondary">
            <span className="flex items-center gap-2 border-r border-white/5 pr-6"><Cpu size={14} className="text-primary" /> CORELINK_7</span>
            <span className="flex items-center gap-2 border-r border-white/5 pr-6"><Battery size={14} className="text-accent" /> PWR: 92%</span>
            <span className="flex items-center gap-2"><SignalHigh size={14} className="text-primary" /> SYNC: -38dB</span>
          </div>

          <button
            onClick={toggleMic}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider border transition-standard ${isMicEnabled ? 'bg-accent/10 text-accent border-accent/20' : 'bg-white/5 text-text-muted border-white/5 hover:bg-white/10 hover:border-white/20'}`}
          >
            {isMicEnabled ? <Mic size={16} /> : <MicOff size={16} />}
            {isMicEnabled ? 'ACCOUSTIC_ON' : 'ACCOUSTIC_OFF'}
          </button>

          <button
            onClick={connectBluetooth}
            className={`flex items-center gap-3 px-8 py-4 rounded-xl text-xs font-black uppercase tracking-widest ${isConnected ? 'bg-accent/20 text-accent border border-accent/40' : 'bg-primary text-white shadow-lg hover:shadow-primary/40 transform hover:-translate-y-0.5'}`}
          >
            <Bluetooth size={18} />
            {isConnected ? 'NODE_ACTIVE' : 'LINK_NODE'}
          </button>
        </div>
      </motion.header>

      {/* --- Main Dashboard Content --- */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 min-h-0">

        {/* Sidebar (4 cols) - Precision Stats */}
        <div className="lg:col-span-4 flex flex-col gap-8">

          {/* Heart Rate Master Card - Stable Animation */}
          <motion.div
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="glass p-8 relative overflow-hidden group flex flex-col justify-center border-l-4 border-l-primary"
          >
            <div className="absolute -top-10 -right-10 p-8 text-primary/5 group-hover:text-primary/10 transition-colors duration-1000">
              <Heart size={240} fill="currentColor" />
            </div>

            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-1.5 h-1.5 rounded-full bg-danger animate-stable-pulse" />
                <p className="text-[10px] font-black uppercase tracking-[0.4em] text-text-muted">Real-Time Telemetry</p>
              </div>

              <div className="flex items-baseline gap-3">
                <span className="text-8xl font-black text-white leading-none font-display tracking-tighter">
                  {heartRate}
                </span>
                <div className="flex flex-col">
                  <span className="text-primary font-black text-2xl leading-none">BPM</span>
                  <span className="text-text-muted text-[10px] font-bold mt-1 uppercase tracking-widest">Normal Rhythm</span>
                </div>
              </div>

              {/* Stabilized Progress Bar */}
              <div className="mt-10 flex gap-1.5">
                {[...Array(24)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{
                      height: isRecording ? [4, Math.random() * 16 + 4, 4] : 4,
                      opacity: isRecording ? [0.3, 1, 0.3] : 0.2
                    }}
                    transition={{
                      duration: 0.8,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: i * 0.04
                    }}
                    className="flex-1 rounded-full bg-primary"
                  />
                ))}
              </div>
            </div>
          </motion.div>

          {/* Logic Diagnostics */}
          <motion.div
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="glass p-8 flex-1 flex flex-col gap-8"
          >
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-black uppercase tracking-[0.3em] flex items-center gap-3">
                <BarChart2 size={16} className="text-primary" />
                Signal Intelligence
              </h3>
              <Info size={14} className="text-text-muted cursor-help" />
            </div>

            <div className="space-y-10 mt-4">
              <div className="group">
                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-[0.2em] mb-4">
                  <span className="text-text-secondary flex items-center gap-2">
                    <Zap size={12} className="text-accent" /> DSP Accuracy
                  </span>
                  <span className="text-accent font-mono">99.2%</span>
                </div>
                <div className="w-full bg-white/5 h-1.5 rounded-full p-[1px] border border-white/5">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: isRecording ? '99.2%' : '5%' }}
                    className="bg-accent h-full rounded-full glow-green transition-standard"
                  />
                </div>
              </div>

              <div className="group">
                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-[0.2em] mb-4">
                  <span className="text-text-secondary flex items-center gap-2">
                    <Layers size={12} className="text-primary" /> Wave Interpolation
                  </span>
                  <span className="text-primary font-mono uppercase">Optimized</span>
                </div>
                <div className="w-full bg-white/5 h-1.5 rounded-full p-[1px] border border-white/5">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: isRecording ? '88%' : '10%' }}
                    className="bg-primary h-full rounded-full glow-blue transition-standard"
                  />
                </div>
              </div>
            </div>

            <div className="mt-auto grid grid-cols-2 gap-4">
              <div className="p-5 glass border-white/5 bg-white/[0.02]">
                <span className="text-[9px] font-bold text-text-muted uppercase tracking-[0.2em] block mb-2">Smoothing</span>
                <span className="text-sm font-black text-white font-mono">0.85 η</span>
              </div>
              <div className="p-5 glass border-primary/20 bg-primary/5">
                <span className="text-[9px] font-bold text-primary uppercase tracking-[0.2em] block mb-2">Sync Mode</span>
                <span className="text-sm font-black text-white font-mono uppercase">Buffered</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Visualization Hub (8 cols) - Modern & Solid */}
        <div className="lg:col-span-8 flex flex-col gap-8 min-h-0">

          {/* Waveform Card - High-End Rendering */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="glass flex-[2.5] relative min-h-[500px] flex flex-col overflow-hidden border-t-4 border-t-primary"
          >
            <div className="absolute inset-0 medical-grid opacity-10 pointer-events-none" />

            {/* Precision Toolbar */}
            <div className="px-8 py-6 flex justify-between items-center z-10 bg-gradient-to-b from-bg-darker/80 to-transparent">
              <div>
                <h2 className="text-xl font-black text-white tracking-tight uppercase flex items-center gap-4">
                  PHONOCARDIOGRAM
                  <AnimatePresence>
                    {isRecording && (
                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="flex items-center gap-2 px-3 py-1 bg-danger/10 text-danger text-[10px] font-black rounded-lg border border-danger/20"
                      >
                        <div className="w-1.5 h-1.5 rounded-full bg-danger animate-stable-pulse" /> LIVE_STREAM
                      </motion.div>
                    )}
                  </AnimatePresence>
                </h2>
                <div className="flex gap-6 mt-1.5">
                  <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${filterMode === 'bell' ? 'bg-primary' : 'bg-accent'}`} />
                    <p className="text-[9px] text-text-muted font-black tracking-[0.2em] uppercase">
                      Profile: <span className="text-white">{filterMode === 'bell' ? 'Valve Isolator' : 'Vascular Clarity'}</span>
                    </p>
                  </div>
                  <p className="text-[9px] text-text-muted font-black tracking-[0.2em] uppercase">
                    Capture: <span className="text-white font-mono">16-BIT_PCM</span>
                  </p>
                </div>
              </div>

              <button className="w-10 h-10 glass hover:bg-white/10 rounded-xl flex items-center justify-center text-text-muted transition-standard">
                <Settings size={18} />
              </button>
            </div>

            {/* Smooth Canvas Area */}
            <div className="flex-1 w-full relative group bg-black/20">
              <Phonocardiogram
                data={audioData}
                isRecording={isRecording}
                color={isMicEnabled ? '#10b981' : '#4f46e5'}
              />
            </div>

            {/* Control Interface - Floating & Clean */}
            <div className="px-8 py-8 glass border-none flex flex-col sm:flex-row justify-between items-center gap-8 relative z-10 bg-white/[0.02]">
              <div className="flex flex-col gap-4 w-full sm:w-auto">
                <span className="text-[10px] font-black text-text-muted uppercase tracking-[0.3em]">Module Configuration</span>
                <div className="flex gap-4">
                  {filterOptions.map(mode => (
                    <button
                      key={mode.id}
                      onClick={() => setFilterMode(mode.id)}
                      className={`flex flex-col items-center justify-center w-32 h-24 rounded-2xl border transition-standard group ${filterMode === mode.id ? 'bg-primary border-primary text-white glow-blue' : 'bg-white/5 border-white/5 text-text-muted hover:border-white/20'}`}
                    >
                      <span className={`mb-3 transition-transform duration-500 ${filterMode === mode.id ? 'scale-110' : 'group-hover:scale-110'}`}>
                        {mode.icon}
                      </span>
                      <span className="text-[11px] font-black leading-none tracking-widest">{mode.label}</span>
                      <span className="text-[8px] font-bold mt-2 opacity-60 tracking-widest">{mode.freq}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col items-end gap-8 w-full sm:w-auto">
                <div className="flex items-center gap-4 w-full sm:w-72 group">
                  <Volume2 size={18} className="text-text-muted group-hover:text-primary transition-colors" />
                  <input
                    type="range"
                    className="w-full accent-primary h-1 bg-white/10 rounded-full appearance-none cursor-pointer"
                    value={volume}
                    onChange={(e) => setVolume(e.target.value)}
                  />
                  <span className="text-[11px] font-black font-mono text-primary w-10 text-right">{volume}%</span>
                </div>

                <button
                  onClick={toggleRecording}
                  className={`relative flex items-center justify-center gap-4 px-12 py-5 rounded-2xl font-black text-sm tracking-[0.3em] uppercase transition-standard ${isRecording ? 'bg-danger/20 text-danger border-2 border-danger/40' : 'bg-white text-black hover:bg-white/90 transform hover:-translate-y-1'}`}
                >
                  {isRecording ? <Square size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-1" />}
                  {isRecording ? 'HALT STREAM' : 'START LINK'}
                </button>
              </div>
            </div>
          </motion.div>

          {/* Spectrogram - Stabilized Dynamics */}
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.6 }}
            className="glass p-7 h-[240px] flex flex-col border-r-4 border-r-accent"
          >
            <div className="flex justify-between items-center mb-5 px-2">
              <h3 className="text-xs font-black uppercase tracking-[0.3em] text-text-secondary flex items-center gap-3">
                <BarChart2 size={16} className="text-accent" />
                FREQUENCY SPECTRUM
              </h3>
              <div className="flex items-center gap-4 text-[9px] font-black text-text-muted tracking-widest uppercase">
                <span>FFT: 512 pts</span>
                <span className="w-1 h-1 rounded-full bg-white/20" />
                <span>Gain: Auto</span>
              </div>
            </div>
            <div className="flex-1 bg-black/40 rounded-2xl overflow-hidden border border-white/5 relative">
              <Spectrogram analyser={analyserRef.current} isRecording={isRecording} />
            </div>
          </motion.div>
        </div>
      </main>

      {/* --- Unit Status Bar --- */}
      <motion.footer
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.6 }}
        className="glass px-10 py-6 flex flex-col md:flex-row justify-between items-center gap-6"
      >
        <div className="flex flex-wrap gap-x-12 gap-y-4 items-center justify-center text-[10px] font-black tracking-[0.3em] text-text-muted uppercase">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-accent animate-stable-pulse" />
            LINK_STATUS: <span className="text-white">STABLE</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-primary opacity-60">SR:</span>
            <span className="text-white font-mono">48,000_HZ</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-primary opacity-60">BUF:</span>
            <span className="text-white font-mono">OK</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-primary opacity-60">DSP:</span>
            <span className="text-white bg-white/5 px-3 py-1 rounded-lg">ACTIVE</span>
          </div>
        </div>

        <div className="text-[10px] font-bold text-text-muted/40 tracking-[0.2em] uppercase">
          StethWave Logic • &copy; 2026 RAI_SYSTEMS
        </div>
      </motion.footer>
    </div>
  );
}

export default App;
