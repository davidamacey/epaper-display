# Standalone E-Paper Display Interface

This directory contains standalone HTML, CSS, and JavaScript files for **local testing to understand image processing outside the .h files**. This allows debugging the web interface without the ESP32 C string escaping issues.

## Purpose

**Local Development Environment**: Test and understand the image processing pipeline in a clean JavaScript environment before dealing with ESP32 integration issues.

## Files

- `index.html` - Main HTML interface
- `styles.css` - Styling 
- `epaper.js` - Clean JavaScript code for image processing and uploading

## Testing Locally

1. Start a local web server:
   ```bash
   cd standalone
   python3 -m http.server 8080
   ```

2. Open http://localhost:8080 in your browser

3. Update the Device IP field to point to your ESP32's IP address

4. Test image processing and upload functionality

## Key Benefits

- **Clean JavaScript**: No C string escaping, proper formatting
- **Better Debugging**: Console logging for image processing pipeline  
- **Easier Modifications**: Can edit JavaScript directly without recompiling Arduino code
- **Understanding Processing**: See how image processing works outside the .h file constraints

## Debugging Image Processing

The JavaScript includes extensive console logging to help debug:

- Color palette selection
- Image scaling and cropping
- Color matching during dithering
- Pixel data conversion
- Upload data packing

Open browser Developer Tools (F12) to see detailed logs during image processing.

## ESP32 Integration

After testing and fixing issues in the standalone version, you can:

1. Copy the fixed JavaScript back to the Arduino `scripts.h` file
2. OR modify the ESP32 to serve these external files instead of embedded code
3. OR create a hybrid approach where ESP32 redirects to external files during development