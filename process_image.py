#!/usr/bin/env python3
"""
Process the motorcycle image for 7.3" e-Paper display
Converts JPG to 7-color dithered format and generates ESP32 code
"""

import cv2
import numpy as np
from PIL import Image
import math

def get_nearest_color(r, g, b, palette):
    """Find nearest color in palette using same algorithm as JavaScript"""
    min_error = float('inf')
    best_index = 0
    
    for i, color in enumerate(palette):
        cr, cg, cb = color
        error = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2
        if error < min_error:
            min_error = error
            best_index = i
    
    return best_index

def add_error(color, r_err, g_err, b_err, factor):
    """Add error to color with factor, same as JavaScript addVal function"""
    return [
        color[0] + (r_err * factor) / 32,
        color[1] + (g_err * factor) / 32,
        color[2] + (b_err * factor) / 32
    ]

def floyd_steinberg_dither(image, palette):
    """Apply Floyd-Steinberg dithering (same as JavaScript procImg dithering)"""
    height, width = image.shape[:2]
    result = np.zeros((height, width), dtype=np.uint8)
    
    # Error arrays for dithering
    err_curr = np.zeros((width, 3), dtype=np.float32)
    err_next = np.zeros((width, 3), dtype=np.float32)
    
    for y in range(height):
        # Swap error arrays
        err_curr, err_next = err_next, err_curr
        err_next.fill(0)
        
        for x in range(width):
            # Get original pixel + accumulated error
            old_pixel = image[y, x].astype(np.float32)
            old_pixel += err_curr[x]
            
            # Find nearest palette color
            color_idx = get_nearest_color(old_pixel[2], old_pixel[1], old_pixel[0], palette)  # BGR to RGB
            new_color = palette[color_idx]
            
            # Store result
            result[y, x] = color_idx
            
            # Calculate error
            error = old_pixel[[2, 1, 0]] - np.array(new_color, dtype=np.float32)  # BGR to RGB
            
            # Distribute error (Floyd-Steinberg pattern)
            if x == 0:
                # Left edge
                if x + 1 < width:
                    err_next[x] += add_error([0, 0, 0], error[0], error[1], error[2], 7.0)[:3]
                    err_next[x + 1] += add_error([0, 0, 0], error[0], error[1], error[2], 2.0)[:3]
                    err_curr[x + 1] += add_error([0, 0, 0], error[0], error[1], error[2], 7.0)[:3]
            elif x == width - 1:
                # Right edge
                err_next[x - 1] += add_error([0, 0, 0], error[0], error[1], error[2], 7.0)[:3]
                err_next[x] += add_error([0, 0, 0], error[0], error[1], error[2], 9.0)[:3]
            else:
                # Middle
                err_next[x - 1] += add_error([0, 0, 0], error[0], error[1], error[2], 3.0)[:3]
                err_next[x] += add_error([0, 0, 0], error[0], error[1], error[2], 5.0)[:3]
                err_next[x + 1] += add_error([0, 0, 0], error[0], error[1], error[2], 1.0)[:3]
                if x + 1 < width:
                    err_curr[x + 1] += add_error([0, 0, 0], error[0], error[1], error[2], 7.0)[:3]
    
    return result

def main():
    # 7-color palette (same as JavaScript palArr[7])
    palette = [
        [0, 0, 0],       # 0: Black
        [255, 255, 255], # 1: White  
        [0, 255, 0],     # 2: Green
        [0, 0, 255],     # 3: Blue
        [255, 0, 0],     # 4: Red
        [255, 255, 0],   # 5: Yellow
        [255, 128, 0]    # 6: Orange
    ]
    
    # Display dimensions
    display_w, display_h = 800, 480
    
    print("Loading motorcycle image...")
    # Load image
    img = cv2.imread('/Users/superstudio/repos/epaper-display/imgl1495.JPG')
    if img is None:
        print("Error: Could not load image")
        return
    
    print(f"Original image size: {img.shape[1]}x{img.shape[0]}")
    
    # Auto-scale to fit display (same as JavaScript autoScale logic)
    img_h, img_w = img.shape[:2]
    scale = min(display_w / img_w, display_h / img_h)
    new_w = int(img_w * scale)
    new_h = int(img_h * scale)
    
    print(f"Scaling to: {new_w}x{new_h} (scale: {scale:.3f})")
    
    # Resize image
    img_resized = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_AREA)
    
    # Create display-sized canvas with white background
    canvas = np.full((display_h, display_w, 3), 255, dtype=np.uint8)
    
    # Center the image
    offset_x = (display_w - new_w) // 2
    offset_y = (display_h - new_h) // 2
    canvas[offset_y:offset_y+new_h, offset_x:offset_x+new_w] = img_resized
    
    print("Applying Floyd-Steinberg dithering...")
    # Apply dithering
    dithered = floyd_steinberg_dither(canvas, palette)
    
    # Generate ESP32 code with PROGMEM for memory efficiency
    print("Generating ESP32 test function with PROGMEM...")
    
    with open('/Users/superstudio/repos/epaper-display/motorcycle_test.h', 'w') as f:
        f.write('// Auto-generated motorcycle image test\n')
        f.write('// Image: imgl1495.JPG processed with Floyd-Steinberg dithering\n')
        f.write(f'// Size: {display_w}x{display_h}\n\n')
        
        # Create PROGMEM data array
        f.write('// Store image data in flash memory (PROGMEM)\n')
        f.write('static const uint8_t motorcycle_image_data[] PROGMEM = {\n')
        
        bytes_written = 0
        for y in range(display_h):
            f.write(f'    // Row {y}\n    ')
            row_bytes = []
            
            for x in range(0, display_w, 2):
                pixel1 = dithered[y, x]
                pixel2 = dithered[y, x + 1] if x + 1 < display_w else 0
                
                # Pack 2 pixels per byte: (pixel1 << 4) | pixel2
                byte_val = (pixel1 << 4) | pixel2
                row_bytes.append(f'0x{byte_val:02X}')
                bytes_written += 1
            
            # Write 16 bytes per line for readability
            for i in range(0, len(row_bytes), 16):
                if i > 0:
                    f.write('\n    ')
                chunk = row_bytes[i:i+16]
                f.write(', '.join(chunk))
                if y < display_h - 1 or i + 16 < len(row_bytes):
                    f.write(',')
            f.write('\n')
        
        f.write('};\n\n')
        
        # Create efficient function that reads from PROGMEM
        f.write('static void EPD_7IN3F_TestMotorcycle(void)\n')
        f.write('{\n')
        f.write('    Serial.print("Starting motorcycle image test\\r\\n");\n')
        f.write('    \n')
        f.write('    EPD_SendCommand(0x10); // Data start transmission\n')
        f.write('    \n')
        f.write(f'    // Send {bytes_written} bytes from PROGMEM\n')
        f.write('    for(uint32_t i = 0; i < sizeof(motorcycle_image_data); i++) {\n')
        f.write('        uint8_t byte_val = pgm_read_byte(&motorcycle_image_data[i]);\n')
        f.write('        EPD_SendData(byte_val);\n')
        f.write('        \n')
        f.write('        // Progress indicator every 10000 bytes\n')
        f.write('        if(i % 10000 == 0) {\n')
        f.write('            Serial.printf("Sent %lu/%d bytes\\n", i, sizeof(motorcycle_image_data));\n')
        f.write('        }\n')
        f.write('    }\n')
        f.write('    \n')
        f.write('    Serial.println("Motorcycle data sending complete, calling Show...");\n')
        f.write('    EPD_7IN3F_Show();\n')
        f.write('    Serial.print("Motorcycle test complete\\r\\n");\n')
        f.write('}\n')
    
    print(f"Total bytes written: {bytes_written}")
    print(f"Expected bytes: {display_w * display_h // 2}")
    
    # Save preview image
    preview = np.zeros((display_h, display_w, 3), dtype=np.uint8)
    for y in range(display_h):
        for x in range(display_w):
            color_idx = dithered[y, x]
            preview[y, x] = palette[color_idx]
    
    cv2.imwrite('/Users/superstudio/repos/epaper-display/motorcycle_preview.png', preview)
    print("Saved preview as motorcycle_preview.png")
    print("Generated motorcycle_test.h with test function")

if __name__ == "__main__":
    main()