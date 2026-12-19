#!/usr/bin/env python3
"""
Verify the expected encoding for the SQUARES test pattern
Shows exactly what bytes should be sent for the 5x5 color squares
"""

def byte_to_str(v):
    """Convert byte to 2-char string like JavaScript byteToStr()"""
    low = (v & 0xF) + ord('a')
    high = ((v >> 4) & 0xF) + ord('a')
    return chr(low) + chr(high)

def main():
    # Display dimensions
    width, height = 800, 480
    
    # Color values
    colors = ["Black", "White", "Green", "Blue", "Red", "Yellow", "Orange"]
    color_values = [0x0, 0x1, 0x2, 0x3, 0x4, 0x5, 0x6]
    
    print("=== Expected Encoding for SQUARES Pattern ===")
    print("Pattern: 7 squares of 5x5 pixels at top-left")
    print("Square positions: 0-4, 5-9, 10-14, 15-19, 20-24, 25-29, 30-34")
    print()
    
    # Show first row encoding
    print("First Row (y=0) Expected Bytes:")
    print("-" * 70)
    
    byte_num = 0
    for x in range(0, 40, 2):  # First 40 pixels (20 bytes)
        pixel1_x = x
        pixel2_x = x + 1
        
        # Determine colors based on position
        pixel1_color = 1  # Default white
        pixel2_color = 1
        
        # Check which square we're in
        for i in range(7):
            square_start = i * 5
            square_end = square_start + 5
            
            if pixel1_x >= square_start and pixel1_x < square_end and pixel1_x < 35:
                pixel1_color = color_values[i]
            if pixel2_x >= square_start and pixel2_x < square_end and pixel2_x < 35:
                pixel2_color = color_values[i]
        
        # Pack into byte
        byte_val = (pixel1_color << 4) | pixel2_color
        encoded = byte_to_str(byte_val)
        
        print(f"Byte {byte_num:2d} (x={pixel1_x:2d}-{pixel2_x:2d}): "
              f"[{colors[pixel1_color]:6s}|{colors[pixel2_color]:6s}] -> "
              f"0x{byte_val:02X} -> '{encoded}'")
        
        byte_num += 1
    
    print()
    print("Expected sequence for first 20 bytes:")
    print("Bytes 0-2:   Black pixels  (0x00)")
    print("Bytes 2-5:   Black|White, White pixels (0x01, 0x11)")  
    print("Bytes 5-7:   Green pixels (0x22)")
    print("Bytes 7-10:  Blue pixels (0x33)")
    print("Bytes 10-12: Red pixels (0x44)")
    print("Bytes 12-15: Yellow pixels (0x55)")
    print("Bytes 15-17: Orange pixels (0x66)")
    print("Bytes 17+:   White pixels (0x11)")
    
    print()
    print("Total expected color pixels:")
    print("- Each color: 5x5 = 25 pixels")
    print("- Total colored pixels: 7 * 25 = 175")
    print("- White pixels: 800*480 - 175 = 383,825")

if __name__ == "__main__":
    main()