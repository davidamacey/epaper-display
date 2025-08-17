#!/usr/bin/env node

// Debug pixel-by-pixel differences
const fs = require('fs');

function main() {
    // Read JavaScript pixels
    const jsData = JSON.parse(fs.readFileSync('/Users/superstudio/repos/epaper-display/test-js/output/js-dithered-pixels.json', 'utf8'));
    const jsPixels = jsData.pixels;
    
    // Read Python bytes and unpack them
    const pyTestFile = fs.readFileSync('/Users/superstudio/repos/epaper-display/motorcycle_test.h', 'utf8');
    const dataMatch = pyTestFile.match(/static const uint8_t motorcycle_image_data\[\] PROGMEM = \{([\s\S]*?)\};/);
    const hexMatches = dataMatch[1].match(/0x[0-9A-Fa-f]{2}/g);
    const pyBytes = hexMatches.map(hex => parseInt(hex, 16));
    
    // Unpack Python bytes to pixels
    const pyPixels = [];
    for (let i = 0; i < pyBytes.length; i++) {
        const byte = pyBytes[i];
        const pixel1 = (byte >> 4) & 0xF;  // High nibble
        const pixel2 = byte & 0xF;         // Low nibble
        pyPixels.push(pixel1);
        pyPixels.push(pixel2);
    }
    
    console.log('Pixel comparison:');
    console.log(`Python pixels: ${pyPixels.length}`);
    console.log(`JavaScript pixels: ${jsPixels.length}`);
    
    // Compare first few pixels
    console.log('\nFirst 20 pixels:');
    for (let i = 0; i < 20; i++) {
        const py = pyPixels[i] || 'N/A';
        const js = jsPixels[i] || 'N/A';
        const match = py === js ? '✓' : '✗';
        console.log(`Pixel ${i}: Python=${py}, JS=${js} ${match}`);
    }
    
    // Find first difference
    let firstDiff = -1;
    for (let i = 0; i < Math.min(pyPixels.length, jsPixels.length); i++) {
        if (pyPixels[i] !== jsPixels[i]) {
            firstDiff = i;
            break;
        }
    }
    
    if (firstDiff === -1) {
        console.log('\n✅ All pixels match!');
    } else {
        console.log(`\n❌ First pixel difference at index ${firstDiff}:`);
        console.log(`  Python: ${pyPixels[firstDiff]}`);
        console.log(`  JavaScript: ${jsPixels[firstDiff]}`);
        
        // Show context around first difference
        const start = Math.max(0, firstDiff - 5);
        const end = Math.min(Math.min(pyPixels.length, jsPixels.length), firstDiff + 10);
        console.log(`\nContext around difference (pixels ${start}-${end-1}):`);
        for (let i = start; i < end; i++) {
            const py = pyPixels[i];
            const js = jsPixels[i];
            const match = py === js ? '✓' : '✗';
            const marker = i === firstDiff ? ' <<< FIRST DIFF' : '';
            console.log(`  Pixel ${i}: Python=${py}, JS=${js} ${match}${marker}`);
        }
        
        // Calculate position in image
        const y = Math.floor(firstDiff / 800);
        const x = firstDiff % 800;
        console.log(`\nFirst difference is at image position: (${x}, ${y})`);
        
        // Check byte-level differences for this pixel
        const byteIndex = Math.floor(firstDiff / 2);
        const pixelInByte = firstDiff % 2;
        
        console.log(`\nByte analysis for pixel ${firstDiff}:`);
        console.log(`  Byte index: ${byteIndex}`);
        console.log(`  Pixel position in byte: ${pixelInByte} (${pixelInByte === 0 ? 'high nibble' : 'low nibble'})`);
        console.log(`  Python byte: 0x${pyBytes[byteIndex].toString(16).padStart(2, '0')}`);
        
        // Calculate what JS byte should be for this pixel pair
        const jsByte = byteIndex < jsPixels.length / 2 ? 
            (jsPixels[byteIndex * 2] << 4) | (jsPixels[byteIndex * 2 + 1] || 0) : 'N/A';
        console.log(`  JavaScript byte: 0x${jsByte.toString(16).padStart(2, '0')}`);
    }
    
    // Count total differences
    let totalDiffs = 0;
    const maxLen = Math.min(pyPixels.length, jsPixels.length);
    for (let i = 0; i < maxLen; i++) {
        if (pyPixels[i] !== jsPixels[i]) totalDiffs++;
    }
    
    console.log(`\nTotal pixel differences: ${totalDiffs}/${maxLen} (${(totalDiffs/maxLen*100).toFixed(2)}%)`);
}

main();