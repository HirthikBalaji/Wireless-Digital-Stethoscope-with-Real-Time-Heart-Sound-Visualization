// UUIDs must match the ESP32 firmware
const STETH_SERVICE_UUID = "4fafc201-1fb5-459e-8fcc-c5c9c331914b";
const STETH_CHARACTERISTIC_UUID = "beb5483e-36e1-4688-b7f5-ea07361b26a8";

class BleManager {
    constructor() {
        this.device = null;
        this.characteristic = null;
        this.onDataReceived = null;
    }

    async connect() {
        try {
            console.log("Requesting Bluetooth Device...");
            this.device = await navigator.bluetooth.requestDevice({
                filters: [{ services: [STETH_SERVICE_UUID] }]
            });

            console.log("Connecting to GATT Server...");
            const server = await this.device.gatt.connect();

            console.log("Getting Service...");
            const service = await server.getPrimaryService(STETH_SERVICE_UUID);

            console.log("Getting Characteristic...");
            this.characteristic = await service.getCharacteristic(STETH_CHARACTERISTIC_UUID);

            await this.characteristic.startNotifications();
            this.characteristic.addEventListener('characteristicvaluechanged', (event) => {
                const value = new TextDecoder().decode(event.target.value);
                const numericValue = (parseInt(value) - 2048) / 2048; // Normalize ADC 0-4095 to -1 to 1
                if (this.onDataReceived) {
                    this.onDataReceived([numericValue]);
                }
            });

            console.log("Notifications started.");
            return true;
        } catch (error) {
            console.error("Bluetooth Connection Error: ", error);
            return false;
        }
    }

    disconnect() {
        if (this.device && this.device.gatt.connected) {
            this.device.gatt.disconnect();
        }
    }
}

export default new BleManager();
