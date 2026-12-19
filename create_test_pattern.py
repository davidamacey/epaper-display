#!/usr/bin/env python3
"""
Create a test pattern image for debugging e-Paper display
Creates 50x50 pixel squares of each color horizontally aligned at top-left
Rest of the screen is white
"""

import numpy as np
from PIL import Image
import os

def create_test_pattern():
    # Display dimensions
    width, height = 800, 480
    
    # Create white canvas
    image = np.full((height, width, 3), 255, dtype=np.uint8)
    
    # 7-color palette (RGB)
    colors = [
        (0, 0, 0),       # Black
        (255, 255, 255), # White  
        (0, 255, 0),     # Green
        (0, 0, 255),     # Blue
        (255, 0, 0),     # Red
        (255, 255, 0),   # Yellow
        (255, 128, 0)    # Orange
    ]
    
    color_names = ['Black', 'White', 'Green', 'Blue', 'Red', 'Yellow', 'Orange']
    
    # Square size - much smaller for easier debugging
    square_size = 5
    spacing = 0  # No space between squares
    
    # Draw squares at top-left of image
    y_start = 0
    x_start = 0
    
    for i, (color, name) in enumerate(zip(colors, color_names)):
        x = x_start + i * (square_size + spacing)
        
        # Skip if square would go off screen
        if x + square_size > width:
            break
            
        # Draw square
        image[y_start:y_start+square_size, x:x+square_size] = color[::-1]  # RGB to BGR for OpenCV
        
        print(f"Drew {name} square at position ({x}, {y_start})")
    
    # Convert to PIL Image and save
    img_pil = Image.fromarray(image[:, :, ::-1])  # BGR to RGB
    
    # Save as PNG (lossless)
    output_path = '/Users/superstudio/repos/epaper-display/test_pattern.png'
    img_pil.save(output_path)
    print(f"\nTest pattern saved to: {output_path}")
    print(f"Image size: {width}x{height}")
    print(f"Square size: {square_size}x{square_size}")
    print(f"Total image size: {os.path.getsize(output_path)} bytes")
    
    return output_path

if __name__ == "__main__":
    create_test_pattern()