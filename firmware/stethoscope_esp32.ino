/**
 * StethWave - Wireless Digital Stethoscope ESP32 Firmware
 * 
 * Hardware:
 * - ESP32
 * - AD620 (Instrumentation Amp)
 * - LM358 (Filtering & Gain)
 * 
 * Logic:
 * 1. Read Analog signal from GPIO 34 (ADC1_CH6)
 * 2. Transmit via BLE (Notify) at ~100Hz
 */

#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

BLEServer* pServer = NULL;
BLECharacteristic* pCharacteristic = NULL;
bool deviceConnected = false;
bool oldDeviceConnected = false;

// UUIDs for StethWave
#define SERVICE_UUID        "4fafc201-1fb5-459e-8fcc-c5c9c331914b"
#define CHARACTERISTIC_UUID "beb5483e-36e1-4688-b7f5-ea07361b26a8"

const int sensorPin = 34; // Analog input pin
int sensorValue = 0;

class MyServerCallbacks: public BLEServerCallbacks {
    void onConnect(BLEServer* pServer) {
      deviceConnected = true;
    };

    void onDisconnect(BLEServer* pServer) {
      deviceConnected = false;
    }
};

void setup() {
  Serial.begin(115200);

  // Create the BLE Device
  BLEDevice::init("StethWave-Sensor");

  // Create the BLE Server
  pServer = BLEDevice::createServer();
  pServer->setCallbacks(new MyServerCallbacks());

  // Create the BLE Service
  BLEService *pService = pServer->createService(SERVICE_UUID);

  // Create a BLE Characteristic
  pCharacteristic = pService->createCharacteristic(
                      CHARACTERISTIC_UUID,
                      BLECharacteristic::PROPERTY_READ   |
                      BLECharacteristic::PROPERTY_WRITE  |
                      BLECharacteristic::PROPERTY_NOTIFY |
                      BLECharacteristic::PROPERTY_INDICATE
                    );

  // Add Descriptor for Notifications
  pCharacteristic->addDescriptor(new BLE2902());

  // Start the service
  pService->start();

  // Start advertising
  BLEAdvertising *pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->addServiceUUID(SERVICE_UUID);
  pAdvertising->setScanResponse(false);
  pAdvertising->setMinPreferred(0x0);
  BLEDevice::startAdvertising();
  
  Serial.println("Waiting for a client connection to notify...");
}

void loop() {
    // Notify changed value
    if (deviceConnected) {
        sensorValue = analogRead(sensorPin);
        
        // Convert integer to string or byte array
        char txString[10];
        dtostrf(sensorValue, 1, 0, txString);
        
        pCharacteristic->setValue(txString);
        pCharacteristic->notify();
        
        // Sample at ~100Hz
        delay(10); 
    }
    
    // Disconnecting logic
    if (!deviceConnected && oldDeviceConnected) {
        delay(500); // give the bluetooth stack the chance to get things ready
        pServer->startAdvertising(); // restart advertising
        Serial.println("Start advertising");
        oldDeviceConnected = deviceConnected;
    }
    
    // Connecting logic
    if (deviceConnected && !oldDeviceConnected) {
        // do stuff on connecting
        oldDeviceConnected = deviceConnected;
    }
}
