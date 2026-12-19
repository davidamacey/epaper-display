# E-Paper Display Debug Progress

## Problem Summary
- Image upload creates random colored dots instead of proper image
- Test endpoints (TEST, STRIPES, CHECKERBOARD) work correctly
- Issue appears to be in image data encoding/decoding between frontend and backend

## Key Findings

### Working Components
1. Display hardware communication (SPI)
2. Test pattern endpoints send correct data
3. Display refresh triggers properly

### Issues Found & Fixed
1. **FIXED**: JavaScript was hardcoding test stripes instead of using actual image data
   - Line 577-579 in scripts.h was overriding pixel data with `Math.floor(x/100) % 7`
   - Now properly reads pixel RGB values and finds nearest color in palette

2. **Data Encoding**: JavaScript uses character encoding ('a'-'p' for 0-15)
   - `byteToStr()` converts byte to 2 chars: low nibble + 'a', high nibble + 'a'
   - `Buff__getByte()` expects this encoding format

3. **Byte Packing**: 2 pixels per byte (4 bits each)
   - Pixel 1 in high nibble, Pixel 2 in low nibble
   - Format: `(pixel1 << 4) | pixel2`

## Test Strategy
Created minimal test pattern:
- 7 squares of 5x5 pixels each at top-left (0,0)
- No spacing between squares for sequential colors
- Colors: Black, White, Green, Blue, Red, Yellow, Orange
- Rest of display is white

## Debug Enhancements Added
1. **Frontend (JavaScript)**:
   - Console logs color distribution
   - Logs first 100 pixels for verification
   - Fixed pixel-to-color mapping

2. **Backend (ESP32)**:
   - Enhanced EPD_loadG() with detailed logging
   - Shows buffer indices, data length, first bytes decoded
   - Counts invalid bytes
   - DEBUG endpoint for controlled test pattern

3. **Test Pattern Endpoint**:
   - `/DEBUG` command sends known 5x5 color squares
   - Logs color pixel counts and byte values
   - Verifies encoding/transmission

## Color Palette (7-color display)
- 0x0: Black
- 0x1: White  
- 0x2: Green
- 0x3: Blue
- 0x4: Red
- 0x5: Yellow
- 0x6: Orange

## SQUARES Pattern Verification

### Expected Pattern
- 7 squares of 5x5 pixels each at position (0,0)
- Colors: Black(0-4), White(5-9), Green(10-14), Blue(15-19), Red(20-24), Yellow(25-29), Orange(30-34)
- First row pixels: `0,0,0,0,0,1,1,1,1,1,2,2,2,2,2,3,3,3,3,3,4,4,4,4,4,5,5,5,5,5,6,6,6,6,6`

### Expected Encoding (First 18 bytes)
```
Byte 0:  [Black|Black]  -> 0x00 -> 'aa'
Byte 1:  [Black|Black]  -> 0x00 -> 'aa'  
Byte 2:  [Black|White]  -> 0x01 -> 'ba'
Byte 3:  [White|White]  -> 0x11 -> 'bb'
Byte 4:  [White|White]  -> 0x11 -> 'bb'
Byte 5:  [Green|Green]  -> 0x22 -> 'cc'
Byte 6:  [Green|Green]  -> 0x22 -> 'cc'
Byte 7:  [Green|Blue]   -> 0x23 -> 'dc'
Byte 8:  [Blue|Blue]    -> 0x33 -> 'dd'
Byte 9:  [Blue|Blue]    -> 0x33 -> 'dd'
Byte 10: [Red|Red]      -> 0x44 -> 'ee'
Byte 11: [Red|Red]      -> 0x44 -> 'ee'
Byte 12: [Red|Yellow]   -> 0x45 -> 'fe'
Byte 13: [Yellow|Yellow]-> 0x55 -> 'ff'
Byte 14: [Yellow|Yellow]-> 0x55 -> 'ff'
Byte 15: [Orange|Orange]-> 0x66 -> 'gg'
Byte 16: [Orange|Orange]-> 0x66 -> 'gg'
Byte 17: [Orange|White] -> 0x61 -> 'bg'
```

## Testing Instructions

### 1. Test with SQUARES Endpoint
```javascript
// In browser console:
fetch('/SQUARES')
```
This displays the hardcoded pattern directly to verify display works.

### 2. Upload test_pattern.png
- Upload `test_pattern.png` through web interface
- Browser console will show:
  - "✓ SQUARES PATTERN DETECTED!" if pattern matches
  - Byte-by-byte encoding verification
  - Color distribution counts

### 3. Serial Monitor Output
Backend will show:
- "=== Verifying SQUARES Pattern Encoding ==="
- Byte-by-byte comparison with expected values
- "✓ Pattern matches SQUARES test perfectly!" if successful

### 4. Debugging Failures
If pattern doesn't match:
- Frontend shows actual first 35 pixels
- Backend shows which bytes don't match expected
- Check encoding: `byteToStr()` should convert 0x00 to 'aa', 0x11 to 'bb', etc.

## Key Files
- `test_pattern.png` - Test image with 5x5 color squares
- `verify_encoding.py` - Shows expected encoding
- `/SQUARES` endpoint - Hardcoded test pattern
- `scripts.h:619-651` - Frontend pattern verification
- `epd_minimal.h:139-198` - Backend pattern verification
- `srvr.h:266-273` - SQUARES endpoint

## Summary of Fixes
1. ✅ Removed hardcoded stripe pattern in JavaScript
2. ✅ Fixed pixel-to-color mapping in upload function
3. ✅ Added SQUARES pattern verification on both ends
4. ✅ Enhanced logging to show exact byte encoding
5. ✅ Created minimal test pattern for easier debugging
6. ✅ Fixed force re-dithering bug that was corrupting uploads
7. ✅ Added duplicate upload prevention flag

## Final Root Cause & Solution

### The Problem
The upload was failing due to a forced re-dithering mechanism in `uploadImage()` that was:
1. Checking pixel 30 to detect if the palette was "wrong"
2. Calling `procImg(false, true, true)` with `autoScale=true`
3. This scaled the small 35x5 test pattern to fit 800x480 display
4. The scaling destroyed the pattern, creating mostly white pixels
5. The corrupted data was then uploaded

### The Fix
Removed the forced re-dithering logic from `uploadImage()` in scripts.h (lines 568-582) since:
- The canvas should already be properly dithered from button clicks
- Forcing re-dither with autoScale corrupts small test patterns
- Added duplicate upload prevention flag to avoid multiple concurrent uploads