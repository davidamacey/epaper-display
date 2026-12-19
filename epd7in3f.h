/**
  ******************************************************************************
  * @file    epd7in3f.h
  * @author  Waveshare Team
  * @version V1.0.0
  * @date    31-July-2025
  * @brief   This file describes initialisation of 7.3 inch 7-color e-Paper
  *
  ******************************************************************************
  */

/*****************************************************************************
                      EPD_7IN3F - 7.3inch e-Paper (F) 800×480, 7-Color
******************************************************************************/

static void EPD_7IN3F_BusyHigh(void)// If BUSYN=0 then waiting  
{
    int timeout = 10000; // 10 second timeout
    while(!(digitalRead(PIN_SPI_BUSY)) && timeout > 0) {
        delay(10);
        timeout--;
    }
    if(timeout <= 0) {
    } else {
    }
}

static void EPD_7IN3F_BusyLow(void)// If BUSYN=1 then waiting
{
    while(digitalRead(PIN_SPI_BUSY)) {
        delay(10);
    }
}

static void EPD_7IN3F_Show(void)
{
    
    EPD_SendCommand(0x04);//Power on
    EPD_7IN3F_BusyHigh();
    
    EPD_SendCommand(0x12);//Display refresh
    EPD_SendData(0x00);//Required data byte for display refresh
    EPD_7IN3F_BusyHigh();
    
    EPD_SendCommand(0x02);//Power off
    EPD_SendData(0x00);//Required data byte for power off
    EPD_7IN3F_BusyHigh();
    
    // Add sleep command like reference - this might be the missing piece!
    EPD_SendCommand(0x07);//Deep sleep
    EPD_SendData(0xA5);
    delay(100);
    
    // Critical: Set RST low like reference Sleep function
    digitalWrite(PIN_SPI_RST, LOW);
    delay(10);
    digitalWrite(PIN_SPI_RST, HIGH);
    
}

static void EPD_7IN3F_Clear(byte color)
{
    EPD_SendCommand(0x10); // Data start transmission
    
    // Match reference structure: width/2 * height (400 * 480 = 192000 bytes)
    for(int i = 0; i < 400; i++) { // width/2 = 400 bytes per row
        for(int j = 0; j < 480; j++) { // height = 480 rows
            EPD_SendData((color << 4) | color);
        }
    }
    
    EPD_7IN3F_Show();
}

// Simple test - just clear to white
static void EPD_7IN3F_TestClear(void)
{
    EPD_7IN3F_Clear(0x1); // Clear to white
}

// Test function to display 7 color blocks - matches Waveshare reference exactly
static void EPD_7IN3F_Test7Colors(void)
{
    
    // Colors from reference: Black, Blue, Green, Orange, Red, Yellow, White, White
    byte Color_seven[8] = {0x0, 0x3, 0x2, 0x6, 0x4, 0x5, 0x1, 0x1};
    
    EPD_SendCommand(0x10); // Data start transmission
    
    // Top half - first 4 colors
    for(int i = 0; i < 240; i++) {
        for(int k = 0; k < 4; k++) {
            for(int j = 0; j < 100; j++) {
                EPD_SendData((Color_seven[k] << 4) | Color_seven[k]);
            }
        }
    }
    
    // Bottom half - last 4 colors  
    for(int i = 0; i < 240; i++) {
        for(int k = 4; k < 8; k++) {
            for(int j = 0; j < 100; j++) {
                EPD_SendData((Color_seven[k] << 4) | Color_seven[k]);
            }
        }
    }
    
    EPD_7IN3F_Show();
}

// Test function for checkerboard pattern
static void EPD_7IN3F_TestCheckerboard(void)
{
    
    EPD_SendCommand(0x10); // Data start transmission
    
    // 800x480 display, 2 pixels per byte (4 bits each)
    // Checkerboard with 20x20 pixel squares alternating black/white
    for(int y = 0; y < 480; y++) {
        for(int x = 0; x < 400; x++) { // 400 bytes = 800 pixels
            // Determine which 20x20 square we're in
            int square_x = (x * 2) / 20; // x*2 because 2 pixels per byte
            int square_y = y / 20;
            
            // Checkerboard pattern: alternate colors
            bool is_black_square = ((square_x + square_y) % 2) == 0;
            
            byte color1, color2;
            if (is_black_square) {
                color1 = 0x0; // Black
                color2 = 0x0; // Black
            } else {
                color1 = 0x1; // White
                color2 = 0x1; // White
            }
            
            EPD_SendData((color1 << 4) | color2);
        }
    }
    
    EPD_7IN3F_Show();
}

// Test function for vertical stripes pattern
static void EPD_7IN3F_TestStripes(void)
{
    
    EPD_SendCommand(0x10); // Data start transmission
    
    // Colors for stripes: Black, Red, Green, Blue, Yellow, Orange, White
    byte stripe_colors[7] = {0x0, 0x4, 0x2, 0x3, 0x5, 0x6, 0x1};
    int stripe_width = 800 / 7; // About 114 pixels per stripe
    
    for(int y = 0; y < 480; y++) {
        for(int x = 0; x < 400; x++) { // 400 bytes = 800 pixels
            // Determine which stripe we're in for each pixel
            int pixel1_pos = x * 2;
            int pixel2_pos = x * 2 + 1;
            
            int stripe1 = pixel1_pos / stripe_width;
            int stripe2 = pixel2_pos / stripe_width;
            
            if (stripe1 >= 7) stripe1 = 6; // Clamp to last stripe
            if (stripe2 >= 7) stripe2 = 6;
            
            byte color1 = stripe_colors[stripe1];
            byte color2 = stripe_colors[stripe2];
            
            EPD_SendData((color1 << 4) | color2);
        }
    }
    
    EPD_7IN3F_Show();
}

// Simple 5x7 font bitmap for basic text (uppercase letters and space)
static const byte font_5x7[][5] = {
    {0x00, 0x00, 0x00, 0x00, 0x00}, // Space
    {0x7E, 0x09, 0x09, 0x09, 0x7E}, // A
    {0x7F, 0x49, 0x49, 0x49, 0x36}, // B  
    {0x3E, 0x41, 0x41, 0x41, 0x22}, // C
    {0x7F, 0x41, 0x41, 0x22, 0x1C}, // D
    {0x7F, 0x49, 0x49, 0x49, 0x41}, // E
    {0x7F, 0x09, 0x09, 0x09, 0x01}, // F
    {0x3E, 0x41, 0x49, 0x49, 0x7A}, // G
    {0x7F, 0x08, 0x08, 0x08, 0x7F}, // H
    {0x00, 0x41, 0x7F, 0x41, 0x00}, // I
    {0x20, 0x40, 0x41, 0x3F, 0x01}, // J
    {0x7F, 0x08, 0x14, 0x22, 0x41}, // K
    {0x7F, 0x40, 0x40, 0x40, 0x40}, // L
    {0x7F, 0x02, 0x0C, 0x02, 0x7F}, // M
    {0x7F, 0x04, 0x08, 0x10, 0x7F}, // N
    {0x3E, 0x41, 0x41, 0x41, 0x3E}, // O
    {0x7F, 0x09, 0x09, 0x09, 0x06}, // P
    {0x3E, 0x41, 0x51, 0x21, 0x5E}, // Q
    {0x7F, 0x09, 0x19, 0x29, 0x46}, // R
    {0x46, 0x49, 0x49, 0x49, 0x31}, // S
    {0x01, 0x01, 0x7F, 0x01, 0x01}, // T
    {0x3F, 0x40, 0x40, 0x40, 0x3F}, // U
    {0x1F, 0x20, 0x40, 0x20, 0x1F}, // V
    {0x3F, 0x40, 0x38, 0x40, 0x3F}, // W
    {0x63, 0x14, 0x08, 0x14, 0x63}, // X
    {0x07, 0x08, 0x70, 0x08, 0x07}, // Y
    {0x61, 0x51, 0x49, 0x45, 0x43}, // Z
};

// Get font index for character (A-Z = 1-26, space = 0)
static int get_font_index(char c) {
    if (c == ' ') return 0;
    if (c >= 'A' && c <= 'Z') return c - 'A' + 1;
    if (c >= 'a' && c <= 'z') return c - 'a' + 1;
    return 0; // Default to space for unknown characters
}

// Debug test pattern with 7 color squares
static void EPD_7IN3F_TestDebugPattern(void)
{
    Serial.println("\n=== SQUARES TEST (Direct) ===");
    Serial.println("Sending: 7x 5x5 squares at (0,0)");
    
    EPD_SendCommand(0x10); // Data start transmission
    
    // Color values for 7-color display
    const char* colorNames[] = {"Black", "White", "Green", "Blue", "Red", "Yellow", "Orange"};
    // 0x0=Black, 0x1=White, 0x2=Green, 0x3=Blue, 0x4=Red, 0x5=Yellow, 0x6=Orange
    
    // Create pattern: 5x5 squares at top-left, no spacing, rest white
    int square_size = 5;
    int spacing = 0;
    int y_start = 0;
    int x_start = 0;
    
    uint32_t bytesSent = 0;
    uint32_t colorPixelCount[7] = {0, 0, 0, 0, 0, 0, 0};
    bool firstColorByte[7] = {true, true, true, true, true, true, true};
    
    for(int y = 0; y < 480; y++) {
        for(int x = 0; x < 400; x++) { // 400 bytes = 800 pixels (2 pixels per byte)
            byte pixel1_color = 0x1; // Default white
            byte pixel2_color = 0x1; // Default white
            
            int pixel1_x = x * 2;
            int pixel2_x = x * 2 + 1;
            
            // Check if we're in the square region
            if(y >= y_start && y < y_start + square_size) {
                // Check each color square
                for(int color = 0; color < 7; color++) {
                    int square_x = x_start + color * (square_size + spacing);
                    
                    if(pixel1_x >= square_x && pixel1_x < square_x + square_size) {
                        pixel1_color = color;
                        colorPixelCount[color]++;
                        
                        // Log first occurrence of each color
                        if(firstColorByte[color] && color != 1) { // Skip white
                            Serial.print("First ");
                            Serial.print(colorNames[color]);
                            Serial.print(" pixel at x=");
                            Serial.print(pixel1_x);
                            Serial.print(", y=");
                            Serial.print(y);
                            Serial.print(", byte#");
                            Serial.println(bytesSent + 1);
                            firstColorByte[color] = false;
                        }
                    }
                    if(pixel2_x >= square_x && pixel2_x < square_x + square_size) {
                        pixel2_color = color;
                        colorPixelCount[color]++;
                    }
                }
            }
            
            // Pack two pixels into one byte
            byte data = (pixel1_color << 4) | pixel2_color;
            EPD_SendData(data);
            bytesSent++;
            
            // Only log the first row's critical bytes (first 18 that contain all colors)
            if(y == 0 && x < 18) {
                if(x == 0) Serial.println("First row bytes:");
                if(pixel1_color != 1 || pixel2_color != 1) { // Skip white-only bytes
                    Serial.print("  B");
                    Serial.print(x);
                    Serial.print(": 0x");
                    if(data < 0x10) Serial.print("0");
                    Serial.print(data, HEX);
                    Serial.print(" [");
                    Serial.print(colorNames[pixel1_color][0]); // Just first letter
                    Serial.print("|");
                    Serial.print(colorNames[pixel2_color][0]); // Just first letter
                    Serial.println("]");
                }
            }
        }
    }
    
    // Quick summary - only non-white colors
    Serial.print("Colors: ");
    for(int i = 0; i < 7; i++) {
        if(i != 1 && colorPixelCount[i] > 0) { // Skip white
            Serial.print(colorNames[i][0]); // First letter
            Serial.print(":");
            Serial.print(colorPixelCount[i]);
            Serial.print(" ");
        }
    }
    Serial.println();
    
    EPD_7IN3F_Show();
    Serial.println("SQUARES complete");
}

// Test function for "HELLO DAVID" text
static void EPD_7IN3F_TestText(void)
{
    
    EPD_SendCommand(0x10); // Data start transmission
    
    const char* text = "HELLO DAVID";
    int text_len = strlen(text);
    int char_width = 6; // 5 pixels + 1 spacing
    int char_height = 7;
    int scale = 6; // Make text larger for visibility
    
    // Center the text
    int text_pixel_width = text_len * char_width * scale;
    int text_pixel_height = char_height * scale;
    int start_x = (800 - text_pixel_width) / 2;
    int start_y = (480 - text_pixel_height) / 2;
    
    
    // Fill entire screen with white background first, then add black text
    for(int y = 0; y < 480; y++) {
        for(int x = 0; x < 400; x++) { // 400 bytes = 800 pixels
            // Start with white background for both pixels
            byte pixel1_color = 0x1; // White
            byte pixel2_color = 0x1; // White
            
            // Check if pixel 1 should be black (part of text)
            int pixel1_x = x * 2;
            if (pixel1_x >= start_x && pixel1_x < start_x + text_pixel_width &&
                y >= start_y && y < start_y + text_pixel_height) {
                
                int text_rel_x = (pixel1_x - start_x) / scale;
                int text_rel_y = (y - start_y) / scale;
                int char_index = text_rel_x / char_width;
                int char_rel_x = text_rel_x % char_width;
                
                if (char_index < text_len && char_rel_x < 5 && text_rel_y < 7) {
                    int font_idx = get_font_index(text[char_index]);
                    byte font_col = font_5x7[font_idx][char_rel_x];
                    if (font_col & (1 << text_rel_y)) {
                        pixel1_color = 0x0; // Black text
                    }
                }
            }
            
            // Check if pixel 2 should be black (part of text)
            int pixel2_x = x * 2 + 1;
            if (pixel2_x >= start_x && pixel2_x < start_x + text_pixel_width &&
                y >= start_y && y < start_y + text_pixel_height) {
                
                int text_rel_x = (pixel2_x - start_x) / scale;
                int text_rel_y = (y - start_y) / scale;
                int char_index = text_rel_x / char_width;
                int char_rel_x = text_rel_x % char_width;
                
                if (char_index < text_len && char_rel_x < 5 && text_rel_y < 7) {
                    int font_idx = get_font_index(text[char_index]);
                    byte font_col = font_5x7[font_idx][char_rel_x];
                    if (font_col & (1 << text_rel_y)) {
                        pixel2_color = 0x0; // Black text
                    }
                }
            }
            
            // Send the combined pixel data (both pixels default to white unless text)
            EPD_SendData((pixel1_color << 4) | pixel2_color);
        }
    }
    
    EPD_7IN3F_Show();
}

int EPD_7IN3F_init() 
{
    
    // Check BUSY pin state before reset
    
    EPD_Reset();
    delay(100); // Give more time after reset
    
    // Check BUSY pin state after reset
    
    EPD_7IN3F_BusyHigh();
    
    
    // Critical initialization command from reference
    EPD_SendCommand(0xAA);
    EPD_SendData(0x49);
    EPD_SendData(0x55);
    EPD_SendData(0x20);
    EPD_SendData(0x08);
    EPD_SendData(0x09);
    EPD_SendData(0x18);
    
    EPD_SendCommand(0x01);//Power setting
    EPD_SendData(0x3F);
    EPD_SendData(0x00);
    EPD_SendData(0x32);
    EPD_SendData(0x2A);
    EPD_SendData(0x0E);
    EPD_SendData(0x2A);
    
    EPD_SendCommand(0x00);//Panel setting
    EPD_SendData(0x5F);
    EPD_SendData(0x69);
    
    EPD_SendCommand(0x03);//PFS setting
    EPD_SendData(0x00);
    EPD_SendData(0x54);
    EPD_SendData(0x00);
    EPD_SendData(0x44);
    
    EPD_SendCommand(0x05);//OSC setting
    EPD_SendData(0x40);
    EPD_SendData(0x1F);
    EPD_SendData(0x1F);
    EPD_SendData(0x2C);
    
    EPD_SendCommand(0x06);//Booster soft start
    EPD_SendData(0x6F);
    EPD_SendData(0x1F);
    EPD_SendData(0x1F);
    EPD_SendData(0x22);
    
    EPD_SendCommand(0x08);//BTC setting
    EPD_SendData(0x6F);
    EPD_SendData(0x1F);
    EPD_SendData(0x1F);
    EPD_SendData(0x22);
    
    EPD_SendCommand(0x13);//IPC setting
    EPD_SendData(0x00);
    EPD_SendData(0x04);
    
    EPD_SendCommand(0x30);//PLL control
    EPD_SendData(0x3C);
    
    EPD_SendCommand(0x41);//Temperature sensor setting
    EPD_SendData(0x00);
    
    EPD_SendCommand(0x50);//VCOM and data interval setting
    EPD_SendData(0x3F);
    
    EPD_SendCommand(0x60);//TCON setting
    EPD_SendData(0x02);
    EPD_SendData(0x00);
    
    EPD_SendCommand(0x61);//Resolution setting
    EPD_SendData(0x03);//800
    EPD_SendData(0x20);
    EPD_SendData(0x01);//480
    EPD_SendData(0xE0);
    
    EPD_SendCommand(0x82);//VCM_DC setting
    EPD_SendData(0x1E);//decide by LUT file
    
    EPD_SendCommand(0x84);//Unknown command from reference
    EPD_SendData(0x00);
    
    EPD_SendCommand(0x86);//AGID
    EPD_SendData(0x00);
    
    EPD_SendCommand(0xE3);//Power saving setting
    EPD_SendData(0x2F);
    
    EPD_SendCommand(0xE0);//CCSET
    EPD_SendData(0x00);
    
    EPD_SendCommand(0xE6);//TSSET
    EPD_SendData(0x00);
    
    
    // Don't power on here - do it in Show() function
    // Don't send 0x10 here - send it before actual data
    
    return 0;
}

// Include the generated motorcycle test function
#include "motorcycle_test.h"