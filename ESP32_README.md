# ESP32 E-Paper Display Server

Clean ESP32 implementation that works with the validated standalone HTML frontend.

## Quick Start

### 1. Hardware Setup
- ESP32 development board
- Waveshare 7.3" 7-color e-Paper display (800×480)
- Wiring as per pin configuration in `esp32_epaper_config.h`

### 2. Software Setup

```bash
# 1. Configure WiFi
cp esp32_config.h.example esp32_epaper_config.h
# Edit esp32_epaper_config.h with your WiFi credentials

# 2. Upload to ESP32 using Arduino IDE
# - Open esp32_epaper_server.ino
# - Select ESP32 board
# - Upload sketch
```

### 3. Frontend Configuration

```bash
# 1. Start standalone frontend
cd standalone/
python3 serve.py

# 2. Update IP address in browser
# - Open http://localhost:8080
# - Change IP address field to your ESP32's IP
# - ESP32 IP is shown in Serial Monitor after WiFi connection
```

## Architecture

### ESP32 Backend (`esp32_epaper_server.ino`)
- **HTTP Server**: Receives commands from standalone frontend
- **CORS Support**: Allows cross-origin requests from frontend
- **Image Decoding**: Converts 'a'-'p' encoded data to display format
- **Hardware Control**: Manages SPI communication with e-Paper display

### Display Control (`esp32_epaper_display.h`)
- **Low-level SPI**: Bit-banged SPI communication
- **Hardware Interface**: Display initialization, refresh, power management
- **Test Patterns**: Built-in patterns for testing and debugging
- **Buffer Management**: Image data buffering and transmission

### Configuration (`esp32_epaper_config.h`)
- **WiFi Settings**: Network credentials and IP configuration
- **Hardware Pins**: SPI pin assignments for ESP32
- **Display Constants**: Screen dimensions and color definitions

## HTTP API Endpoints

The ESP32 accepts these POST requests from the frontend:

| Endpoint | Purpose | Frontend Trigger |
|----------|---------|------------------|
| `/EPDa_` | Initialize display | "Upload image" button |
| `/LOAD_` | Load image data | Automatic after EPD init |
| `/SHOW_` | Refresh display | Automatic after LOAD |
| `/TEST_` | 7-color test pattern | "Test: 7 colors" button |
| `/CLEAR_` | Clear to white | "Clear display" button |
| `/CHECKERBOARD_` | Checkerboard pattern | "Test: Checkerboard" button |
| `/SQUARES_` | Debug squares | "Test: SQUARES" button |
| `/STRIPES_` | Vertical stripes | "Test: Stripes" button |
| `/TEXT_` | Text pattern | "Test: Text" button |

## Data Flow

### Image Upload Process
1. **Frontend**: User uploads image or creates test pattern
2. **Frontend**: Image processed and encoded to 'a'-'p' format
3. **Frontend**: HTTP POST to `/EPDa_` (initialize)
4. **Frontend**: HTTP POST to `/LOAD_` with encoded data
5. **ESP32**: Decodes data and stores in image buffer
6. **Frontend**: HTTP POST to `/SHOW_` (refresh)
7. **ESP32**: Sends buffer to display via SPI

### Test Pattern Process
1. **Frontend**: User clicks test pattern button
2. **Frontend**: HTTP POST to corresponding test endpoint
3. **ESP32**: Generates pattern directly in buffer
4. **ESP32**: Automatically refreshes display

## Debugging

### Serial Monitor Output
- WiFi connection status and IP address
- HTTP request logging
- Display operation progress
- SPI communication status
- Error messages and timeouts

### Frontend Debug Console
- Image processing logs
- HTTP request/response status
- Encoding validation
- Pattern recognition results

### Validation Workflow
1. Use standalone frontend to generate test patterns
2. Verify encoding with `validate_standalone.py`
3. Send to ESP32 and check Serial Monitor
4. Compare display output with expected pattern

## Troubleshooting

### WiFi Issues
- Check credentials in `esp32_epaper_config.h`
- Verify network connectivity
- Check Serial Monitor for connection status

### Display Issues
- Verify SPI wiring matches pin configuration
- Check BUSY pin has pullup resistor
- Monitor SPI communication in Serial output
- Ensure display has adequate power supply

### Communication Issues
- Verify ESP32 IP address in frontend
- Check CORS headers in browser console
- Test individual endpoints with curl/Postman
- Monitor Serial output for HTTP requests

## Files Created

- `esp32_epaper_server.ino` - Main ESP32 sketch
- `esp32_epaper_display.h` - Display control functions
- `esp32_epaper_config.h` - Configuration header
- `esp32_config.h.example` - Configuration template
- `ESP32_README.md` - This documentation

## Integration with Existing Code

This implementation is designed to:
- **Work alongside** existing codebase without conflicts
- **Use validated frontend** from standalone/ folder
- **Provide clean backend** for the proven HTML interface
- **Maintain compatibility** with existing test patterns
- **Enable easy debugging** with comprehensive logging

The original `epaper-display.ino` remains unchanged. This provides a separate, clean implementation path for working with the validated standalone frontend.