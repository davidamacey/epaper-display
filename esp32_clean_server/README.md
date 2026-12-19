# ESP32 E-Paper Server - Clean Implementation

This is a standalone ESP32 project that works with the validated standalone HTML frontend.

## Setup Instructions

### 1. Arduino IDE Setup
```bash
# Open Arduino IDE
# Go to File → Open → Select esp32_clean_server.ino
# Arduino IDE will automatically create a project folder and copy the files
```

### 2. WiFi Configuration
- The WiFi credentials are set in `esp32_epaper_config.h`
- Copy esp32_epaper_config.h.example to esp32_epaper_config.h and set your own SSID and password (the real file is gitignored)
- Update these if needed for your network

### 3. Hardware Connections
Connect ESP32 to Waveshare 7.3" e-Paper display:
- Pin 13 → SCK (SPI Clock)
- Pin 14 → DIN (SPI Data)
- Pin 15 → CS (Chip Select) 
- Pin 25 → BUSY (with pullup resistor)
- Pin 26 → RST (Reset)
- Pin 27 → DC (Data/Command)

### 4. Upload Process
1. Select ESP32 board in Arduino IDE (Tools → Board → ESP32 Arduino)
2. Connect ESP32 via USB
3. Select correct COM port
4. Click Upload (Ctrl+U)
5. Monitor Serial output at 115200 baud

### 5. Frontend Configuration
1. Start standalone frontend: `cd standalone && python3 serve.py`
2. Open http://localhost:8080 in browser
3. Change IP address to your ESP32's IP (shown in Serial Monitor)
4. Test patterns and image uploads will now go to ESP32 hardware

## File Structure
- `esp32_clean_server.ino` - Main Arduino sketch
- `esp32_epaper_config.h` - Configuration (WiFi, pins, colors)
- `esp32_epaper_display.h` - Display control functions
- `README.md` - This file

## Features
- **HTTP Server**: Accepts requests from standalone HTML frontend
- **CORS Enabled**: Allows cross-origin requests from localhost
- **Test Patterns**: All patterns (7-colors, checkerboard, squares, stripes, text)
- **Image Upload**: Decodes 'a'-'p' encoded data from frontend
- **Debug Logging**: Serial output for monitoring operations

## Usage
1. **Test Patterns**: Click any test button in frontend - pattern displays on ESP32
2. **Image Upload**: Upload image in frontend, click "Upload image" - sends to ESP32
3. **Serial Monitor**: Watch ESP32 operations and debug info
4. **Mode Switching**: Change IP address in frontend to switch between standalone and ESP32

## Expected Serial Output
```
=== ESP32 E-Paper Display Server ===
Initializing display hardware...
SPI pins initialized
Resetting display...
Display reset complete
Connecting to WiFi...
SSID: <your-ssid>
...
WiFi connected!
IP address: <esp32-ip>
Update your standalone HTML to use this IP address
HTTP server started on port 80
Ready to accept requests from standalone interface
```

## Troubleshooting
- **Compilation errors**: Make sure all .h files are in the same folder as .ino
- **WiFi connection**: Check SSID/password in esp32_epaper_config.h
- **Display issues**: Verify SPI wiring and BUSY pin pullup
- **HTTP errors**: Check CORS settings and IP address in frontend

## Differences from Original
- **Separate project**: No conflicts with existing epaper-display.ino
- **Clean codebase**: Focused on 7.3" 7-color display only  
- **WebServer library**: Uses proper HTTP server instead of WiFiServer
- **Validated encoding**: Uses proven 'a'-'p' encoding from standalone
- **CORS support**: Works with browser-based frontend