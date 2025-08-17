# WiFi E-Paper Display Controller

Transform your Waveshare 7.3" 7-color e-Paper display into a wireless digital art frame! This ESP32-powered project creates a web server that lets you upload and display images directly from your browser.

## ✨ Features

- 🎨 **7-Color Display Support** - Black, White, Red, Green, Blue, Yellow, and Orange
- 📶 **WiFi Enabled** - Upload images wirelessly from any device on your network
- 🖼️ **Web Interface** - Simple drag-and-drop image upload through your browser
- ⚡ **Instant Updates** - See your images appear on the e-Paper display in seconds
- 🔧 **Easy Configuration** - Simple WiFi setup with optional static IP
- 📱 **Mobile Friendly** - Works on phones, tablets, and computers
- 🧪 **Test Patterns** - Built-in test endpoints for debugging display functionality
- 🔍 **Debug Tools** - Standalone web interface and Node.js testing environment

## 🛠️ Hardware Requirements

- ESP32 development board
- [Waveshare 7.3" 7-color e-Paper display](https://www.waveshare.com/7.3inch-e-paper-hat-f.htm) (800×480)
- Jumper wires for connections

### Wiring Diagram

| ESP32 Pin | E-Paper Display |
|-----------|-----------------|
| GPIO 13   | SCK (Clock)     |
| GPIO 14   | DIN (Data)      |
| GPIO 15   | CS (Chip Select)|
| GPIO 25   | BUSY            |
| GPIO 26   | RST (Reset)     |
| GPIO 27   | DC (Data/Cmd)   |
| 3.3V      | VCC             |
| GND       | GND             |

## 🚀 Quick Start

### 1. Setup Arduino IDE
- Install ESP32 board support in Arduino IDE
- Select your ESP32 board (e.g., "ESP32 Dev Module")

### 2. Configure WiFi
```bash
cp config.h.example config.h
```
Edit `config.h` with your WiFi credentials:
```cpp
const char *WIFI_SSID = "YourWiFiName";
const char *WIFI_PASSWORD = "YourWiFiPassword";
```

### 3. Upload Code
- Open `Loader_esp32wf.ino` in Arduino IDE
- Connect your ESP32 via USB
- Click Upload (Ctrl+U)

### 4. Find Your Device
- Open Serial Monitor (115200 baud)
- Note the IP address displayed after WiFi connection
- Open that IP in your web browser

## 🎯 How to Use

1. **Connect** - Navigate to your ESP32's IP address in a web browser
2. **Upload** - Drag and drop an image onto the web interface
3. **Initialize** - Click the initialization button to prepare the display
4. **Display** - Hit "Show" to update your e-Paper display!

### Supported Commands

- **Initialize Display** (`EPD`) - Prepares the e-Paper for new content
- **Load Image** (`LOAD`) - Transfers your uploaded image to display memory
- **Show** (`SHOW`) - Refreshes the display and powers down (preserves image)
- **Test Colors** (`TEST`) - Displays a 7-color test pattern
- **Clear** (`CLEAR`) - Clears display to white
- **Test Checkerboard** (`CHECKERBOARD`) - Displays checkerboard pattern
- **Test Stripes** (`STRIPES`) - Displays vertical color stripes
- **Test Text** (`TEXT`) - Displays text pattern
- **Test Image** (`IMAGE`) - Displays pre-loaded motorcycle test image

## 🎨 Image Tips

- **Resolution**: Images are automatically resized to 800×480 pixels
- **Colors**: Works best with images containing the 7 supported colors
- **Format**: Supports common image formats (JPG, PNG, etc.)
- **Quality**: Higher contrast images display better on e-Paper

## ⚙️ Advanced Configuration

### Static IP Setup
Enable static IP in `config.h` for consistent device addressing:
```cpp
#define USE_STATIC_IP true
#define STATIC_IP_ADDRESS "192.168.1.100"
#define GATEWAY_ADDRESS "192.168.1.1"
```

### Troubleshooting
- **Display not updating?** Check wiring connections and power supply
- **WiFi not connecting?** Verify credentials in `config.h`
- **Web interface not loading?** Ensure ESP32 and device are on same network
- **Image quality poor?** Try images with higher contrast and fewer colors
- **JavaScript errors?** Use the standalone debugging interface in `standalone/` folder
- **Test patterns working but images not?** Check the Node.js test environment in `test-js/`

## 🏗️ Architecture

This project consists of several key components:

### ESP32 Firmware
- **Web Server** (`srvr.h`) - Handles HTTP requests and serves the interface
- **Display Driver** (`epd7in3f.h`) - Controls the 7.3" e-Paper display  
- **Image Buffer** (`buff.h`) - Manages uploaded image data
- **Web Interface** (`html.h`, `css.h`, `scripts.h`) - Browser-based UI

### Development Tools
- **`standalone/`** - Clean HTML/JS for local testing and understanding image processing outside .h files
- **`test-js/`** - Node.js environment to test JavaScript color processing against Python reference (motorcycle image)
- **`venv/`** - Python virtual environment for image processing tools

### Reference Implementations
- **`reference-waveshare/epd7in3f/`** - Original Waveshare 7.3" display example (direct SPI, no WiFi)
- **`reference-waveshare/esp32wifi-html-example/`** - Original Waveshare ESP32 WiFi + HTML multi-display system

### Key Changes from Original Waveshare Code
- **Combined Implementations** - Merged 7.3" display code + ESP32 WiFi HTML system
- **Simplified Architecture** - Removed multi-display support, focused on 7.3" 7-color only
- **Added Test Endpoints** - 6 new test patterns (CHECKERBOARD, STRIPES, TEXT, IMAGE, etc.) not in original
- **Enhanced Debugging** - Extensive console logging in JavaScript for troubleshooting
- **Configuration System** - External config.h for WiFi credentials (original had hardcoded values)
- **Development Tools** - Added standalone testing and JavaScript validation environments

## 🧪 Development & Testing

### Testing the Web Interface
1. **Standalone Testing**: Use `standalone/` folder to understand image processing outside .h files
   ```bash
   cd standalone
   python3 -m http.server 8080
   # Open http://localhost:8080 - test JavaScript processing locally
   ```

2. **JavaScript Color Validation**: Use `test-js/` to compare JavaScript vs Python color processing
   ```bash
   cd test-js
   npm install
   npm test  # Compares JS output against Python motorcycle reference
   ```

### Known Issues
- **HTML/JavaScript Integration**: The embedded JavaScript in `scripts.h` has C string escaping issues
- **Image Upload Reliability**: Upload process sometimes fails due to JavaScript encoding problems
- **Color Processing Validation**: Need to ensure JavaScript produces same colors as Python reference
- **Solution**: Use `standalone/` for clean development, `test-js/` for validation, then copy fixes to `scripts.h`

## 🤝 Contributing

This project is based on Waveshare's reference implementation with enhancements for reliability and user experience. Contributions welcome!

## 📄 License

Based on Waveshare Team's original code. See individual files for specific attribution.

---

**Enjoy your wireless e-Paper display!** 🎉