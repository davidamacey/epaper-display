/**
 * ESP32 E-Paper Display Server
 * 
 * Clean implementation that works with the standalone HTML frontend.
 * This file should be opened as a separate Arduino project.
 * 
 * Setup:
 * 1. Open this file in Arduino IDE (it will create its own project folder)
 * 2. Copy the .h files to the same folder 
 * 3. Configure WiFi in esp32_epaper_config.h
 * 4. Upload to ESP32
 */

#include <WiFi.h>
#include <WebServer.h>
#include "esp32_epaper_config.h"
#include "esp32_epaper_display.h"

// Web server on port 80
WebServer server(80);

// Streaming buffer approach - process in chunks to avoid large allocations
#define CHUNK_SIZE 4000  // 4KB chunks - much more manageable
uint8_t imageBuffer[CHUNK_SIZE];
uint32_t totalImageSize = DISPLAY_WIDTH * DISPLAY_HEIGHT / 2; // 192KB total
uint32_t receivedBytes = 0;
String pendingImageData = "";
bool uploadInProgress = false;

void setup() {
    Serial.begin(115200);
    delay(1000);
    
    Serial.println("=== ESP32 E-Paper Display Server ===");
    Serial.println("Using streaming buffer approach");
    Serial.println("Chunk size: " + String(CHUNK_SIZE) + " bytes");
    Serial.println("Total image size: " + String(totalImageSize) + " bytes");
    Serial.println("Free heap: " + String(ESP.getFreeHeap()) + " bytes");
    
    Serial.println("Initializing display hardware...");
    
    // Initialize e-Paper display
    initializeDisplay();
    
    Serial.println("Connecting to WiFi...");
    Serial.println("SSID: " WIFI_SSID);
    
    // Connect to WiFi
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    while (WiFi.status() != WL_CONNECTED) {
        delay(1000);
        Serial.print(".");
    }
    
    Serial.println();
    Serial.println("WiFi connected!");
    Serial.print("IP address: ");
    Serial.println(WiFi.localIP());
    Serial.println("Update your standalone HTML to use this IP address");
    
    // Setup HTTP endpoints
    setupServerRoutes();
    
    server.begin();
    Serial.println("HTTP server started on port 80");
    Serial.println("Ready to accept requests from standalone interface");
}

void loop() {
    server.handleClient();
    delay(10);
}

void setupServerRoutes() {
    // CORS headers for all requests
    server.onNotFound([]() {
        setCORSHeaders();
        server.send(404, "text/plain", "Not Found");
    });
    
    // Handle preflight OPTIONS requests
    server.on("/", HTTP_OPTIONS, []() {
        setCORSHeaders();
        server.send(200, "text/plain", "OK");
    });
    
    // Display initialization
    server.on("/EPDa_", HTTP_POST, []() {
        Serial.println("EPD Initialize command received");
        setCORSHeaders();
        
        initializeDisplay();
        clearDisplayBuffer();
        
        server.send(200, "text/plain", "EPD Initialized");
        Serial.println("Display initialized");
    });
    
    // Load image data
    server.on("/LOAD_", HTTP_POST, handleImageLoad);
    
    // Show/refresh display
    server.on("/SHOW_", HTTP_POST, []() {
        Serial.println("SHOW command received");
        setCORSHeaders();
        
        Serial.println("Starting streaming display refresh...");
        streamImageToDisplay();
        
        server.send(200, "text/plain", "Display refreshed");
        Serial.println("Display refresh complete");
    });
    
    // Test patterns
    server.on("/TEST_", HTTP_POST, []() {
        Serial.println("TEST command - 7-color test pattern");
        setCORSHeaders();
        
        displaySevenColorTest();
        
        server.send(200, "text/plain", "7-Color test displayed");
        Serial.println("7-color test pattern complete");
    });
    
    server.on("/CLEAR_", HTTP_POST, []() {
        Serial.println("CLEAR command");
        setCORSHeaders();
        
        clearDisplay();
        
        server.send(200, "text/plain", "Display cleared");
        Serial.println("Display cleared to white");
    });
    
    server.on("/CHECKERBOARD_", HTTP_POST, []() {
        Serial.println("CHECKERBOARD test pattern");
        setCORSHeaders();
        
        displayCheckerboard();
        
        server.send(200, "text/plain", "Checkerboard displayed");
        Serial.println("Checkerboard pattern complete");
    });
    
    server.on("/SQUARES_", HTTP_POST, []() {
        Serial.println("SQUARES debug pattern");
        setCORSHeaders();
        
        displaySquaresPattern();
        
        server.send(200, "text/plain", "SQUARES pattern displayed");
        Serial.println("SQUARES debug pattern complete");
    });
    
    server.on("/STRIPES_", HTTP_POST, []() {
        Serial.println("STRIPES test pattern");
        setCORSHeaders();
        
        displayStripes();
        
        server.send(200, "text/plain", "Stripes displayed");
        Serial.println("Stripes pattern complete");
    });
    
    server.on("/TEXT_", HTTP_POST, []() {
        Serial.println("TEXT test pattern");
        setCORSHeaders();
        
        displayTextPattern();
        
        server.send(200, "text/plain", "Text displayed");
        Serial.println("Text pattern complete");
    });
}

void setCORSHeaders() {
    server.sendHeader("Access-Control-Allow-Origin", "*");
    server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
}

void handleImageLoad() {
    setCORSHeaders();
    
    if (server.hasArg("plain")) {
        String body = server.arg("plain");
        Serial.println("Received image data, length: " + String(body.length()));
        
        if (body.length() == 0) {
            server.send(400, "text/plain", "No data received");
            return;
        }
        
        // Store the encoded data for streaming processing
        pendingImageData = body;
        receivedBytes = 0;
        
        Serial.println("Image data stored for streaming processing");
        server.send(200, "text/plain", "Image data received");
        
    } else {
        server.send(400, "text/plain", "No data in request body");
        Serial.println("No data found in request body");
    }
}

void streamImageToDisplay() {
    if (pendingImageData.length() == 0) {
        Serial.println("No pending image data");
        return;
    }
    
    Serial.println("Starting streaming display refresh...");
    Serial.println("Encoded data length: " + String(pendingImageData.length()));
    
    // Validate data length
    if (pendingImageData.length() % 2 != 0) {
        Serial.println("Error: Encoded data length must be even");
        return;
    }
    
    uint32_t totalBytes = pendingImageData.length() / 2;
    Serial.println("Total bytes to stream: " + String(totalBytes));
    
    // Start display data transmission
    sendCommand(0x10); // Start data transmission
    Serial.println("Started SPI data transmission");
    
    // Stream data in chunks
    uint32_t processedBytes = 0;
    while (processedBytes < totalBytes) {
        uint32_t chunkBytes = min(CHUNK_SIZE, totalBytes - processedBytes);
        
        // Decode chunk
        for (uint32_t i = 0; i < chunkBytes; i++) {
            uint32_t dataIndex = (processedBytes + i) * 2;
            char c1 = pendingImageData[dataIndex];
            char c2 = pendingImageData[dataIndex + 1];
            
            // Convert 'a'-'p' encoding back to 4-bit values
            uint8_t low = (c1 - 'a') & 0x0F;
            uint8_t high = (c2 - 'a') & 0x0F;
            
            // Reconstruct byte: high nibble | low nibble
            imageBuffer[i] = (high << 4) | low;
            
            // Debug first few bytes
            if (processedBytes + i < 10) {
                Serial.println("Byte " + String(processedBytes + i) + ": '" + c1 + c2 + "' -> 0x" + 
                              String(imageBuffer[i], HEX));
            }
        }
        
        // Send chunk to display
        for (uint32_t i = 0; i < chunkBytes; i++) {
            sendData(imageBuffer[i]);
        }
        
        processedBytes += chunkBytes;
        
        // Progress indicator
        if (processedBytes % 10000 == 0) {
            Serial.print("Streamed " + String(processedBytes) + "/" + String(totalBytes) + " bytes ");
            Serial.println("(" + String(processedBytes * 100 / totalBytes) + "%)");
        }
        
        // Yield to prevent watchdog timeout
        yield();
    }
    
    Serial.println("Streaming complete. Total bytes sent: " + String(processedBytes));
    
    // Complete display refresh
    Serial.println("Refreshing display...");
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
    
    Serial.println("Streaming display refresh complete");
    
    // Clear pending data
    pendingImageData = "";
}

void clearDisplayBuffer() {
    // Clear buffer to white (0x11 = white pixels)
    for (uint32_t i = 0; i < CHUNK_SIZE; i++) {
        imageBuffer[i] = 0x11; // Both pixels white
    }
    Serial.println("Display buffer cleared to white");
}