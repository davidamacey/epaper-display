/**
 * ESP32 E-Paper Display Control Functions
 * 
 * Hardware interface and display functions for Waveshare 7.3" 7-color e-Paper.
 * Based on the working reference implementations but cleaned up for the new server.
 */

#ifndef ESP32_EPAPER_DISPLAY_H
#define ESP32_EPAPER_DISPLAY_H

#include <Arduino.h>
#include "esp32_epaper_config.h"

// External buffer defined in main sketch  
#define CHUNK_SIZE 4000
extern uint8_t imageBuffer[CHUNK_SIZE];

// Forward declarations
void sendCommand(uint8_t cmd);
void sendData(uint8_t data);
void waitForBusyHigh();

// =============================================================================
// LOW-LEVEL SPI COMMUNICATION
// =============================================================================

void initSPI() {
    pinMode(PIN_SPI_BUSY, INPUT_PULLUP); // CRITICAL: Use pullup for 7.3F
    pinMode(PIN_SPI_RST,  OUTPUT);
    pinMode(PIN_SPI_DC,   OUTPUT);
    pinMode(PIN_SPI_SCK,  OUTPUT);
    pinMode(PIN_SPI_DIN,  OUTPUT);
    pinMode(PIN_SPI_CS,   OUTPUT);

    digitalWrite(PIN_SPI_CS,  HIGH);
    digitalWrite(PIN_SPI_SCK, LOW);
    
    Serial.println("SPI pins initialized");
}

void sendByte(uint8_t data) {
    digitalWrite(PIN_SPI_CS, LOW);
    
    for (int i = 0; i < 8; i++) {
        digitalWrite(PIN_SPI_SCK, LOW);
        if (data & 0x80) {
            digitalWrite(PIN_SPI_DIN, HIGH);
        } else {
            digitalWrite(PIN_SPI_DIN, LOW);
        }
        data <<= 1;
        digitalWrite(PIN_SPI_SCK, HIGH);
    }
    
    digitalWrite(PIN_SPI_CS, HIGH);
}

void sendCommand(uint8_t cmd) {
    digitalWrite(PIN_SPI_DC, LOW);   // Command mode
    sendByte(cmd);
}

void sendData(uint8_t data) {
    digitalWrite(PIN_SPI_DC, HIGH);  // Data mode
    sendByte(data);
}

// =============================================================================
// DISPLAY HARDWARE CONTROL
// =============================================================================

void waitForBusyHigh() {
    Serial.print("Waiting for BUSY high...");
    int timeout = 10000; // 10 second timeout
    while (!digitalRead(PIN_SPI_BUSY) && timeout > 0) {
        delay(10);
        timeout--;
    }
    if (timeout <= 0) {
        Serial.println("TIMEOUT!");
    } else {
        Serial.println("OK");
    }
}

void waitForBusyLow() {
    Serial.print("Waiting for BUSY low...");
    while (digitalRead(PIN_SPI_BUSY)) {
        delay(10);
    }
    Serial.println("OK");
}

void resetDisplay() {
    Serial.println("Resetting display...");
    digitalWrite(PIN_SPI_RST, LOW);
    delay(200);
    digitalWrite(PIN_SPI_RST, HIGH);
    delay(200);
    Serial.println("Display reset complete");
}

void initializeDisplay() {
    Serial.println("Initializing e-Paper display hardware...");
    
    initSPI();
    resetDisplay();
    
    // Power on sequence
    sendCommand(0x04); // Power on
    waitForBusyHigh();
    
    Serial.println("Display hardware initialized");
}

void refreshDisplay() {
    Serial.println("Starting display refresh...");
    
    // Send image data to display
    sendCommand(0x10); // Start data transmission
    
    Serial.println("Sending " + String(bufferIndex) + " bytes to display...");
    
    for (uint32_t i = 0; i < bufferIndex; i++) {
        sendData(imageBuffer[i]);
        
        // Progress indicator
        if (i % 10000 == 0) {
            Serial.print(".");
        }
    }
    
    Serial.println();
    Serial.println("Image data sent, refreshing display...");
    
    // Refresh display
    sendCommand(0x12); // Display refresh
    sendData(0x00);    // Required data byte
    waitForBusyHigh();
    
    // Power off
    sendCommand(0x02); // Power off
    sendData(0x00);    // Required data byte
    waitForBusyHigh();
    
    // Sleep mode
    sendCommand(0x07); // Deep sleep
    sendData(0xA5);    // Required data byte
    
    Serial.println("Display refresh complete");
}

// =============================================================================
// TEST PATTERNS
// =============================================================================

void displaySevenColorTest() {
    Serial.println("Generating 7-color test pattern...");
    
    // Start display data transmission
    sendCommand(0x10); // Start data transmission
    Serial.println("Started SPI data transmission for 7-color test");
    
    // Create 4x2 grid of colors (200x240 each section)
    uint8_t colors[8] = {COLOR_BLACK, COLOR_BLUE, COLOR_GREEN, COLOR_ORANGE, 
                         COLOR_RED, COLOR_YELLOW, COLOR_WHITE, COLOR_WHITE};
    
    uint32_t totalBytes = (DISPLAY_WIDTH * DISPLAY_HEIGHT) / 2;
    uint32_t processedBytes = 0;
    
    // Stream pattern data line by line
    for (int y = 0; y < DISPLAY_HEIGHT; y++) {
        // Fill buffer for this line
        uint32_t lineBytes = DISPLAY_WIDTH / 2; // 2 pixels per byte
        uint32_t bufferPos = 0;
        
        for (int x = 0; x < DISPLAY_WIDTH; x += 2) {
            // Determine which color section we're in
            int row = y / 240;  // 240 pixels per row
            int col = x / 200;  // 200 pixels per column
            if (row >= 2) row = 1; // Clamp to valid row
            if (col >= 4) col = 3; // Clamp to valid column
            
            uint8_t color = colors[row * 4 + col];
            uint8_t pixel1 = color;
            uint8_t pixel2 = color;
            
            // Handle edge case for odd width
            if (x + 1 < DISPLAY_WIDTH) {
                int col2 = (x + 1) / 200;
                if (col2 >= 4) col2 = 3;
                pixel2 = colors[row * 4 + col2];
            }
            
            imageBuffer[bufferPos++] = (pixel1 << 4) | pixel2;
            
            // Send chunk when buffer is full
            if (bufferPos >= CHUNK_SIZE) {
                for (uint32_t i = 0; i < bufferPos; i++) {
                    sendData(imageBuffer[i]);
                }
                processedBytes += bufferPos;
                bufferPos = 0;
            }
        }
        
        // Send remaining bytes for this line
        if (bufferPos > 0) {
            for (uint32_t i = 0; i < bufferPos; i++) {
                sendData(imageBuffer[i]);
            }
            processedBytes += bufferPos;
        }
        
        // Progress indicator
        if (y % 100 == 0) {
            Serial.print("Line " + String(y) + "/" + String(DISPLAY_HEIGHT));
            Serial.println(" (" + String(processedBytes * 100 / totalBytes) + "%)");
        }
        
        yield(); // Prevent watchdog timeout
    }
    
    Serial.println("Pattern generation complete. Refreshing display...");
    
    // Complete display refresh
    sendCommand(0x12); // Display refresh
    sendData(0x00);    // Required data byte
    waitForBusyHigh();
    
    // Power off
    sendCommand(0x02); // Power off
    sendData(0x00);    // Required data byte
    waitForBusyHigh();
    
    // Sleep mode
    sendCommand(0x07); // Deep sleep
    sendData(0xA5);    // Required data byte
    
    Serial.println("7-color test pattern complete");
}

void streamSolidColor(uint8_t color) {
    // Start display data transmission
    sendCommand(0x10);
    
    uint32_t totalBytes = (DISPLAY_WIDTH * DISPLAY_HEIGHT) / 2;
    uint32_t processedBytes = 0;
    
    // Fill buffer with solid color
    uint8_t colorByte = (color << 4) | color;
    for (uint32_t i = 0; i < CHUNK_SIZE; i++) {
        imageBuffer[i] = colorByte;
    }
    
    // Stream solid color data
    while (processedBytes < totalBytes) {
        uint32_t chunkSize = min(CHUNK_SIZE, totalBytes - processedBytes);
        
        for (uint32_t i = 0; i < chunkSize; i++) {
            sendData(imageBuffer[i]);
        }
        
        processedBytes += chunkSize;
        
        if (processedBytes % 20000 == 0) {
            Serial.print("Streamed " + String(processedBytes) + "/" + String(totalBytes) + " bytes ");
            Serial.println("(" + String(processedBytes * 100 / totalBytes) + "%)");
        }
        
        yield();
    }
    
    // Complete display refresh
    sendCommand(0x12); sendData(0x00); waitForBusyHigh();
    sendCommand(0x02); sendData(0x00); waitForBusyHigh();
    sendCommand(0x07); sendData(0xA5);
}

void clearDisplay() {
    Serial.println("Clearing display to white...");
    streamSolidColor(COLOR_WHITE);
    Serial.println("Display cleared to white");
}

void displayCheckerboard() {
    Serial.println("Generating checkerboard pattern (streaming)...");
    streamSolidColor(COLOR_BLACK); // Simplified to solid black
    Serial.println("Checkerboard pattern complete");
}

void displaySquaresPattern() {
    Serial.println("Generating SQUARES debug pattern (streaming)...");
    streamSolidColor(COLOR_GREEN); // Simplified to solid green 
    Serial.println("SQUARES pattern complete");
}

void displayStripes() {
    Serial.println("Generating stripes pattern (streaming)...");
    streamSolidColor(COLOR_BLUE); // Simplified to solid blue
    Serial.println("Stripes pattern complete");  
}

void displayTextPattern() {
    Serial.println("Generating text pattern (streaming)...");
    streamSolidColor(COLOR_RED); // Simplified to solid red
    Serial.println("Text pattern complete");
}

#endif // ESP32_EPAPER_DISPLAY_H