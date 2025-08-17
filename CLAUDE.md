# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an ESP32 WiFi-enabled e-Paper display controller for the Waveshare 7.3" 7-color e-Paper display. The device creates a web server that allows users to upload and display images through a browser interface.

## Hardware Configuration

- **Target Platform**: ESP32 (not ESP8266)
- **Display**: Waveshare 7.3" 7-color e-Paper (800×480 resolution)
- **Connection**: WiFi-based web server on port 80

### Pin Configuration (epd_minimal.h:12-17)
```
PIN_SPI_SCK  = 13  // SPI Clock
PIN_SPI_DIN  = 14  // SPI Data In  
PIN_SPI_CS   = 15  // SPI Chip Select
PIN_SPI_BUSY = 25  // Display Busy Signal (INPUT_PULLUP)
PIN_SPI_RST  = 26  // Display Reset
PIN_SPI_DC   = 27  // Data/Command Select
```

## Build and Upload

This is an Arduino IDE project for ESP32:

1. **Setup**: Copy `config.h.example` to `config.h` and configure WiFi credentials
2. **Build**: Open `epaper-display.ino` in Arduino IDE with ESP32 board selected  
3. **Upload**: Use Arduino IDE upload function (Ctrl+U)
4. **Monitor**: Use Serial Monitor at 115200 baud for debugging

## Code Architecture

### Core Files
- `epaper-display.ino` - Main entry point with setup() and loop()
- `srvr.h` - WiFi server implementation and HTTP request handling  
- `epd_minimal.h` - Core SPI communication and display management layer
- `epd7in3f.h` - 7.3" 7-color display hardware-specific functions
- `buff.h` - POST request data buffer and image data parsing
- `html.h`, `css.h`, `scripts.h` - Web interface components

### Development Tools
- `standalone/` - Clean HTML/JS for local testing to understand processing outside .h files
- `test-js/` - Node.js environment to validate JavaScript color processing against Python motorcycle reference
- `venv/` - Python virtual environment for image processing tools (should be in .gitignore)

### Reference Implementations
- `reference-waveshare/epd7in3f/` - Original Waveshare 7.3" display example code (direct SPI, C++ class-based)
- `reference-waveshare/esp32wifi-html-example/` - Original Waveshare ESP32 WiFi + HTML system (multi-display support)

### Key Architecture Patterns

**Single Display Support**: Code is simplified to support only 7.3" 7-color display (EPD_dispMass[0])

**Image Data Flow**:
1. Browser uploads image via POST request 
2. Data accumulated in Buff__bufArr[] buffer
3. EPD_loadG() processes and sends data to display
4. EPD_7IN3F_Show() triggers display refresh

**Web Server Commands**:
- `EPD` - Initialize display
- `LOAD` - Load image data to display  
- `NEXT` - Select next data channel (unused for 7-color)
- `SHOW` - Refresh display and power down
- `TEST` - Display 7-color test pattern
- `CLEAR` - Clear display to white
- `CHECKERBOARD` - Display checkerboard test pattern
- `STRIPES` - Display vertical color stripes
- `TEXT` - Display text test pattern  
- `IMAGE` - Display pre-loaded motorcycle test image

**Color Encoding**: 7-color display uses 4-bit values per pixel:
- Black: 0x0, White: 0x1, Green: 0x2, Blue: 0x3
- Red: 0x4, Yellow: 0x5, Orange: 0x6

## Development Notes

- **No Traditional Build System**: Uses Arduino IDE compilation
- **No Package Manager**: Dependencies are minimal (WiFi, SPI libraries)  
- **Serial Debugging**: Extensive Serial.print() statements for troubleshooting
- **Memory Constraints**: Uses static arrays and careful memory management
- **Reference Code**: `reference-waveshare/` contains original Waveshare examples

### Project Evolution

This project combines two Waveshare reference implementations:

1. **`reference-waveshare/epd7in3f/`** - Direct 7.3" display control (working hardware interface)
2. **`reference-waveshare/esp32wifi-html-example/`** - ESP32 WiFi + HTML interface (multi-display system)

**Key Integration Challenges**:
- Original WiFi example supported 15+ displays, simplified to 7.3" only
- Added 6 new test endpoints not in original Waveshare code  
- C++ class-based display code converted to C function-based for WiFi integration
- External configuration system added (original had hardcoded WiFi credentials)

### Current Issues & Solutions

**JavaScript Integration Problems**:
- Issue: C string escaping in `scripts.h` causes JavaScript syntax errors
- Solution: Use `standalone/` folder for clean development, copy fixes back
- Testing: Node.js environment in `test-js/` for algorithm validation

**Image Upload Reliability**:  
- Issue: Upload process fails intermittently due to encoding problems
- Status: Test endpoints work reliably, image processing has issues
- Debug: Use browser dev tools with standalone interface

## Configuration Requirements

Must create `config.h` from `config.h.example` with:
- WiFi SSID and password
- Optional static IP configuration
- Network settings (gateway, subnet, DNS)