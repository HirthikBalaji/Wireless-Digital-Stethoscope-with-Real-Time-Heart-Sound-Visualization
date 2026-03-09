# StethWave | Wireless Digital Stethoscope 

A premium, real-time heart sound visualization dashboard built for modern digital stethoscopes. Built with React, Vite, and the Web Audio API.

## 🚀 Quick Start

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Start Dev Server**:
   ```bash
   npm run dev
   ```

3. **Open Dashboard**: Navigate to `http://localhost:5173` in a Chrome or Edge browser.

---

## 🛠 Hardware Connection Guide

To connect your digital stethoscope hardware to this dashboard, follow the steps below. This software supports both **Acoustic Input (Microphone)** and **Wireless Bluetooth (BLE)**.

### 1. Connecting via Acoustic Input (3.5mm/USB)
If your stethoscope has a 3.5mm jack or USB output:
1. Connect the stethoscope to your computer's microphone/line-in port.
2. Open the dashboard and click **"Use Microphone"** in the top header.
3. Click **"START CAPTURE"**.
4. The dashboard will now visualize the live acoustic signal coming from your stethoscope.

### 2. Connecting via Wireless Bluetooth (BLE)
This dashboard is designed to work with BLE-enabled stethoscopes using the Web Bluetooth API.

#### **Device Requirements**
- The hardware must support **Bluetooth Low Energy (BLE)**.
- It should broadcast data using a standard **Heart Rate Service** (UUID: `0x180D`) or a custom **Acoustic Data Service**.

#### **Steps to Connect**
1. Click the **"Connect BLE"** button in the top right corner.
2. A browser dialog will appear listing available Bluetooth devices.
3. Select your stethoscope from the list and click **"Pair"**.
4. Once connected, the status will change to **"Connected"**, and the heart rate will be synced directly from the hardware.

> [!IMPORTANT]
> Web Bluetooth requires a secure context (HTTPS) or a local development environment (`localhost`). Ensure you are using a supported browser like Chrome, Edge, or Opera.

---

## ⚡ ESP32 Hardware Assembly (AD620 + LM358)

Using the provided components, follow this schematic to build the stethoscope amplifier and filter circuit.

### 🔋 Power Supply
- **ESP32**: Powered via USB/Power Bank.
- **Circuit**: VCC = 3.3V (from ESP32), GND = GND.
- **Reference**: Use a voltage divider (2x 10k resistors) to create 1.65V (Vref) for the op-amp biasing.

### 📍 Circuit Schematic
1. **Instrumentation Stage (AD620)**:
   - **Pins 2 & 3**: Connected to the ECG Electrodes (Contact sensors).
   - **Pin 1 & 8**: Connect a **10k Resistor** (Gain = 6x).
   - **Pin 5 (Ref)**: Connect to 1.65V reference.
   - **Pin 6 (Output)**: Signal out.

2. **Active Filter Stage (LM358 - Op-Amp 1)**:
   - Configure as a **2nd Order Low Pass Filter** (cutoff ~200Hz).
   - **R = 10k, C = 0.1uF** (standard values for heart sound range).
   - Connect AD620 Output (Pin 6) to the Filter Input.

3. **Level Shifter / Final Gain (LM358 - Op-Amp 2)**:
   - Configure as a non-inverting amplifier with a **100k Feedback Resistor** and **10k Input Resistor** for 11x gain.
   - Ensure output is biased at 1.65V.
   - **Output**: Connect to ESP32 **GPIO 34 (ADC)**.

### 📡 Components Used
| Component | Value/Type | Purpose |
| :--- | :--- | :--- |
| **Microcontroller** | ESP32 | BLE Streaming & Processing |
| **In-Amp** | AD620 | Differential Signal Amplification |
| **Op-Amp** | LM358 | Active Low Pass Filtering |
| **Resistors** | 10k, 100k, 330k | Gain Setting & Biasing |
| **Capacitors** | 10u, 1u, 0.1u, 0.33u | Filtering & Decoupling |
| **Sensors** | ECG Electrodes | Contact Vibration Detection |

---

## 📊 Dashboard Modules

### Phonocardiogram (PCG)
- **Visual**: Time-domain waveform.
- **Purpose**: Displays the "Lubb-Dupp" (S1/S2) amplitude pattern. Use this to identify murmurs or rhythm irregularities.

### Acoustic Profile (Spectrogram)
- **Visual**: Frequency-domain bar chart.
- **Purpose**: Displays the frequency content of heart sounds. Useful for distinguishing between high-frequency clicks and low-frequency gallops.

### AI Diagnostic Stats
- **BPM**: Calculated in real-time based on peak detection in the signal buffer.
- **Signal Quality**: Indicates the Signal-to-Noise Ratio (SNR) for reliable diagnosis.

---

## 🛠 Tech Stack
- **Framework**: React 18
- **Styling**: Vanilla CSS (Global) + Glassmorphism
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Signal Processing**: HTML5 Canvas + Web Audio API

---
*Developed by Software Team (RAI24056 and RAI24053) for StethWave Biomedical AI*
