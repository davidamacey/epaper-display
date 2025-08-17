#!/usr/bin/env node

// Simplified test using Sharp for image processing (no canvas dependencies)
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { 
    palArr, 
    epdArr, 
    floydSteinbergDither, 
    convertToEsp32Format 
} = require('./epaper-functions');

async function processImage() {
    console.log('='.repeat(60));
    console.log('E-Paper JavaScript Function Test (Simplified)');
    console.log('='.repeat(60));
    
    // Same image and settings as Python
    const imagePath = '/Users/superstudio/repos/epaper-display/imgl1495.JPG';
    const displayW = 800;
    const displayH = 480;
    const palette = palArr[7]; // 7-color palette
    
    console.log('Loading image:', imagePath);
    
    try {
        // Load image with Sharp
        const image = sharp(imagePath);
        const metadata = await image.metadata();
        console.log(`Original image size: ${metadata.width}x${metadata.height}`);
        
        // Auto-scale to fit display (same logic as Python and JavaScript)
        const scale = Math.min(displayW / metadata.width, displayH / metadata.height);
        const newW = Math.floor(metadata.width * scale);
        const newH = Math.floor(metadata.height * scale);
        
        console.log(`Scaling to: ${newW}x${newH} (scale: ${scale.toFixed(3)})`);
        
        // Resize image and extract to RGB buffer
        const resizedBuffer = await image
            .resize(newW, newH)
            .raw()
            .toBuffer({ resolveWithObject: true });
        
        // Create display-sized buffer with white background
        const displayBuffer = Buffer.alloc(displayW * displayH * 3, 255); // Fill with white (255, 255, 255)
        
        // Center the resized image in the display buffer
        const offsetX = Math.floor((displayW - newW) / 2);
        const offsetY = Math.floor((displayH - newH) / 2);
        
        // Copy resized image data to centered position
        for (let y = 0; y < newH; y++) {
            for (let x = 0; x < newW; x++) {
                const srcIdx = (y * newW + x) * 3;
                const destY = offsetY + y;
                const destX = offsetX + x;
                const destIdx = (destY * displayW + destX) * 3;
                
                displayBuffer[destIdx] = resizedBuffer.data[srcIdx];     // R
                displayBuffer[destIdx + 1] = resizedBuffer.data[srcIdx + 1]; // G
                displayBuffer[destIdx + 2] = resizedBuffer.data[srcIdx + 2]; // B
            }
        }
        
        console.log(`Centered image at offset: ${offsetX}, ${offsetY}`);
        
        // Convert to ImageData-like structure for dithering function
        const imageData = {
            data: new Uint8ClampedArray(displayW * displayH * 4),
            width: displayW,
            height: displayH
        };
        
        // Fill imageData with RGBA values
        for (let i = 0; i < displayW * displayH; i++) {
            const rgbIdx = i * 3;
            const rgbaIdx = i * 4;
            
            imageData.data[rgbaIdx] = displayBuffer[rgbIdx];         // R
            imageData.data[rgbaIdx + 1] = displayBuffer[rgbIdx + 1]; // G
            imageData.data[rgbaIdx + 2] = displayBuffer[rgbIdx + 2]; // B
            imageData.data[rgbaIdx + 3] = 255;                       // A
        }
        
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
        
        // Create preview image using Sharp
        console.log('Creating preview image...');
        const previewBuffer = Buffer.alloc(displayW * displayH * 3);
        
        for (let i = 0; i < ditheredPixels.length; i++) {
            const colorIdx = ditheredPixels[i];
            const color = palette[colorIdx];
            const pixelIndex = i * 3;
            
            previewBuffer[pixelIndex] = color[0];     // R
            previewBuffer[pixelIndex + 1] = color[1]; // G
            previewBuffer[pixelIndex + 2] = color[2]; // B
        }
        
        // Save preview as PNG using Sharp
        await sharp(previewBuffer, {
            raw: {
                width: displayW,
                height: displayH,
                channels: 3
            }
        }).png().toFile(path.join(outputDir, 'js-preview.png'));
        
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