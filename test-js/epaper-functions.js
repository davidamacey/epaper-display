// E-Paper JavaScript functions extracted for Node.js testing
// This file contains the core image processing functions from the web interface

// Global variables
let curPal;

// 7-color palette (same as Python and JavaScript)
const palArr = [
    [[0,0,0],[255,255,255]],
    [[0,0,0],[255,255,255],[127,0,0]],
    [[0,0,0],[255,255,255],[127,127,127]],
    [[0,0,0],[255,255,255],[127,127,127],[127,0,0]],
    [[0,0,0],[255,255,255]],
    [[0,0,0],[255,255,255],[220,180,0]],
    [[0,0,0]],
    [[0,0,0],[255,255,255],[0,255,0],[0,0,255],[255,0,0],[255,255,0],[255,128,0]] // 7-color E-Paper
];

// Display configuration: [width, height, color_index]
const epdArr = [[800, 480, 7]]; // 7.3" 7-color display only

function getErr(r, g, b, stdCol) {
    r -= stdCol[0];
    g -= stdCol[1];
    b -= stdCol[2];
    return r * r + g * g + b * b;
}

function getNear(r, g, b) {
    // Clamp and round input values for better matching
    r = Math.max(0, Math.min(255, Math.round(r)));
    g = Math.max(0, Math.min(255, Math.round(g)));
    b = Math.max(0, Math.min(255, Math.round(b)));
    
    let ind = 0;
    let err = getErr(r, g, b, curPal[0]);
    for (let i = 1; i < curPal.length; i++) {
        let cur = getErr(r, g, b, curPal[i]);
        if (cur < err) {
            err = cur;
            ind = i;
        }
    }
    
    return ind;
}

function addVal(c, r, g, b, k) {
    return [c[0] + (r * k) / 32, c[1] + (g * k) / 32, c[2] + (b * k) / 32];
}

function setVal(pDst, index, colorIndex) {
    pDst.data[index] = curPal[colorIndex][0];
    pDst.data[index + 1] = curPal[colorIndex][1];
    pDst.data[index + 2] = curPal[colorIndex][2];
    pDst.data[index + 3] = 255;
}

function getVal_7color(p, i) {
    const r = p.data[i];
    const g = p.data[i + 1];
    const b = p.data[i + 2];
    return getNear(r, g, b);
}

// Floyd-Steinberg dithering function (matches JavaScript procImg)
function floydSteinbergDither(imageData, width, height, palette) {
    console.log(`Starting dithering: ${width}x${height}, palette:`, palette);
    
    // Set the current palette
    curPal = palette;
    
    // Create result array for dithered image
    const result = new Array(width * height);
    
    // Error arrays for dithering (same as JavaScript)
    const errArr = [new Array(width), new Array(width)];
    let aInd = 0;
    let bInd = 1;
    
    // Initialize error arrays
    for (let i = 0; i < width; i++) {
        errArr[0][i] = [0, 0, 0];
        errArr[1][i] = [0, 0, 0];
    }
    
    let index = 0;
    
    for (let j = 0; j < height; j++) {
        // Swap error arrays (same as JavaScript)
        aInd = ((bInd = aInd) + 1) & 1;
        for (let i = 0; i < width; i++) {
            errArr[bInd][i] = [0, 0, 0];
        }
        
        for (let i = 0; i < width; i++) {
            const pos = (j * width + i) * 4;
            const old = errArr[aInd][i];
            
            // Get original pixel + accumulated error
            const r = imageData.data[pos] + old[0];
            const g = imageData.data[pos + 1] + old[1];
            const b = imageData.data[pos + 2] + old[2];
            
            // Find nearest color
            const colorIndex = getNear(r, g, b);
            const colVal = curPal[colorIndex];
            
            // Store result
            result[index] = colorIndex;
            index++;
            
            // Calculate error
            const rErr = r - colVal[0];
            const gErr = g - colVal[1];
            const bErr = b - colVal[2];
            
            // Distribute error (Floyd-Steinberg pattern - matches Python exactly)
            if (i === 0) {
                // Left edge
                const nextRow = addVal([0, 0, 0], rErr, gErr, bErr, 7.0);
                errArr[bInd][i][0] += nextRow[0];
                errArr[bInd][i][1] += nextRow[1]; 
                errArr[bInd][i][2] += nextRow[2];
                if (i + 1 < width) {
                    const nextRowNext = addVal([0, 0, 0], rErr, gErr, bErr, 2.0);
                    errArr[bInd][i + 1][0] += nextRowNext[0];
                    errArr[bInd][i + 1][1] += nextRowNext[1];
                    errArr[bInd][i + 1][2] += nextRowNext[2];
                    const currRowNext = addVal([0, 0, 0], rErr, gErr, bErr, 7.0);
                    errArr[aInd][i + 1][0] += currRowNext[0];
                    errArr[aInd][i + 1][1] += currRowNext[1];
                    errArr[aInd][i + 1][2] += currRowNext[2];
                }
            } else if (i === width - 1) {
                // Right edge
                const nextRowPrev = addVal([0, 0, 0], rErr, gErr, bErr, 7.0);
                errArr[bInd][i - 1][0] += nextRowPrev[0];
                errArr[bInd][i - 1][1] += nextRowPrev[1];
                errArr[bInd][i - 1][2] += nextRowPrev[2];
                const nextRow = addVal([0, 0, 0], rErr, gErr, bErr, 9.0);
                errArr[bInd][i][0] += nextRow[0];
                errArr[bInd][i][1] += nextRow[1];
                errArr[bInd][i][2] += nextRow[2];
            } else {
                // Middle
                const nextRowPrev = addVal([0, 0, 0], rErr, gErr, bErr, 3.0);
                errArr[bInd][i - 1][0] += nextRowPrev[0];
                errArr[bInd][i - 1][1] += nextRowPrev[1];
                errArr[bInd][i - 1][2] += nextRowPrev[2];
                const nextRow = addVal([0, 0, 0], rErr, gErr, bErr, 5.0);
                errArr[bInd][i][0] += nextRow[0];
                errArr[bInd][i][1] += nextRow[1];
                errArr[bInd][i][2] += nextRow[2];
                const nextRowNext = addVal([0, 0, 0], rErr, gErr, bErr, 1.0);
                errArr[bInd][i + 1][0] += nextRowNext[0];
                errArr[bInd][i + 1][1] += nextRowNext[1];
                errArr[bInd][i + 1][2] += nextRowNext[2];
                if (i + 1 < width) {
                    const currRowNext = addVal([0, 0, 0], rErr, gErr, bErr, 7.0);
                    errArr[aInd][i + 1][0] += currRowNext[0];
                    errArr[aInd][i + 1][1] += currRowNext[1];
                    errArr[aInd][i + 1][2] += currRowNext[2];
                }
            }
        }
    }
    
    console.log(`Dithering complete. First 20 pixels:`, result.slice(0, 20));
    return result;
}

// Convert result to ESP32 byte format (2 pixels per byte)
function convertToEsp32Format(pixelArray) {
    const bytes = [];
    
    for (let i = 0; i < pixelArray.length; i += 2) {
        const pixel1 = pixelArray[i] || 0;
        const pixel2 = pixelArray[i + 1] || 0;
        
        // Pack 2 pixels per byte: (pixel1 << 4) | pixel2
        const byteVal = (pixel1 << 4) | pixel2;
        bytes.push(byteVal);
    }
    
    console.log(`Converted ${pixelArray.length} pixels to ${bytes.length} bytes`);
    console.log(`First 20 bytes: [${bytes.slice(0, 20).map(b => '0x' + b.toString(16).padStart(2, '0')).join(', ')}]`);
    
    return bytes;
}

module.exports = {
    palArr,
    epdArr,
    getNear,
    addVal,
    getErr,
    setVal,
    getVal_7color,
    floydSteinbergDither,
    convertToEsp32Format
};