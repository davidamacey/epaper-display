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

### Current Issues & Root Cause Analysis

**CRITICAL ISSUE IDENTIFIED**: Image upload processing corruption due to multiple systemic problems in the data pipeline.

**Root Causes**:

1. **Image Canvas Processing Inconsistencies**:
   - **scripts.h:618-639**: Embedded version handles image scaling differently than standalone
   - **scripts.h:273-295**: Test pattern scale detection fails for exact-size images  
   - **Issue**: Canvas centering logic differs between test and upload modes

2. **Data Encoding Pipeline Problems**:
   - **scripts.h:659-680**: Upload function creates display-size canvas but doesn't handle positioning correctly
   - **buff.h:24-34**: `Buff__getByte()` expects 'a'-'p' encoding but gets corrupted during multi-chunk transmission
   - **epd_minimal.h:117-249**: `EPD_loadG()` processes chunks sequentially but loses state between callbacks
   - **Issue**: Pixel data gets corrupted during JavaScript->ESP32 transmission

3. **State Management Corruption**:
   - **scripts.h:746-780**: Upload state variables (`pxInd`, `stInd`) get corrupted during XMLHttpRequest callbacks
   - **scripts.h:758-761**: Global array restoration logic fails intermittently
   - **Issue**: Concurrent upload attempts and callback timing issues

4. **JavaScript Integration Problems**:
   - **Issue**: C string escaping in `scripts.h` causes JavaScript syntax errors
   - **Solution**: Use `standalone/` folder for clean development, copy fixes back
   - **Testing**: Node.js environment in `test-js/` for algorithm validation

**Image Upload Reliability Problems**:  
- **Primary Issue**: Upload process fails due to data encoding corruption in multi-step transmission
- **Secondary Issue**: Canvas processing differs between embedded and standalone versions
- **Status**: Test endpoints work reliably because they bypass the image processing pipeline
- **Debug Strategy**: Use SQUARES test pattern to isolate encoding vs processing issues

## Debugging Strategy & Fixes

### Immediate Debugging Steps

1. **Test the Hardware Pipeline First**:
   ```
   Use test endpoints to verify display works:
   - /TEST (7-color pattern)  
   - /SQUARES (debug pattern with known encoding)
   - /STRIPES (vertical color bands)
   - /CLEAR (white screen)
   ```

2. **Isolate Client-Side Processing**:
   ```
   Use standalone/ folder for clean debugging:
   - Open standalone/index.html in browser
   - Upload test_pattern.png 
   - Use browser dev tools to inspect canvas processing
   - Compare with embedded version behavior
   ```

3. **Monitor Data Transmission**:
   ```
   Check ESP32 Serial Monitor (115200 baud) during uploads:
   - Look for "=== FIRST CHUNK (SQUARES Test) ===" messages
   - Verify byte encoding matches expected pattern
   - Check for "MISMATCH" or "FAILED" messages
   ```

### Critical Fixes Needed

1. **Fix Canvas Processing Inconsistency** (scripts.h:618-639):
   ```javascript
   // ISSUE: Different image positioning between test and upload
   // FIX: Standardize canvas creation and positioning logic
   ```

2. **Fix State Management** (scripts.h:746-780):
   ```javascript
   // ISSUE: Upload state variables get corrupted in callbacks
   // FIX: Use consistent global state management
   ```

3. **Fix Encoding Pipeline** (buff.h vs epd_minimal.h):
   ```c
   // ISSUE: Multi-chunk transmission corrupts 'a'-'p' encoding
   // FIX: Add validation in Buff__getByte() for invalid sequences
   ```

### Test Pattern Verification

**Expected Behavior with test_pattern.png**:
- First row: 5 black, 5 white, 5 green, 5 blue, 5 red, 5 yellow, 5 orange pixels
- JavaScript should detect "✓ SQUARES PATTERN DETECTED!"
- ESP32 should show "✓ SQUARES pattern CORRECT!" 
- Display should show 7 small colored squares at top-left

**Debug Files**:
- `create_test_pattern.py` - Creates standardized test image
- `debug-progress.md` - Detailed analysis of encoding issues  
- `verify_encoding.py` - Shows expected byte encoding
- `standalone/epaper.js` - Clean version for comparison

## FIXED ISSUES (Latest Updates)

### ✅ **CRITICAL FIXES IMPLEMENTED**

1. **Image Scaling & Aspect Ratio Preservation** - **FIXED**:
   - **Both versions** now handle exact display size (800x480) images correctly - no scaling, direct processing
   - **Both versions** properly scale and center images that need resizing with aspect ratio preservation
   - **Embedded version** now centers images instead of placing at top-left
   - **Standalone version** now matches embedded behavior exactly

2. **7-Color Palette Processing** - **FIXED**:
   - **Both versions** now force 7-color palette (palArr[7]) for the 7.3" display
   - **Standalone version** updated to match embedded getNear() function logic
   - **Color matching algorithm** now identical between versions

3. **Canvas Processing Consistency** - **FIXED**:
   - **Upload logic** now handles both exact-size and scaled images correctly
   - **Both versions** use same canvas creation and image positioning logic
   - **Centering calculation** fixed to properly position scaled images

### 🔧 **CURRENT PIPELINE STATUS**

**Image Processing Flow** (Now Consistent):
```
1. User selects image -> processFiles() loads into srcImg
2. procImg() called with autoScale=true:
   - If image is 800x480: Process directly without scaling
   - If image needs scaling: Scale with aspect ratio preservation
   - Create source canvas with properly scaled/positioned image
   - Apply color quantization using 7-color palette
3. uploadImage() creates final 800x480 canvas:
   - If processed image is exact size: Use directly
   - If processed image is smaller: Center it with white background
4. Convert RGB to 7-color indices using getNear()
5. Pack 2 pixels per byte: (pixel1 << 4) | pixel2
6. Encode bytes using byteToStr() ('a'-'p' encoding)
7. Send to ESP32 via POST chunks
8. ESP32 decodes using Buff__getByte() and displays via EPD_7IN3F_Show()
```

### 🧪 **TESTING INSTRUCTIONS**

**Test with test_pattern.png** (Updated):
```bash
# 1. Create fresh test pattern
python3 create_test_pattern.py

# 2. Test standalone version (should work properly now)
open standalone/index.html
# - Upload test_pattern.png 
# - Use "Auto: color" button
# - Should see "Image is exact display size (800x480), processing directly without scaling"
# - Should detect "✓ SQUARES PATTERN DETECTED!" in console

# 3. Test embedded version (should match standalone now)
# - Upload sketch to ESP32
# - Navigate to ESP32 IP in browser
# - Upload same test_pattern.png
# - Use "Auto: color" button  
# - Should show same console messages as standalone
# - ESP32 serial should show "✓ SQUARES pattern CORRECT!"
```

### Recommended Fix Priority (Remaining)

1. **MEDIUM**: Add validation to buff.h encoding functions for corrupted data
2. **MEDIUM**: Improve error handling in EPD_loadG() for failed transmissions
3. **LOW**: Add more comprehensive logging for edge case debugging

### Troubleshooting Workflow

**Step 1: Verify Hardware**
```bash
# Upload sketch to ESP32 and test basic endpoints
curl -X POST http://[ESP32_IP]/TEST     # Should show 7-color pattern
curl -X POST http://[ESP32_IP]/SQUARES  # Should show debug squares
curl -X POST http://[ESP32_IP]/CLEAR    # Should clear to white
```

**Step 2: Test Image Processing (Standalone)**
```bash
# Open standalone version to isolate client-side issues
open standalone/index.html
# Upload test_pattern.png and check browser console for:
# - "✓ SQUARES PATTERN DETECTED!"
# - Proper color distribution counts
# - Correct byte encoding sequences
```

**Step 3: Compare Embedded vs Standalone**
```bash
# Test same image on both versions:
# 1. Embedded: http://[ESP32_IP] -> Upload test_pattern.png
# 2. Standalone: standalone/index.html -> Upload test_pattern.png  
# Compare browser console output for differences
```

**Step 4: Monitor ESP32 Serial Debug**
```bash
# Connect to ESP32 Serial Monitor (115200 baud)
# Look for during upload:
# - "=== FIRST CHUNK (SQUARES Test) ==="
# - "✓ SQUARES pattern CORRECT!" or "✗ SQUARES pattern FAILED!"
# - Byte encoding verification messages
```

**Common Issues & Solutions**:

1. **Random colored dots instead of image**:
   - **Cause**: Canvas positioning inconsistency or state corruption
   - **Fix**: Use standalone version to isolate issue, compare processing logic

2. **Upload hangs or times out**:
   - **Cause**: State variable corruption in JavaScript callbacks
   - **Fix**: Check for `window.uploadInProgress = true` stuck state

3. **CORS errors with standalone**:
   - **Cause**: Browser security restrictions when accessing ESP32 from file://
   - **Fix**: Use local HTTP server: `python -m http.server 8000` in standalone/ folder

4. **Encoding mismatch errors**:
   - **Cause**: Invalid characters in 'a'-'p' encoding sequence  
   - **Fix**: Check `Buff__getByte()` validation, ensure proper byte packing

## Configuration Requirements

Must create `config.h` from `config.h.example` with:
- WiFi SSID and password
- Optional static IP configuration
- Network settings (gateway, subnet, DNS)
## State at 2026-12-19 / how to resume

- Branch wip/2026-12-19-esp32-clean-server saves the work from fix/uplaod-image: image scaling and centering fixes in scripts.h and standalone/epaper.js, 7-colour palette handling, and a stripped-down ESP32 server in esp32_clean_server/.
- Not yet confirmed on hardware: that multi-chunk uploads now decode correctly on the ESP32. Next step is flashing esp32_clean_server/ and uploading test_pattern.png from standalone/ (see Testing Instructions above).
- Secrets: copy esp32_clean_server/esp32_epaper_config.h.example to esp32_epaper_config.h (gitignored) and fill in WiFi details. Never commit it.
- Left out on purpose (gitignored): debug JSON dumps, IMG_*.jpg, and older root-level duplicates of the clean server (esp32_epaper_*), fix_getnear.js, test_standalone_workflow.py.
