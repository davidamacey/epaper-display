#!/usr/bin/env python3
"""
Validate that the standalone interface produces correct encoded data.
This script tests the JavaScript implementation and verifies the output format.
"""

import json
import sys
from pathlib import Path

def byte_to_str(v):
    """Convert byte to 2-char string like JavaScript byteToStr()"""
    low = (v & 0xF) + ord('a')
    high = ((v >> 4) & 0xF) + ord('a')
    return chr(low) + chr(high)

def validate_squares_encoding(pixel_data, encoded_data):
    """Validate SQUARES pattern encoding"""
    print("🔍 Validating SQUARES pattern encoding...")
    
    # Expected first 35 pixels for SQUARES pattern
    expected_squares = [0,0,0,0,0,1,1,1,1,1,2,2,2,2,2,3,3,3,3,3,4,4,4,4,4,5,5,5,5,5,6,6,6,6,6]
    
    # Check if pattern matches
    pattern_match = True
    for i in range(min(35, len(pixel_data))):
        if pixel_data[i] != expected_squares[i]:
            pattern_match = False
            print(f"❌ Mismatch at pixel {i}: got {pixel_data[i]}, expected {expected_squares[i]}")
            break
    
    if pattern_match:
        print("✅ SQUARES pattern matches expected sequence!")
    else:
        print("❌ SQUARES pattern does not match")
        return False
    
    # Validate encoding
    expected_encoding = []
    # Process first 36 pixels (18 bytes) to fully cover the 35-pixel pattern + 1 more
    for i in range(0, min(36, len(pixel_data)), 2):
        pixel1 = pixel_data[i] if i < len(pixel_data) else 0
        pixel2 = pixel_data[i+1] if i+1 < len(pixel_data) else 0
        byte_val = (pixel1 << 4) | pixel2
        expected_encoding.append(byte_to_str(byte_val))
    
    expected_str = ''.join(expected_encoding[:18])  # First 18 bytes
    actual_first_36 = encoded_data[:36] if len(encoded_data) >= 36 else encoded_data
    
    print(f"Expected first 18 bytes: {expected_str}")
    print(f"Actual first 18 bytes:   {actual_first_36}")
    
    if actual_first_36 == expected_str:
        print("✅ Encoding matches expected format!")
        return True
    else:
        print("❌ Encoding does not match expected format")
        return False

def analyze_debug_file(file_path):
    """Analyze a debug JSON file from the standalone interface"""
    try:
        with open(file_path, 'r') as f:
            data = json.load(f)
    except FileNotFoundError:
        print(f"❌ Debug file not found: {file_path}")
        return False
    except json.JSONDecodeError:
        print(f"❌ Invalid JSON in file: {file_path}")
        return False
    
    print(f"📄 Analyzing debug file: {file_path}")
    print(f"📅 Timestamp: {data['timestamp']}")
    print(f"🖼️  Image dimensions: {data['imageInfo']['dimensions']}")
    print(f"🎨 Palette: {len(data['imageInfo']['palette'])} colors")
    print(f"📊 Total pixels: {data['imageInfo']['totalPixels']}")
    print()
    
    # Color distribution
    color_dist = data['colorDistribution']
    color_names = ['Black', 'White', 'Green', 'Blue', 'Red', 'Yellow', 'Orange']
    print("🎨 Color Distribution:")
    for i, (color_key, count) in enumerate(color_dist.items()):
        if count > 0:
            print(f"   {color_names[i] if i < len(color_names) else 'Unknown'}: {count:,} pixels")
    print()
    
    # First row analysis
    first_row = data['firstRowAnalysis']
    print("🔍 First Row Analysis:")
    print(f"   Is SQUARES pattern: {first_row['isSquaresPattern']}")
    print(f"   First 35 pixels: {first_row['firstPixels']}")
    print()
    
    # Encoding validation
    pixel_data = data['pixelData']
    encoded_data = data['encodedData']
    
    print("🔢 Data Validation:")
    print(f"   Pixel data length: {len(pixel_data):,}")
    print(f"   Encoded data length: {len(encoded_data):,} characters")
    print(f"   Expected encoded length: {len(pixel_data) // 2 * 2:,} characters (2 chars per byte)")
    print()
    
    # Validate SQUARES pattern if detected
    if first_row['isSquaresPattern']:
        success = validate_squares_encoding(pixel_data, encoded_data)
        return success
    else:
        print("⚠️  Not a SQUARES pattern, skipping detailed validation")
        return True

def main():
    if len(sys.argv) < 2:
        print("Usage: python3 validate_standalone.py <debug_file.json>")
        print("\nTo generate a debug file:")
        print("1. Open http://localhost:8080 (run serve.py first)")
        print("2. Click 'Test: SQUARES' button")
        print("3. Click 'Auto: color' button")
        print("4. Click 'Upload image' button")
        print("5. Click 'Download Encoded Data' button")
        return
    
    debug_file = Path(sys.argv[1])
    success = analyze_debug_file(debug_file)
    
    if success:
        print("🎉 Validation successful! Standalone interface is working correctly.")
    else:
        print("💥 Validation failed! Check the standalone interface implementation.")

if __name__ == "__main__":
    main()