#!/usr/bin/env node

// Compare Python and JavaScript outputs to identify differences
const fs = require('fs');
const path = require('path');

function readPythonOutput() {
    // Read the generated motorcycle_test.h file to extract the Python data
    const testFilePath = '/Users/superstudio/repos/epaper-display/motorcycle_test.h';
    
    if (!fs.existsSync(testFilePath)) {
        throw new Error('Python output file motorcycle_test.h not found. Run process_image.py first.');
    }
    
    const content = fs.readFileSync(testFilePath, 'utf8');
    
    // Extract hex bytes from the PROGMEM array
    const dataMatch = content.match(/static const uint8_t motorcycle_image_data\[\] PROGMEM = \{([\s\S]*?)\};/);
    if (!dataMatch) {
        throw new Error('Could not find image data in motorcycle_test.h');
    }
    
    const dataSection = dataMatch[1];
    
    // Extract all hex values (0xXX format)
    const hexMatches = dataSection.match(/0x[0-9A-Fa-f]{2}/g);
    if (!hexMatches) {
        throw new Error('Could not extract hex bytes from motorcycle_test.h');
    }
    
    // Convert hex strings to numbers
    const pythonBytes = hexMatches.map(hex => parseInt(hex, 16));
    
    console.log(`Extracted ${pythonBytes.length} bytes from Python output`);
    console.log(`First 20 Python bytes: [${pythonBytes.slice(0, 20).map(b => '0x' + b.toString(16).padStart(2, '0')).join(', ')}]`);
    
    return pythonBytes;
}

function readJavaScriptOutput() {
    const jsOutputPath = '/Users/superstudio/repos/epaper-display/test-js/output/js-esp32-bytes.json';
    
    if (!fs.existsSync(jsOutputPath)) {
        throw new Error('JavaScript output file not found. Run test-simple.js first.');
    }
    
    const jsOutput = JSON.parse(fs.readFileSync(jsOutputPath, 'utf8'));
    
    console.log(`JavaScript output has ${jsOutput.bytes.length} bytes`);
    console.log(`First 20 JS bytes: [${jsOutput.bytes.slice(0, 20).map(b => '0x' + b.toString(16).padStart(2, '0')).join(', ')}]`);
    
    return jsOutput.bytes;
}

function compareOutputs(pythonBytes, jsBytes) {
    console.log('\n' + '='.repeat(60));
    console.log('COMPARISON RESULTS');
    console.log('='.repeat(60));
    
    console.log(`Python bytes: ${pythonBytes.length}`);
    console.log(`JavaScript bytes: ${jsBytes.length}`);
    
    if (pythonBytes.length !== jsBytes.length) {
        console.log('❌ BYTE COUNT MISMATCH!');
        return false;
    }
    
    let differences = 0;
    let firstDiffIndex = -1;
    
    for (let i = 0; i < pythonBytes.length; i++) {
        if (pythonBytes[i] !== jsBytes[i]) {
            differences++;
            if (firstDiffIndex === -1) {
                firstDiffIndex = i;
            }
        }
    }
    
    if (differences === 0) {
        console.log('✅ PERFECT MATCH! All bytes are identical.');
        return true;
    } else {
        console.log(`❌ DIFFERENCES FOUND: ${differences} bytes differ (${(differences/pythonBytes.length*100).toFixed(2)}%)`);
        console.log(`First difference at index ${firstDiffIndex}:`);
        console.log(`  Python: 0x${pythonBytes[firstDiffIndex].toString(16).padStart(2, '0')}`);
        console.log(`  JavaScript: 0x${jsBytes[firstDiffIndex].toString(16).padStart(2, '0')}`);
        
        // Show first few differences
        console.log('\nFirst 10 differences:');
        let diffCount = 0;
        for (let i = 0; i < pythonBytes.length && diffCount < 10; i++) {
            if (pythonBytes[i] !== jsBytes[i]) {
                const pixelIndex = i * 2; // Each byte contains 2 pixels
                const y = Math.floor(pixelIndex / 800);
                const x = pixelIndex % 800;
                console.log(`  Index ${i} (pixel ${pixelIndex}, pos ${x},${y}): Python=0x${pythonBytes[i].toString(16).padStart(2, '0')}, JS=0x${jsBytes[i].toString(16).padStart(2, '0')}`);
                diffCount++;
            }
        }
        
        // Analyze patterns in differences
        const regionSize = 1000; // Check first 1000 bytes for patterns
        const sampleSize = Math.min(regionSize, pythonBytes.length);
        let regionDiffs = 0;
        
        for (let i = 0; i < sampleSize; i++) {
            if (pythonBytes[i] !== jsBytes[i]) {
                regionDiffs++;
            }
        }
        
        console.log(`\nDifferences in first ${sampleSize} bytes: ${regionDiffs} (${(regionDiffs/sampleSize*100).toFixed(1)}%)`);
        
        return false;
    }
}

function analyzeColorDistribution() {
    console.log('\n' + '='.repeat(40));
    console.log('COLOR DISTRIBUTION ANALYSIS');
    console.log('='.repeat(40));
    
    try {
        // Analyze JavaScript color distribution
        const jsPixelsPath = '/Users/superstudio/repos/epaper-display/test-js/output/js-dithered-pixels.json';
        if (fs.existsSync(jsPixelsPath)) {
            const jsPixelData = JSON.parse(fs.readFileSync(jsPixelsPath, 'utf8'));
            const jsColorCounts = new Array(7).fill(0);
            jsPixelData.pixels.forEach(pixel => jsColorCounts[pixel]++);
            
            console.log('JavaScript color distribution:');
            jsPixelData.palette.forEach((color, idx) => {
                console.log(`  Color ${idx} [${color.join(',')}]: ${jsColorCounts[idx]} pixels (${(jsColorCounts[idx]/jsPixelData.pixels.length*100).toFixed(1)}%)`);
            });
        }
        
        console.log('\nNote: For Python color distribution, check the motorcycle_preview.png file');
        console.log('or run process_image.py to see the color statistics in the console output.');
        
    } catch (error) {
        console.log('Could not analyze color distribution:', error.message);
    }
}

async function main() {
    try {
        console.log('Python vs JavaScript E-Paper Output Comparison');
        console.log('='.repeat(60));
        
        // Read both outputs
        const pythonBytes = readPythonOutput();
        const jsBytes = readJavaScriptOutput();
        
        // Compare them
        const isMatch = compareOutputs(pythonBytes, jsBytes);
        
        // Analyze color distribution
        analyzeColorDistribution();
        
        if (isMatch) {
            console.log('\n🎉 SUCCESS: JavaScript output matches Python exactly!');
            console.log('The JavaScript functions are working correctly.');
        } else {
            console.log('\n🔧 The JavaScript functions need debugging.');
            console.log('Check the difference patterns above to identify the issue.');
            
            // Save detailed comparison for analysis
            const outputDir = '/Users/superstudio/repos/epaper-display/test-js/output';
            const comparisonData = {
                pythonBytes: pythonBytes.slice(0, 1000), // First 1000 bytes for analysis
                jsBytes: jsBytes.slice(0, 1000),
                totalBytes: pythonBytes.length,
                differences: []
            };
            
            // Find first 100 differences
            let diffCount = 0;
            for (let i = 0; i < Math.min(1000, pythonBytes.length) && diffCount < 100; i++) {
                if (pythonBytes[i] !== jsBytes[i]) {
                    comparisonData.differences.push({
                        index: i,
                        python: pythonBytes[i],
                        javascript: jsBytes[i],
                        pythonHex: '0x' + pythonBytes[i].toString(16).padStart(2, '0'),
                        jsHex: '0x' + jsBytes[i].toString(16).padStart(2, '0')
                    });
                    diffCount++;
                }
            }
            
            fs.writeFileSync(
                path.join(outputDir, 'comparison-analysis.json'),
                JSON.stringify(comparisonData, null, 2)
            );
            
            console.log('\nDetailed comparison saved to: comparison-analysis.json');
        }
        
    } catch (error) {
        console.error('Comparison failed:', error.message);
        process.exit(1);
    }
}

if (require.main === module) {
    main();
}