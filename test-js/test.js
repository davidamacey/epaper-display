#!/usr/bin/env node

// Test the JavaScript e-Paper functions with the same image as Python
const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('canvas');
const sharp = require('sharp');
const { 
    palArr, 
    epdArr, 
    floydSteinbergDither, 
    convertToEsp32Format 
} = require('./epaper-functions');

async function processImage() {
    console.log('='.repeat(60));
    console.log('E-Paper JavaScript Function Test');
    console.log('='.repeat(60));
    
    // Same image and settings as Python
    const imagePath = '/Users/superstudio/repos/epaper-display/imgl1495.JPG';
    const displayW = 800;
    const displayH = 480;
    const palette = palArr[7]; // 7-color palette
    
    console.log('Loading image:', imagePath);
    
    try {
        // Load and process the image
        const image = await loadImage(imagePath);
        console.log(`Original image size: ${image.width}x${image.height}`);
        
        // Auto-scale to fit display (same logic as Python and JavaScript)
        const scale = Math.min(displayW / image.width, displayH / image.height);
        const newW = Math.floor(image.width * scale);
        const newH = Math.floor(image.height * scale);
        
        console.log(`Scaling to: ${newW}x${newH} (scale: ${scale.toFixed(3)})`);
        
        // Create canvas for the scaled image
        const scaledCanvas = createCanvas(newW, newH);
        const scaledCtx = scaledCanvas.getContext('2d');
        scaledCtx.drawImage(image, 0, 0, newW, newH);
        
        // Create display-sized canvas with white background
        const displayCanvas = createCanvas(displayW, displayH);
        const displayCtx = displayCanvas.getContext('2d');
        
        // Fill with white background
        displayCtx.fillStyle = 'white';
        displayCtx.fillRect(0, 0, displayW, displayH);
        
        // Center the scaled image
        const offsetX = Math.floor((displayW - newW) / 2);
        const offsetY = Math.floor((displayH - newH) / 2);
        displayCtx.drawImage(scaledCanvas, offsetX, offsetY);
        
        console.log(`Centered image at offset: ${offsetX}, ${offsetY}`);
        
        // Get image data for processing
        const imageData = displayCtx.getImageData(0, 0, displayW, displayH);
        console.log(`Image data length: ${imageData.data.length} bytes`);
        console.log(`First 20 bytes: [${Array.from(imageData.data.slice(0, 20)).join(', ')}]`);
        
        // Apply Floyd-Steinberg dithering
        console.log('Applying Floyd-Steinberg dithering...');
        const ditheredPixels = floydSteinbergDither(imageData, displayW, displayH, palette);
        
        // Convert to ESP32 format
        console.log('Converting to ESP32 format...');
        const esp32Bytes = convertToEsp32Format(ditheredPixels);
        
        // Save results for comparison
        const outputDir = '/Users/superstudio/repos/epaper-display/test-js/output';
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }
        
        // Save dithered pixel array
        fs.writeFileSync(
            path.join(outputDir, 'js-dithered-pixels.json'),
            JSON.stringify({
                width: displayW,
                height: displayH,
                pixels: ditheredPixels,
                palette: palette,
                totalPixels: ditheredPixels.length
            }, null, 2)
        );
        
        // Save ESP32 byte array
        fs.writeFileSync(
            path.join(outputDir, 'js-esp32-bytes.json'),
            JSON.stringify({
                width: displayW,
                height: displayH,
                bytes: esp32Bytes,
                totalBytes: esp32Bytes.length,
                hexBytes: esp32Bytes.map(b => '0x' + b.toString(16).padStart(2, '0'))
            }, null, 2)
        );
        
        // Create preview image
        console.log('Creating preview image...');
        const previewCanvas = createCanvas(displayW, displayH);
        const previewCtx = previewCanvas.getContext('2d');
        const previewImageData = previewCtx.createImageData(displayW, displayH);
        
        for (let i = 0; i < ditheredPixels.length; i++) {
            const colorIdx = ditheredPixels[i];
            const color = palette[colorIdx];
            const pixelIndex = i * 4;
            
            previewImageData.data[pixelIndex] = color[0];     // R
            previewImageData.data[pixelIndex + 1] = color[1]; // G
            previewImageData.data[pixelIndex + 2] = color[2]; // B
            previewImageData.data[pixelIndex + 3] = 255;      // A
        }
        
        previewCtx.putImageData(previewImageData, 0, 0);
        
        // Save preview as PNG
        const previewBuffer = previewCanvas.toBuffer('image/png');
        fs.writeFileSync(path.join(outputDir, 'js-preview.png'), previewBuffer);
        
        // Generate statistics
        const colorCounts = new Array(palette.length).fill(0);
        ditheredPixels.forEach(pixel => colorCounts[pixel]++);
        
        console.log('\n' + '='.repeat(40));
        console.log('PROCESSING COMPLETE');
        console.log('='.repeat(40));
        console.log(`Total pixels processed: ${ditheredPixels.length}`);
        console.log(`Total bytes generated: ${esp32Bytes.length}`);
        console.log(`Expected bytes: ${displayW * displayH / 2}`);
        console.log('\nColor distribution:');
        palette.forEach((color, idx) => {
            console.log(`  Color ${idx} [${color.join(',')}]: ${colorCounts[idx]} pixels (${(colorCounts[idx]/ditheredPixels.length*100).toFixed(1)}%)`);
        });
        
        console.log('\nOutput files saved:');
        console.log('  - js-dithered-pixels.json (pixel color indices)');
        console.log('  - js-esp32-bytes.json (ESP32 byte format)');
        console.log('  - js-preview.png (visual preview)');
        
        return {
            pixels: ditheredPixels,
            bytes: esp32Bytes,
            colorCounts: colorCounts
        };
        
    } catch (error) {
        console.error('Error processing image:', error);
        process.exit(1);
    }
}

// Run the test
if (require.main === module) {
    processImage().then(result => {
        console.log('\nTest completed successfully!');
    }).catch(error => {
        console.error('Test failed:', error);
        process.exit(1);
    });
}

module.exports = { processImage };