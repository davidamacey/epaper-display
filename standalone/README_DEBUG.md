# Standalone E-Paper Interface - Debug Version

This is a fully-featured standalone version of the e-Paper display interface with comprehensive debugging capabilities. Use this to develop, test, and debug image processing without needing the ESP32 hardware.

## Features

### ✅ Complete Frontend Implementation
- **All buttons functional**: Auto/Manual scaling, dithering modes, test patterns
- **Live test pattern generation**: All test patterns (7-colors, checkerboard, squares, stripes, text) 
- **Image upload and processing**: Drag & drop or file selection
- **Real-time preview**: See processed images before "upload"

### 🔧 Debug & Analysis Tools
- **Comprehensive logging**: All processing steps logged to console and UI
- **Data export**: Download complete debug data including pixel arrays and encoded data
- **Pattern validation**: Automatic detection of test patterns (e.g., SQUARES)
- **Color distribution analysis**: See exactly how many pixels of each color
- **Encoding verification**: See byte-by-byte encoding for ESP32 transmission

### 📊 Data Output
- **Pixel arrays**: Raw color indices (0-6 for 7-color display)
- **Encoded data**: ESP32-ready 'a'-'p' character encoding
- **Processing logs**: Complete step-by-step operation history
- **Color analysis**: Distribution and pattern detection

## Quick Start

### Option 1: Local File (Basic)
```bash
# Open directly in browser (may have limitations)
open index.html
```

### Option 2: HTTP Server (Recommended)
```bash
# Start local server to avoid CORS issues
python3 serve.py

# Then open: http://localhost:8080
```

## Testing Workflow

### 1. Test Pattern Validation
```bash
# Test SQUARES pattern (matches ESP32 test)
1. Click "Test: SQUARES" button
2. Click "Auto: color" button  
3. Click "Upload image" button
4. Check console for "✓ SQUARES PATTERN DETECTED!"
5. Click "Download Encoded Data" to get debug file
```

### 2. Image Upload Testing
```bash
# Test with your own images
1. Upload any image (drag & drop or file select)
2. Choose processing mode (Auto: color recommended)
3. Click "Upload image" to encode for ESP32
4. Download debug data to analyze results
```

### 3. Debug Data Analysis
The downloaded JSON file contains:
- `pixelData`: Array of color indices (0=black, 1=white, 2=green, 3=blue, 4=red, 5=yellow, 6=orange)
- `encodedData`: ESP32-ready string data ('a'-'p' encoding)
- `colorDistribution`: Count of pixels for each color
- `firstRowAnalysis`: Pattern detection and validation
- `processingLog`: Complete operation history

## UI Controls

### Image Processing Buttons
- **Auto: mono/color**: Scale image to fit display with aspect ratio
- **Auto dither: mono/color**: Same as above but with Floyd-Steinberg dithering  
- **Manual: mono/color**: Use manual crop settings
- **Manual dither: mono/color**: Manual crop with dithering

### Test Pattern Buttons
- **Test: 7 colors**: Large color blocks (like ESP32 TEST command)
- **Test: Checkerboard**: Black/white checkerboard pattern
- **Test: SQUARES**: Debug pattern (7 tiny squares for encoding verification)
- **Test: Stripes**: Vertical color stripes
- **Test: Text**: "HELLO DAVID" text display
- **Test: Motorcycle**: Placeholder for motorcycle image
- **Clear display**: All white

### Debug Controls
- **Download Encoded Data**: Get complete debug JSON file
- **Clear Console**: Clear debug log
- **Show Debug Info**: Display current processing state

## Expected Output for SQUARES Test

The SQUARES test creates this pattern:
- 7 squares of 5x5 pixels each at (0,0)  
- Colors: Black, White, Green, Blue, Red, Yellow, Orange
- Should encode to: "aa aa ba bb bb cc cc dc dd dd ee ee fe ff ff gg gg bg..."

## Debugging ESP32 Issues

Use this standalone version to:
1. **Validate image processing**: Ensure colors are quantized correctly
2. **Verify encoding**: Check that pixel data encodes to proper 'a'-'p' format  
3. **Test edge cases**: Try different image sizes, formats, and processing modes
4. **Generate reference data**: Create known-good encoded data for ESP32 comparison

## File Structure

- `index.html` - Main interface with debug enhancements
- `epaper.js` - Complete JavaScript implementation with logging
- `styles.css` - Stylesheet  
- `serve.py` - Local HTTP server script
- `README_DEBUG.md` - This documentation

## Next Steps

Once frontend is working perfectly:
1. **Test all features** in standalone version
2. **Validate encoded output** matches expected format
3. **Port fixes** back to ESP32 embedded version
4. **Focus on ESP32 C code** to handle the correct data format