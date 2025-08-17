// E-Paper Display JavaScript - Standalone Version
// Clean JavaScript without C string escaping for easier debugging

var srcBox, srcImg, dstImg;
var epdArr, epdInd, palArr;
var curPal;
var source;
var dX, dY, dW, dH, sW, sH;
var pxInd, stInd;
var dispW, dispH;
var xhReq, dispX;
var rqPrf, rqMsg;

function getElm(n) { 
    return document.getElementById(n); 
}

function setInn(n, i) { 
    document.getElementById(n).innerHTML = i; 
}

function processFiles(files) {
    var file = files[0];
    var reader = new FileReader();
    srcImg = new Image();
    reader.onload = function(e) {
        setInn('srcBox', '<img id="imgView" class="sourceImage">');
        var img = getElm('imgView');
        img.src = e.target.result;
        srcImg.src = e.target.result;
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
    return '<div><label id="lbl_' + nm + '" class="menu_button" for="_' + nm + '">' + tx + '</label>' +
           '<input class="hidden_input" id="_' + nm + '" type="' +
           (nm == 0 ? 'file" onchange="' : 'button" onclick="') + fn + '"/></div>';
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
        Btn(10, 'Test: 7 colors', 'testPattern(10,"TEST","7 colors");') +
        Btn(11, 'Test: Checkerboard', 'testPattern(11,"CHECKERBOARD","Checkerboard");') +
        Btn(12, 'Test: Stripes', 'testPattern(12,"STRIPES","Stripes");') +
        Btn(13, 'Test: Text', 'testPattern(13,"TEXT","Text");') +
        Btn(15, 'Test: Motorcycle Image', 'testPattern(15,"IMAGE","Motorcycle");') +
        Btn(14, 'Clear display', 'testPattern(14,"CLEAR","Clear");')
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
    // Clamp and round input values for better matching
    r = Math.max(0, Math.min(255, Math.round(r)));
    g = Math.max(0, Math.min(255, Math.round(g)));
    b = Math.max(0, Math.min(255, Math.round(b)));
    
    var ind = 0;
    var err = getErr(r, g, b, curPal[0]);
    for (var i = 1; i < curPal.length; i++) {
        var cur = getErr(r, g, b, curPal[i]);
        if (cur < err) {
            err = cur;
            ind = i;
        }
    }
    
    // Debug first few color mappings
    if (Math.random() < 0.001) {
        console.log('getNear(' + r + ',' + g + ',' + b + ') -> color', ind, curPal[ind], 'error:', err);
    }
    return ind;
}

function procImgAuto(isLvl, isRed) { 
    procImg(isLvl, isRed, true); 
}

function setActiveButton(btnId) {
    // Remove active class from all buttons
    for (var i = 1; i <= 15; i++) {
        var lbl = getElm('lbl_' + i);
        if (lbl) lbl.classList.remove('active');
    }
    // Add active class to selected button
    var activeLbl = getElm('lbl_' + btnId);
    if (activeLbl) activeLbl.classList.add('active');
}

function testPattern(btnId, cmd, name) {
    setActiveButton(btnId);
    setInn('logTag', 'Sending test pattern...');
    var testReq = new XMLHttpRequest();
    testReq.onload = testReq.onerror = function() {
        setInn('logTag', 'Test pattern sent! Display updating...');
        setTimeout(function() { setInn('logTag', 'Test complete.'); }, 3000);
    };
    testReq.open('POST', 'http://' + getElm('ip_addr').value + '/' + cmd, true);
    testReq.send('');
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

    if (!isRed) palInd = palInd & 0xFE;
    curPal = palArr[palInd];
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

        // Update UI
        getElm('nud_x').value = '0';
        getElm('nud_y').value = '0';
        getElm('nud_w').value = scaledW;
        getElm('nud_h').value = scaledH;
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

    if (c == -1) {
        while ((pxInd < a.length) && (rqMsg.length < 1000)) {
            var v = 0;
            for (var i = 0; i < 16; i += 2) if (pxInd < a.length) v |= (a[pxInd++] << i);
            rqMsg += wordToStr(v);
        }
    } else if (c == -2) {
        while ((pxInd < a.length) && (rqMsg.length < 1000)) {
            // Pack 2 pixels per byte: (pixel1 << 4) | pixel2
            var pixel1 = (pxInd < a.length) ? a[pxInd++] : 0;
            var pixel2 = (pxInd < a.length) ? a[pxInd++] : 0;
            var byte_val = (pixel1 << 4) | pixel2;
            // Debug first few bytes
            if (pxInd <= 10) {
                console.log('Packing pixels', pixel1, pixel2, '-> byte 0x' + byte_val.toString(16).padStart(2, '0'));
            }
            rqMsg += byteToStr(byte_val);
        }
    } else {
        while ((pxInd < a.length) && (rqMsg.length < 1000)) {
            var v = 0;
            for (var i = 0; i < 8; i++) if ((pxInd < a.length) && (a[pxInd++] != c)) v |= (128 >> i);
            rqMsg += byteToStr(v);
        }
    }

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
    console.log('Canvas element:', c);
    if (!c) { 
        console.error('Canvas not found!'); 
        return; 
    }
    
    // Ensure palette is set correctly for 7-color display
    var palInd = epdArr[epdInd][2];
    curPal = palArr[palInd];
    console.log('Upload: Using palette index:', palInd, 'Palette:', curPal);
    
    var imgW = c.width;
    var imgH = c.height;
    console.log('Dithered image size:', imgW, 'x', imgH);

    // Create full-size display canvas for upload
    var displayW = 800;
    var displayH = 480;
    var uploadCanvas = document.createElement('canvas');
    uploadCanvas.width = displayW;
    uploadCanvas.height = displayH;
    var uploadCtx = uploadCanvas.getContext('2d');

    // Fill with white background
    uploadCtx.fillStyle = 'white';
    uploadCtx.fillRect(0, 0, displayW, displayH);

    // Center the dithered image
    var offsetX = Math.floor((displayW - imgW) / 2);
    var offsetY = Math.floor((displayH - imgH) / 2);
    uploadCtx.drawImage(c, offsetX, offsetY);
    console.log('Centered dithered image at', offsetX, offsetY, 'in', displayW + 'x' + displayH, 'canvas');

    // Get image data from the full-size canvas
    var p = uploadCtx.getImageData(0, 0, displayW, displayH);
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
                console.log('Pixel', i, 'RGB:', r, g, b, '->', a[i]);
            }
        }
    }
    
    console.log('Processed', a.length, 'pixels. First 20:', a.slice(0, 20));
    dispX = 0;
    pxInd = 0;
    stInd = 0;
    xhReq = new XMLHttpRequest();
    rqPrf = 'http://' + getElm('ip_addr').value + '/';

    // For 7.3" 7-color display (simplified upload path)
    xhReq.onload = xhReq.onerror = function() {
        if (stInd == 0) return u_data(a, -2, 0, 100); // Pack 2 pixels per byte
        if (stInd == 1) return u_done();
    };
    
    return u_send('EPDa_', false);
}