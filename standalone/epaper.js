// E-Paper Display JavaScript - Standalone Debug Version
// Full featured version with comprehensive logging and data export

var srcBox, srcImg, dstImg;
var epdArr, epdInd, palArr;
var curPal;
var source;
var dX, dY, dW, dH, sW, sH;
var pxInd, stInd;
var dispW, dispH;
var xhReq, dispX;
var rqPrf, rqMsg;

// Debug variables
var lastProcessedData = null;
var lastEncodedData = null;
var processingLog = [];

function getElm(n) { 
    return document.getElementById(n); 
}

function setInn(n, i) { 
    document.getElementById(n).innerHTML = i; 
}

// Enhanced logging functions
function debugLog(message) {
    console.log('[DEBUG] ' + message);
    processingLog.push(new Date().toISOString() + ': ' + message);
    
    // Also show in UI debug output
    var debugOutput = getElm('debugOutput');
    if (debugOutput) {
        debugOutput.innerHTML += '<div>' + new Date().toLocaleTimeString() + ': ' + message + '</div>';
        debugOutput.scrollTop = debugOutput.scrollHeight;
    }
}

function clearConsole() {
    console.clear();
    processingLog = [];
    var debugOutput = getElm('debugOutput');
    if (debugOutput) {
        debugOutput.innerHTML = '';
    }
    debugLog('Console cleared');
}

function showDebugInfo() {
    debugLog('=== DEBUG INFO ===');
    debugLog('Current palette: ' + JSON.stringify(curPal));
    debugLog('Current epdInd: ' + epdInd);
    debugLog('Source image dimensions: ' + (srcImg ? (srcImg.width + 'x' + srcImg.height) : 'No image'));
    debugLog('Canvas dimensions: dW=' + dW + ', dH=' + dH);
    debugLog('Processing log entries: ' + processingLog.length);
    
    if (lastProcessedData) {
        debugLog('Last processed data: ' + lastProcessedData.length + ' pixels');
        debugLog('First 20 pixels: [' + lastProcessedData.slice(0, 20).join(', ') + ']');
    }
    
    if (lastEncodedData) {
        debugLog('Last encoded data: ' + lastEncodedData.length + ' bytes');
        debugLog('First 20 encoded: ' + lastEncodedData.substring(0, 40));
    }
}

// Data download functionality
function downloadEncodedData() {
    if (!lastEncodedData || !lastProcessedData) {
        debugLog('No data to download - process an image first');
        alert('No data to download. Please process an image first.');
        return;
    }
    
    var data = {
        timestamp: new Date().toISOString(),
        imageInfo: {
            dimensions: srcImg ? (srcImg.width + 'x' + srcImg.height) : 'unknown',
            processingMode: 'auto-scale with aspect ratio preservation',
            palette: curPal,
            totalPixels: lastProcessedData.length
        },
        pixelData: lastProcessedData,
        encodedData: lastEncodedData,
        colorDistribution: getColorDistribution(lastProcessedData),
        firstRowAnalysis: analyzeFirstRow(lastProcessedData),
        processingLog: processingLog
    };
    
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'epaper-debug-data-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    debugLog('Downloaded debug data file: ' + a.download);
}

function getColorDistribution(pixelArray) {
    var counts = [0, 0, 0, 0, 0, 0, 0];
    for (var i = 0; i < pixelArray.length; i++) {
        if (pixelArray[i] >= 0 && pixelArray[i] < 7) {
            counts[pixelArray[i]]++;
        }
    }
    return {
        black: counts[0], white: counts[1], green: counts[2], 
        blue: counts[3], red: counts[4], yellow: counts[5], orange: counts[6]
    };
}

function analyzeFirstRow(pixelArray) {
    var firstRow = pixelArray.slice(0, 800); // First row of 800px display
    var analysis = {
        firstPixels: firstRow.slice(0, 35),
        isSquaresPattern: false,
        expectedSquares: [0,0,0,0,0,1,1,1,1,1,2,2,2,2,2,3,3,3,3,3,4,4,4,4,4,5,5,5,5,5,6,6,6,6,6]
    };
    
    // Check for SQUARES pattern
    analysis.isSquaresPattern = true;
    for (var i = 0; i < 35 && i < firstRow.length; i++) {
        if (firstRow[i] !== analysis.expectedSquares[i]) {
            analysis.isSquaresPattern = false;
            break;
        }
    }
    
    return analysis;
}

function processFiles(files) {
    debugLog('Processing file: ' + files[0].name + ' (size: ' + files[0].size + ' bytes)');
    
    var file = files[0];
    var reader = new FileReader();
    srcImg = new Image();
    reader.onload = function(e) {
        debugLog('File loaded successfully');
        setInn('srcBox', '<img id="imgView" class="sourceImage">');
        var img = getElm('imgView');
        img.src = e.target.result;
        srcImg.src = e.target.result;
        srcImg.onload = function() {
            debugLog('Source image loaded: ' + srcImg.width + 'x' + srcImg.height);
        };
    };
    reader.readAsDataURL(file);
}

function drop(e) {
    e.stopPropagation();
    e.preventDefault();
    var files = e.dataTransfer.files;
    processFiles(files);
}

function ignoreDrag(e) {
    e.stopPropagation();
    e.preventDefault();
}

function getNud(nm, vl) {
    return '<td class="comment">' + nm + ':</td>' +
           '<td><input id="nud_' + nm + '" class="nud" type="number" value="' + vl + '"/></td>';
}

function Btn(nm, tx, fn) {
    if (nm == 0) {
        return '<div><label id="lbl_' + nm + '" class="menu_button" for="_' + nm + '">' + tx + '</label>' +
               '<input class="hidden_input" id="_' + nm + '" type="file" onchange="' + fn + '"/></div>';
    } else {
        return '<div><label id="lbl_' + nm + '" class="menu_button" for="_' + nm + '">' + tx + '</label>' +
               '<input class="hidden_input" id="_' + nm + '" type="button" onclick="' + fn + '"/></div>';
    }
}

function RB(vl, tx) {
    return '<input type="radio" name="kind" value="m' + vl +
           '" onclick="rbClick(' + vl + ');"' + (vl == 0 ? 'checked="true"' : '') + '/>' + tx;
}

// Initialize when page loads
window.onload = function() {
    srcBox = getElm('srcBox');
    srcBox.ondragenter = ignoreDrag;
    srcBox.ondragover = ignoreDrag;
    srcBox.ondrop = drop;
    srcImg = 0;
    epdInd = 0;

    // Color palettes for different displays
    palArr = [
        [[0,0,0],[255,255,255]],
        [[0,0,0],[255,255,255],[127,0,0]],
        [[0,0,0],[255,255,255],[127,127,127]],
        [[0,0,0],[255,255,255],[127,127,127],[127,0,0]],
        [[0,0,0],[255,255,255]],
        [[0,0,0],[255,255,255],[220,180,0]],
        [[0,0,0]],
        [[0,0,0],[255,255,255],[0,255,0],[0,0,255],[255,0,0],[255,255,0],[255,128,0]] // 7-color E-Paper
    ];
    
    // Display configurations: [width, height, color_index]
    epdArr = [[800, 480, 7]]; // 7.3" 7-color display only
    
    // Create menu buttons
    setInn('BT',
        Btn(0, 'Select image file', 'processFiles(this.files);') +
        '<div style="padding:5px 0;border-top:1px solid #ccc;margin:5px 0;"><b>Auto-scale to display:</b></div>' +
        Btn(1, 'Auto: mono', 'setActiveButton(1);procImg(true,false,true);') +
        Btn(2, 'Auto: color', 'setActiveButton(2);procImg(true,true,true);') +
        Btn(3, 'Auto dither: mono', 'setActiveButton(3);procImg(false,false,true);') +
        Btn(4, 'Auto dither: color', 'setActiveButton(4);procImg(false,true,true);') +
        '<div style="padding:5px 0;border-top:1px solid #ccc;margin:5px 0;"><b>Manual crop:</b></div>' +
        Btn(5, 'Manual: mono', 'setActiveButton(5);procImg(true,false,false);') +
        Btn(6, 'Manual: color', 'setActiveButton(6);procImg(true,true,false);') +
        Btn(7, 'Manual dither: mono', 'setActiveButton(7);procImg(false,false,false);') +
        Btn(8, 'Manual dither: color', 'setActiveButton(8);procImg(false,true,false);') +
        '<div style="padding:5px 0;border-top:1px solid #ccc;margin:5px 0;"></div>' +
        Btn(9, 'Upload image', 'uploadImage();') +
        '<div style="padding:5px 0;border-top:1px solid #ccc;margin:5px 0;"><b>Test patterns:</b></div>' +
        Btn(10, 'Test: 7 colors', "testPattern(10,'TEST','7 colors');") +
        Btn(11, 'Test: Checkerboard', "testPattern(11,'CHECKERBOARD','Checkerboard');") +
        Btn(12, 'Test: SQUARES', "testPattern(12,'SQUARES','SQUARES Debug');") +
        Btn(13, 'Test: Stripes', "testPattern(13,'STRIPES','Stripes');") +
        Btn(14, 'Test: Text', "testPattern(14,'TEXT','Text');") +
        Btn(15, 'Test: Motorcycle Image', "testPattern(15,'IMAGE','Motorcycle');") +
        Btn(16, 'Clear display', "testPattern(16,'CLEAR','Clear');")
    );

    setInn('XY', getNud('x', '0') + getNud('y', '0'));
    setInn('WH', getNud('w', '200') + getNud('h', '200'));
    setInn('RB', RB(0, '7.3 inch 7-color (800x480)'));
};

function rbClick(index) {
    getElm('nud_w').value = "" + epdArr[index][0];
    getElm('nud_h').value = "" + epdArr[index][1];
    getElm('nud_x').value = "0";
    getElm('nud_y').value = "0";
    epdInd = index;
    // Re-process image if one is loaded
    if (document.getElementsByClassName('sourceImage').length > 0) {
        setActiveButton(1);
        procImg(true, false, true);
    }
}

function getVal(p, i) {
    if ((p.data[i] == 0x00) && (p.data[i + 1] == 0x00)) return 0;
    if ((p.data[i] == 0xFF) && (p.data[i + 1] == 0xFF)) return 1;
    if ((p.data[i] == 0x7F) && (p.data[i + 1] == 0x7F)) return 2;
    return 3;
}

function getVal_7color(p, i) {
    var r = p.data[i];
    var g = p.data[i + 1];
    var b = p.data[i + 2];
    return getNear(r, g, b);
}

function setVal(p, i, c) {
    p.data[i] = curPal[c][0];
    p.data[i + 1] = curPal[c][1];
    p.data[i + 2] = curPal[c][2];
    p.data[i + 3] = 255;
}

function addVal(c, r, g, b, k) {
    return [c[0] + (r * k) / 32, c[1] + (g * k) / 32, c[2] + (b * k) / 32];
}

function getErr(r, g, b, stdCol) {
    r -= stdCol[0];
    g -= stdCol[1];
    b -= stdCol[2];
    return r * r + g * g + b * b;
}

function getNear(r, g, b) {
    // Clamp and round input values
    r = Math.max(0, Math.min(255, Math.round(r)));
    g = Math.max(0, Math.min(255, Math.round(g)));
    b = Math.max(0, Math.min(255, Math.round(b)));
    
    // USE THE ACTUAL PALETTE, NOT HARDCODED VALUES!
    if (!curPal || curPal.length === 0) {
        console.error('getNear: curPal is not set!');
        return 0;
    }
    
    // Find nearest color in ACTUAL palette
    var minDist = 999999999;
    var bestIdx = 0;
    for (var i = 0; i < curPal.length; i++) {
        var pr = curPal[i][0];
        var pg = curPal[i][1];
        var pb = curPal[i][2];
        var dist = (r - pr) * (r - pr) + (g - pg) * (g - pg) + (b - pb) * (b - pb);
        if (dist < minDist) {
            minDist = dist;
            bestIdx = i;
        }
    }
    
    // Debug orange specifically
    if (r > 250 && g > 120 && g < 140 && b < 10) {
        console.log('Orange color detected! RGB(' + r + ',' + g + ',' + b + ') -> idx:' + bestIdx);
    }
    
    return bestIdx;
}

function procImgAuto(isLvl, isRed) { 
    procImg(isLvl, isRed, true); 
}

function setActiveButton(btnId) {
    // Remove active class from all buttons
    for (var i = 1; i <= 20; i++) {
        var lbl = getElm('lbl_' + i);
        if (lbl) lbl.classList.remove('active');
    }
    // Add active class to selected button
    var activeLbl = getElm('lbl_' + btnId);
    if (activeLbl) activeLbl.classList.add('active');
}

function testPattern(btnId, cmd, name) {
    setActiveButton(btnId);
    debugLog('Creating test pattern: ' + name + ' (' + cmd + ')');
    setInn('logTag', 'Creating test pattern: ' + name);
    
    // Create test pattern canvas
    var testCanvas = document.createElement('canvas');
    testCanvas.width = 800;
    testCanvas.height = 480;
    var ctx = testCanvas.getContext('2d');
    
    // Fill with white background
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 800, 480);
    
    switch(cmd) {
        case 'TEST':
            createSevenColorTest(ctx);
            break;
        case 'CHECKERBOARD':
        case 'CHECKER':
            createCheckerboard(ctx);
            break;
        case 'SQUARES':
            createSquaresPattern(ctx);
            break;
        case 'STRIPES':
            createStripesPattern(ctx);
            break;
        case 'TEXT':
            createTextPattern(ctx);
            break;
        case 'IMAGE':
            createMotorcyclePattern(ctx);
            break;
        case 'CLEAR':
            // Already white
            break;
    }
    
    // Display the test pattern
    setInn('srcBox', '<canvas id="testCanvas" width="400" height="240" style="border:1px solid #ccc;"></canvas>');
    var displayCanvas = getElm('testCanvas');
    var displayCtx = displayCanvas.getContext('2d');
    displayCtx.drawImage(testCanvas, 0, 0, 400, 240);
    
    // Set as source image for processing
    srcImg = new Image();
    srcImg.onload = function() {
        debugLog('Test pattern created: ' + srcImg.width + 'x' + srcImg.height);
        setInn('logTag', 'Test pattern ready for processing');
    };
    srcImg.src = testCanvas.toDataURL();
}

function procImg(isLvl, isRed, autoScale) {
    if (document.getElementsByClassName('sourceImage').length == 0) {
        alert('First select image');
        return;
    }

    var palInd = epdArr[epdInd][2];

    if (isRed && ((palInd & 1) == 0)) {
        alert('This white-black display');
        return;
    }

    // For 7.3" 7-color display, ALWAYS use palette 7 regardless of isRed flag
    // The isRed flag is for other displays, not the 7-color one
    if (epdInd === 0) { // 7.3" display is index 0
        // Always use full 7-color palette
        curPal = palArr[7];
        console.log('7.3" display: forcing 7-color palette');
    } else {
        // Other displays: modify palette based on isRed
        if (!isRed) palInd = palInd & 0xFE;
        curPal = palArr[palInd];
    }
    console.log('Using palette index:', palInd, 'Palette:', curPal);
    console.log('Palette colors:');
    for (var palIdx = 0; palIdx < curPal.length; palIdx++) {
        console.log('  Color', palIdx + ':', curPal[palIdx]);
    }
    
    getElm('dstBox').innerHTML =
        '<span class="title">Processed image</span><br><canvas id="canvas"></canvas>';
    var canvas = getElm('canvas');
    sW = srcImg.width;
    sH = srcImg.height;
    console.log('srcImg dimensions:', sW, 'x', sH, 'srcImg:', srcImg);
    
    source = getElm('source');
    console.log('Source canvas element:', source);
    if (!source) {
        console.error('Source canvas not found! Creating one...');
        source = document.createElement('canvas');
        source.id = 'source';
        source.className = 'hidden_input';
        document.body.appendChild(source);
    }

    // Get display dimensions
    var displayW = epdArr[epdInd][0];
    var displayH = epdArr[epdInd][1];

    if (autoScale) {
        // If image is exact display size, no scaling required - just process
        if (sW === displayW && sH === displayH) {
            console.log('Image is exact display size (' + displayW + 'x' + displayH + '), processing directly without scaling');
            source.width = sW;
            source.height = sH;
            source.getContext('2d').drawImage(srcImg, 0, 0, sW, sH);
            dX = 0; dY = 0; dW = sW; dH = sH;
        } else {
            // Auto-scale to fit display (preserve aspect ratio)
            var scale = Math.min(displayW / sW, displayH / sH);
            var scaledW = Math.floor(sW * scale);
            var scaledH = Math.floor(sH * scale);
            var offsetX = Math.floor((displayW - scaledW) / 2);
            var offsetY = Math.floor((displayH - scaledH) / 2);
            console.log('Scaling:', scale, 'Size:', scaledW + 'x' + scaledH, 'Offset:', offsetX + ',' + offsetY);

            // Create source canvas with ONLY the scaled image (no borders)
            source.width = scaledW;
            source.height = scaledH;
            source.getContext('2d').drawImage(srcImg, 0, 0, scaledW, scaledH);

            // Verify source canvas has image data
            var sourceData = source.getContext('2d').getImageData(0, 0, Math.min(20, scaledW), 1);
            console.log('Source canvas first 20 bytes:', Array.from(sourceData.data.slice(0, 20)));

            // Process the scaled image area only
            dX = 0; dY = 0; dW = scaledW; dH = scaledH;
            sW = scaledW; sH = scaledH;
        }

        // Update UI
        getElm('nud_x').value = '0';
        getElm('nud_y').value = '0';
        getElm('nud_w').value = dW;
        getElm('nud_h').value = dH;
    } else {
        // Manual crop mode
        source.width = sW;
        source.height = sH;
        source.getContext('2d').drawImage(srcImg, 0, 0, sW, sH);
        dX = parseInt(getElm('nud_x').value);
        dY = parseInt(getElm('nud_y').value);
        dW = parseInt(getElm('nud_w').value);
        dH = parseInt(getElm('nud_h').value);
    }

    if ((dW < 3) || (dH < 3)) {
        alert('Image is too small');
        return;
    }

    canvas.width = dW;
    canvas.height = dH;
    console.log('Canvas dimensions set to:', dW, 'x', dH);
    var ctx = canvas.getContext('2d');
    var index = 0;
    var pSrc = source.getContext('2d').getImageData(0, 0, sW, sH);
    console.log('Source image data - first 20 bytes:', Array.from(pSrc.data.slice(0, 20)));
    console.log('Source size:', sW, 'x', sH, 'vs display size:', dW, 'x', dH);
    var pDst = ctx.createImageData(dW, dH);
    
    // Initialize to white background
    for (var initIdx = 0; initIdx < pDst.data.length; initIdx += 4) {
        pDst.data[initIdx] = 255; 
        pDst.data[initIdx + 1] = 255; 
        pDst.data[initIdx + 2] = 255; 
        pDst.data[initIdx + 3] = 255;
    }
    console.log('pDst ImageData dimensions:', pDst.width, 'x', pDst.height, 'data length:', pDst.data.length);

    if (isLvl) {
        // Level mode (no dithering)
        for (var j = 0; j < dH; j++) {
            var y = dY + j;
            if ((y < 0) || (y >= sH)) {
                for (var i = 0; i < dW; i++, index += 4) setVal(pDst, index, (i + j) % 2 == 0 ? 1 : 0);
                continue;
            }

            for (var i = 0; i < dW; i++) {
                var x = dX + i;

                if ((x < 0) || (x >= sW)) {
                    setVal(pDst, index, (i + j) % 2 == 0 ? 1 : 0);
                    index += 4;
                    continue;
                }

                var pos = (y * sW + x) * 4;
                var nearColor = getNear(pSrc.data[pos], pSrc.data[pos + 1], pSrc.data[pos + 2]);
                if (index < 80) {
                    console.log('Level mode pixel', index / 4, 'RGB:', pSrc.data[pos], pSrc.data[pos + 1], pSrc.data[pos + 2], '-> color', nearColor);
                }
                setVal(pDst, index, nearColor);
                index += 4;
            }
        }
    } else {
        // Dithering mode (Floyd-Steinberg)
        var aInd = 0;
        var bInd = 1;
        var errArr = new Array(2);
        errArr[0] = new Array(dW);
        errArr[1] = new Array(dW);

        for (var i = 0; i < dW; i++)
            errArr[bInd][i] = [0, 0, 0];

        for (var j = 0; j < dH; j++) {
            var y = dY + j;

            if ((y < 0) || (y >= sH)) {
                for (var i = 0; i < dW; i++, index += 4) setVal(pDst, index, (i + j) % 2 == 0 ? 1 : 0);
                continue;
            }

            aInd = ((bInd = aInd) + 1) & 1;
            for (var i = 0; i < dW; i++) errArr[bInd][i] = [0, 0, 0];

            for (var i = 0; i < dW; i++) {
                var x = dX + i;

                if ((x < 0) || (x >= sW)) {
                    setVal(pDst, index, (i + j) % 2 == 0 ? 1 : 0);
                    index += 4;
                    continue;
                }

                var pos = (y * sW + x) * 4;
                var old = errArr[aInd][i];
                var r = pSrc.data[pos] + old[0];
                var g = pSrc.data[pos + 1] + old[1];
                var b = pSrc.data[pos + 2] + old[2];
                var colorIndex = getNear(r, g, b);
                var colVal = curPal[colorIndex];
                setVal(pDst, index, colorIndex);
                index += 4;
                r = (r - colVal[0]);
                g = (g - colVal[1]);
                b = (b - colVal[2]);

                if (i == 0) {
                    errArr[bInd][i] = addVal(errArr[bInd][i], r, g, b, 7.0);
                    errArr[bInd][i + 1] = addVal(errArr[bInd][i + 1], r, g, b, 2.0);
                    errArr[aInd][i + 1] = addVal(errArr[aInd][i + 1], r, g, b, 7.0);
                } else if (i == dW - 1) {
                    errArr[bInd][i - 1] = addVal(errArr[bInd][i - 1], r, g, b, 7.0);
                    errArr[bInd][i] = addVal(errArr[bInd][i], r, g, b, 9.0);
                } else {
                    errArr[bInd][i - 1] = addVal(errArr[bInd][i - 1], r, g, b, 3.0);
                    errArr[bInd][i] = addVal(errArr[bInd][i], r, g, b, 5.0);
                    errArr[bInd][i + 1] = addVal(errArr[bInd][i + 1], r, g, b, 1.0);
                    errArr[aInd][i + 1] = addVal(errArr[aInd][i + 1], r, g, b, 7.0);
                }
            }
        }
    }

    canvas.getContext('2d').putImageData(pDst, 0, 0);
    
    debugLog('Image processing complete - ' + (isLvl ? 'Level mode' : 'Dithering mode'));
    debugLog('Final canvas size: ' + canvas.width + 'x' + canvas.height);
}

// Upload functions
function byteToStr(v) { 
    return String.fromCharCode((v & 0xF) + 97, ((v >> 4) & 0xF) + 97); 
}

function wordToStr(v) { 
    return byteToStr(v & 0xFF) + byteToStr((v >> 8) & 0xFF); 
}

function u_send(cmd, next) {
    xhReq.open('POST', rqPrf + cmd, true);
    xhReq.send('');
    if (next) stInd++;
    return 0;
}

function u_next() {
    lnInd = 0;
    pxInd = 0;
    u_send('NEXT_', true);
}

function u_done() {
    setInn('logTag', 'Complete!');
    return u_send('SHOW_', true);
}

function u_show(a, k1, k2) {
    var x = '' + (k1 + k2 * pxInd / a.length);
    if (x.length > 5) x = x.substring(0, 5);
    setInn('logTag', 'Progress: ' + x + '%');
    return u_send(rqMsg + wordToStr(rqMsg.length) + 'LOAD_', pxInd >= a.length);
}

function u_data(a, c, k1, k2) {
    rqMsg = '';
    
    debugLog('u_data called - mode: ' + c + ', current pxInd: ' + pxInd + ', array length: ' + a.length);

    if (c == -1) {
        debugLog('Using 16-bit word packing mode');
        while ((pxInd < a.length) && (rqMsg.length < 1000)) {
            var v = 0;
            for (var i = 0; i < 16; i += 2) if (pxInd < a.length) v |= (a[pxInd++] << i);
            rqMsg += wordToStr(v);
        }
    } else if (c == -2) {
        debugLog('Using 7-color display mode (2 pixels per byte)');
        var bytesThisChunk = 0;
        // For standalone mode, process all data at once instead of 1000 char chunks
        var isStandalone = (typeof window !== 'undefined');
        var maxChars = isStandalone ? a.length : 1000; // Standalone: process all, ESP32: chunk
        debugLog('Processing mode: ' + (isStandalone ? 'Standalone (all data)' : 'ESP32 chunked') + 
                ', maxChars: ' + maxChars + ', total pixels: ' + a.length);
        
        // In standalone mode: process all pixels. In ESP32 mode: limit to 1000 chars per chunk
        while (pxInd < a.length && (isStandalone || rqMsg.length < 1000)) {
            // Pack 2 pixels per byte: (pixel1 << 4) | pixel2
            var pixel1 = (pxInd < a.length) ? a[pxInd++] : 0;
            var pixel2 = (pxInd < a.length) ? a[pxInd++] : 0;
            var byte_val = (pixel1 << 4) | pixel2;
            var encoded = byteToStr(byte_val);
            
            // Debug first few bytes and critical pattern bytes
            if (bytesThisChunk < 20) {
                debugLog('Byte ' + bytesThisChunk + ': pixels[' + pixel1 + ',' + pixel2 + '] -> 0x' + 
                        byte_val.toString(16).toUpperCase().padStart(2, '0') + ' -> "' + encoded + '"');
            }
            
            rqMsg += encoded;
            bytesThisChunk++;
        }
        
        debugLog('Encoded ' + bytesThisChunk + ' bytes in this chunk. Total pixels processed: ' + pxInd);
        
        // Store encoded data for debugging
        if (!lastEncodedData) lastEncodedData = '';
        lastEncodedData += rqMsg;
        
    } else {
        debugLog('Using bit-packed mode for color ' + c);
        while ((pxInd < a.length) && (rqMsg.length < 1000)) {
            var v = 0;
            for (var i = 0; i < 8; i++) if ((pxInd < a.length) && (a[pxInd++] != c)) v |= (128 >> i);
            rqMsg += byteToStr(v);
        }
    }
    
    debugLog('Generated message length: ' + rqMsg.length + ' characters');
    return u_show(a, k1, k2);
}

function u_line(a, c, k1, k2) {
    var x;
    rqMsg = '';
    while (rqMsg.length < 1000) {
        x = 0;
        while (x < 122) {
            var v = 0;
            for (var i = 0; (i < 8) && (x < 122); i++, x++) if (a[pxInd++] != c) v |= (128 >> i);
            rqMsg += byteToStr(v);
        }
    }
    return u_show(a, k1, k2);
}

function uploadImage() {
    var c = getElm('canvas');
    debugLog('Starting upload process');
    
    if (!c) { 
        debugLog('ERROR: No canvas found - process an image first');
        alert('No processed image found! Please process an image first.');
        return; 
    }
    
    // Prevent duplicate uploads - check if already uploading
    if (window.uploadInProgress) {
        debugLog('Upload already in progress, ignoring duplicate call');
        return;
    }
    window.uploadInProgress = true;
    
    // Reset debug data
    lastEncodedData = '';
    processingLog.push('=== UPLOAD STARTED ===');
    
    // Ensure palette is set correctly for 7-color display
    // Force 7-color palette for our display (index 7)
    curPal = palArr[7];
    console.log('Upload: Using 7-color palette:', curPal);
    
    var imgW = c.width;
    var imgH = c.height;
    console.log('Dithered image size:', imgW, 'x', imgH);

    // Create full-size display canvas for upload
    var displayW = 800;
    var displayH = 480;
    
    // Get image data - handle both exact size and scaled images
    var p;
    if (imgW === displayW && imgH === displayH) {
        console.log('Canvas already correct size (' + displayW + 'x' + displayH + '), using directly');
        p = c.getContext('2d').getImageData(0, 0, displayW, displayH);
    } else {
        console.log('Canvas size ' + imgW + 'x' + imgH + ' needs padding to ' + displayW + 'x' + displayH);
        var uploadCanvas = document.createElement('canvas');
        uploadCanvas.width = displayW;
        uploadCanvas.height = displayH;
        var uploadCtx = uploadCanvas.getContext('2d');
        
        // Fill with white background
        uploadCtx.fillStyle = 'white';
        uploadCtx.fillRect(0, 0, displayW, displayH);
        
        // Center the dithered image (preserve aspect ratio positioning)
        var offsetX = Math.floor((displayW - imgW) / 2);
        var offsetY = Math.floor((displayH - imgH) / 2);
        uploadCtx.drawImage(c, offsetX, offsetY);
        console.log('Centered dithered image at', offsetX, offsetY, 'in', displayW + 'x' + displayH, 'canvas');
        
        // Get image data from the full-size canvas
        p = uploadCtx.getImageData(0, 0, displayW, displayH);
    }
    
    console.log('Upload canvas size:', displayW, 'x', displayH, 'ImageData length:', p.data.length);
    console.log('Upload canvas first 20 bytes:', Array.from(p.data.slice(0, 20)));
    
    var w = dispW = displayW;
    var h = dispH = displayH;
    var a = new Array(w * h);
    var i = 0;
    
    for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++, i++) {
            a[i] = getVal_7color(p, (y * w + x) * 4);
            // Debug first few pixels
            if (i < 10) {
                var idx = (y * w + x) * 4;
                var r = p.data[idx], g = p.data[idx + 1], b = p.data[idx + 2];
                debugLog('Pixel ' + i + ' RGB(' + r + ',' + g + ',' + b + ') -> color ' + a[i]);
            }
        }
    }
    
    // Store processed data for debugging
    lastProcessedData = a.slice(); // Copy array
    
    var colorDist = getColorDistribution(a);
    debugLog('Processed ' + a.length + ' pixels');
    debugLog('Color distribution: ' + JSON.stringify(colorDist));
    debugLog('First 20 pixels: [' + a.slice(0, 20).join(', ') + ']');
    
    // Check for SQUARES pattern
    var firstRowAnalysis = analyzeFirstRow(a);
    if (firstRowAnalysis.isSquaresPattern) {
        debugLog('✓ SQUARES PATTERN DETECTED!');
        debugLog('First row matches expected sequence perfectly');
    } else {
        debugLog('Pattern analysis: First 35 pixels = [' + firstRowAnalysis.firstPixels.join(', ') + ']');
    }
    dispX = 0;
    pxInd = 0;
    stInd = 0;
    xhReq = new XMLHttpRequest();
    rqPrf = 'http://' + getElm('ip_addr').value + '/';

    // Check if we're in standalone mode or connecting to ESP32
    var ipAddr = getElm('ip_addr').value;
    var isStandalone = (ipAddr === 'localhost' || ipAddr === '127.0.0.1' || ipAddr === '192.168.1.100');
    
    if (isStandalone) {
        // Standalone mode - process encoding directly for debugging
        debugLog('Standalone mode: Processing encoding directly for debugging');
        
        pxInd = 0; // Reset pixel index
        stInd = 0; // Reset stage index
        
        // Pack 2 pixels per byte for 7-color display
        u_data(a, -2, 0, 100);
        u_done();
        
        debugLog('Standalone encoding complete. Generated ' + lastEncodedData.length + ' encoded characters');
        
        setTimeout(function() { window.uploadInProgress = false; }, 1000);
        return true;
    } else {
        // ESP32 mode - send HTTP requests to actual hardware
        debugLog('ESP32 mode: Sending HTTP requests to ' + ipAddr);
        
        // Step 1: Initialize display
        sendHttpRequest('EPDa_', '', function() {
            debugLog('EPD initialized, encoding and sending image data...');
            
            // Encode the image data
            pxInd = 0;
            u_data(a, -2, 0, 100);
            
            // Step 2: Send encoded data
            sendHttpRequest('LOAD_', lastEncodedData, function() {
                debugLog('Image data loaded, refreshing display...');
                
                // Step 3: Refresh display
                sendHttpRequest('SHOW_', '', function() {
                    debugLog('ESP32 upload and display complete!');
                    setTimeout(function() { window.uploadInProgress = false; }, 1000);
                });
            });
        });
        
        return true;
    }
}

// Mode indicator update function
function updateMode() {
    var ipAddr = getElm('ip_addr').value;
    var isStandalone = (ipAddr === 'localhost' || ipAddr === '127.0.0.1' || ipAddr === '192.168.1.100');
    var indicator = getElm('modeIndicator');
    
    if (indicator) {
        if (isStandalone) {
            indicator.innerHTML = 'Mode: <span style="color: blue;">Standalone Debug</span>';
            debugLog('Mode: Standalone - patterns and images processed locally');
        } else {
            indicator.innerHTML = 'Mode: <span style="color: green;">ESP32 Hardware (' + ipAddr + ')</span>';
            debugLog('Mode: ESP32 - commands sent to hardware at ' + ipAddr);
        }
    }
}

// Initialize mode on page load
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(updateMode, 100); // Delay to ensure elements are ready
});

// HTTP request helper for ESP32 communication
function sendHttpRequest(endpoint, data, callback) {
    var ipAddr = getElm('ip_addr').value;
    var url = 'http://' + ipAddr + '/' + endpoint;
    
    debugLog('HTTP POST to ' + url + (data ? ' with ' + data.length + ' bytes' : ''));
    
    var xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.setRequestHeader('Content-Type', 'text/plain');
    
    xhr.onload = function() {
        if (xhr.status === 200) {
            debugLog('✅ ' + endpoint + ' success: ' + xhr.responseText);
            if (callback) callback();
        } else {
            debugLog('❌ ' + endpoint + ' failed: ' + xhr.status + ' ' + xhr.responseText);
        }
    };
    
    xhr.onerror = function() {
        debugLog('❌ ' + endpoint + ' network error');
    };
    
    xhr.send(data);
}

// Enhanced test pattern function that works with both standalone and ESP32
function testPattern(patternId, patternName, description) {
    debugLog('Test pattern requested: ' + patternName + ' (ID: ' + patternId + ')');
    
    var ipAddr = getElm('ip_addr').value;
    var isStandalone = (ipAddr === 'localhost' || ipAddr === '127.0.0.1' || ipAddr === '192.168.1.100');
    
    if (isStandalone) {
        // Standalone mode - generate pattern on canvas
        generateStandalonePattern(patternId, patternName, description);
    } else {
        // ESP32 mode - send HTTP request
        var endpointMap = {
            7: 'TEST_',        // 7-colors
            8: 'CHECKERBOARD_', // Checkerboard  
            12: 'SQUARES_',     // SQUARES
            9: 'STRIPES_',      // Stripes
            10: 'TEXT_',        // Text
            11: 'CLEAR_'        // Clear (if needed)
        };
        
        var endpoint = endpointMap[patternId];
        if (endpoint) {
            debugLog('Sending ' + patternName + ' request to ESP32...');
            sendHttpRequest(endpoint, '', function() {
                debugLog('✅ ' + patternName + ' pattern sent to ESP32 successfully');
            });
        } else {
            debugLog('⚠️  Pattern ID ' + patternId + ' not implemented for ESP32 mode');
            // Fall back to standalone mode
            generateStandalonePattern(patternId, patternName, description);
        }
    }
}

// Standalone pattern generation (original logic)
function generateStandalonePattern(patternId, patternName, description) {
    debugLog('Generating standalone pattern: ' + patternName);
    
    // Create canvas for pattern
    var canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 480;
    var ctx = canvas.getContext('2d');
    
    // Clear to white
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 800, 480);
    
    // Generate pattern based on ID
    switch(patternId) {
        case 7:  // 7-colors test
            createSevenColorTest(ctx);
            break;
        case 8:  // Checkerboard
            createCheckerboard(ctx);
            break;
        case 12: // SQUARES debug
            createSquaresPattern(ctx);
            break;
        case 9:  // Stripes
            createStripesPattern(ctx);
            break;
        case 10: // Text
            createTextPattern(ctx);
            break;
        case 11: // Clear
            // Already cleared to white
            break;
        default:
            debugLog('Unknown pattern ID: ' + patternId);
            return;
    }
    
    // Replace the display canvas
    replaceDisplayCanvas(canvas);
    
    debugLog('Standalone pattern generated: ' + patternName);
}

// Helper function to replace the display canvas
function replaceDisplayCanvas(newCanvas) {
    // Remove existing canvas
    var existingCanvas = getElm('canvas');
    if (existingCanvas) {
        existingCanvas.parentNode.removeChild(existingCanvas);
    }
    
    // Add new canvas
    newCanvas.id = 'canvas';
    newCanvas.className = 'hidden_input';
    
    var dstBox = getElm('dstBox');
    if (dstBox) {
        // Clear existing content
        dstBox.innerHTML = '<span class=\\'title\\'>Processed image</span><br>';
        dstBox.appendChild(newCanvas);
    } else {
        // Fallback - append to body
        document.body.appendChild(newCanvas);
    }
}

// Test pattern creation functions
function createSevenColorTest(ctx) {
    debugLog('Creating 7-color test pattern (4x2 grid)');
    var colors = ['black', 'blue', 'green', 'orange', 'red', 'yellow', 'white'];
    var colorNames = ['Black', 'Blue', 'Green', 'Orange', 'Red', 'Yellow', 'White'];
    
    // Top half - first 4 colors (200x240 each)
    for (var i = 0; i < 4; i++) {
        ctx.fillStyle = colors[i];
        ctx.fillRect(i * 200, 0, 200, 240);
    }
    
    // Bottom half - last 3 colors + white (200x240 each)
    for (var i = 0; i < 4; i++) {
        var colorIndex = i + 4;
        if (colorIndex >= colors.length) colorIndex = colors.length - 1; // Use white for last one
        ctx.fillStyle = colors[colorIndex];
        ctx.fillRect(i * 200, 240, 200, 240);
    }
    
    debugLog('7-color test pattern created');
}

function createCheckerboard(ctx) {
    debugLog('Creating checkerboard pattern');
    var squareSize = 20;
    
    for (var y = 0; y < 480; y += squareSize) {
        for (var x = 0; x < 800; x += squareSize) {
            var isBlack = ((x / squareSize) + (y / squareSize)) % 2 === 0;
            ctx.fillStyle = isBlack ? 'black' : 'white';
            ctx.fillRect(x, y, squareSize, squareSize);
        }
    }
    
    debugLog('Checkerboard pattern created');
}

function createSquaresPattern(ctx) {
    debugLog('Creating SQUARES debug pattern (5x5 color squares)');
    var colors = ['black', 'white', 'green', 'blue', 'red', 'yellow', 'orange'];
    var squareSize = 5;
    
    // Draw 7 squares at top-left
    for (var i = 0; i < colors.length; i++) {
        ctx.fillStyle = colors[i];
        ctx.fillRect(i * squareSize, 0, squareSize, squareSize);
    }
    
    debugLog('SQUARES pattern created - 7 colors x 5px each at (0,0)');
}

function createStripesPattern(ctx) {
    debugLog('Creating vertical stripes pattern');
    var colors = ['black', 'red', 'green', 'blue', 'yellow', 'orange', 'white'];
    var stripeWidth = Math.floor(800 / colors.length);
    
    for (var i = 0; i < colors.length; i++) {
        ctx.fillStyle = colors[i];
        var x = i * stripeWidth;
        var width = (i === colors.length - 1) ? 800 - x : stripeWidth; // Last stripe fills remaining space
        ctx.fillRect(x, 0, width, 480);
    }
    
    debugLog('Vertical stripes pattern created');
}

function createTextPattern(ctx) {
    debugLog('Creating text pattern');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 800, 480);
    
    ctx.fillStyle = 'black';
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('HELLO DAVID', 400, 200);
    ctx.fillText('E-PAPER DISPLAY', 400, 280);
    
    debugLog('Text pattern created');
}

function createMotorcyclePattern(ctx) {
    debugLog('Creating motorcycle placeholder pattern');
    // Create a simple placeholder since we don't have the actual motorcycle image
    ctx.fillStyle = 'lightgray';
    ctx.fillRect(0, 0, 800, 480);
    
    ctx.fillStyle = 'black';
    ctx.font = '32px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('MOTORCYCLE', 400, 220);
    ctx.fillText('IMAGE PLACEHOLDER', 400, 260);
    
    debugLog('Motorcycle placeholder created');
}