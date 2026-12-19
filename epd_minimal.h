/**
  ******************************************************************************
  * @file    epd_minimal.h
  * @author  Waveshare Team (Modified for 7.3" only)
  * @version V1.0.0
  * @date    31-July-2025
  * @brief   Minimal e-Paper driver for 7.3" 7-color display only
  ******************************************************************************
  */

/* SPI pin definition --------------------------------------------------------*/
#define PIN_SPI_SCK  13
#define PIN_SPI_DIN  14
#define PIN_SPI_CS   15
#define PIN_SPI_BUSY 25
#define PIN_SPI_RST  26
#define PIN_SPI_DC   27

/* Pin level definition ------------------------------------------------------*/
#define LOW             0
#define HIGH            1
#define GPIO_PIN_SET   1
#define GPIO_PIN_RESET 0

void EPD_initSPI()
{
    pinMode(PIN_SPI_BUSY,  INPUT_PULLUP); // CRITICAL: Use pullup for 7.3F
    pinMode(PIN_SPI_RST , OUTPUT);
    pinMode(PIN_SPI_DC  , OUTPUT);
    
    pinMode(PIN_SPI_SCK, OUTPUT);
    pinMode(PIN_SPI_DIN, OUTPUT);
    pinMode(PIN_SPI_CS , OUTPUT);

    digitalWrite(PIN_SPI_CS , HIGH);
    digitalWrite(PIN_SPI_SCK, LOW);
}

/* The procedure of sending a byte to e-Paper by SPI -------------------------*/
void EpdSpiTransferCallback(byte data) 
{
    digitalWrite(PIN_SPI_CS, GPIO_PIN_RESET);
    
    // Slow bit-banged SPI for better timing control
    for (int i = 0; i < 8; i++)
    {
        if ((data & 0x80) == 0) digitalWrite(PIN_SPI_DIN, GPIO_PIN_RESET); 
        else                    digitalWrite(PIN_SPI_DIN, GPIO_PIN_SET);

        data <<= 1;
        delayMicroseconds(1); // Add small delay for timing
        digitalWrite(PIN_SPI_SCK, GPIO_PIN_SET);
        delayMicroseconds(1); // Add small delay for timing
        digitalWrite(PIN_SPI_SCK, GPIO_PIN_RESET);
    }
    
    digitalWrite(PIN_SPI_CS, GPIO_PIN_SET);
}

/* Sending a byte as a command -----------------------------------------------*/
void EPD_SendCommand(byte command) 
{
    digitalWrite(PIN_SPI_DC, LOW);
    EpdSpiTransferCallback(command);
}

/* Sending a byte as a data --------------------------------------------------*/
void EPD_SendData(byte data) 
{
    digitalWrite(PIN_SPI_DC, HIGH);
    EpdSpiTransferCallback(data);
}

/* Waiting the e-Paper is ready for further instructions ---------------------*/
void EPD_WaitUntilIdle() 
{
    //0: busy, 1: idle
    while(digitalRead(PIN_SPI_BUSY) == 0) delay(100);    
}

/* Send a one-argument command -----------------------------------------------*/
void EPD_Send_1(byte c, byte v1)
{
    EPD_SendCommand(c);
    EPD_SendData(v1);
}

/* Send a two-arguments command ----------------------------------------------*/
void EPD_Send_2(byte c, byte v1, byte v2)
{
    EPD_SendCommand(c);
    EPD_SendData(v1);
    EPD_SendData(v2);
}

/* This function is used to 'wake up" the e-Paper from the deep sleep mode ---*/
void EPD_Reset() 
{
    
    digitalWrite(PIN_SPI_RST, HIGH); 
    delay(500);    // Longer initial high
    digitalWrite(PIN_SPI_RST, LOW);    
    delay(50);     // Longer reset pulse
    digitalWrite(PIN_SPI_RST, HIGH); 
    delay(500);    // Longer recovery time
    
}

/* Include only 7.3" display driver ------------------------------------------*/
#include "epd7in3f.h"

bool EPD_invert = false;
int EPD_dispIndex = 0;
void(*EPD_dispLoad)();

/* Image data loading function for 7-color e-Paper ---------------------------*/
void EPD_loadG()
{
    // Send data start transmission command first
    EPD_SendCommand(0x10);
    
    // Come back to the image data end
    Buff__bufInd -= 8;

    // Track chunk numbers (reset on each new upload session)
    static int chunkNumber = 0;
    static int lastBufferSize = 0;
    
    // Reset counter if this looks like a new upload session
    if(lastBufferSize > Buff__bufInd + 100) {
        chunkNumber = 0;
    }
    lastBufferSize = Buff__bufInd;
    
    chunkNumber++;
    
    // Get the index of the image data begin
    int dataLength = Buff__getWord(Buff__bufInd);
    int pos = Buff__bufInd - dataLength;
    
    // Debug: Check what we're reading for length
    if(chunkNumber == 1) {
        Serial.print("Length word at pos ");
        Serial.print(Buff__bufInd);
        Serial.print(": '");
        Serial.print((char)Buff__bufArr[Buff__bufInd]);
        Serial.print((char)Buff__bufArr[Buff__bufInd+1]);
        Serial.print((char)Buff__bufArr[Buff__bufInd+2]);
        Serial.print((char)Buff__bufArr[Buff__bufInd+3]);
        Serial.print("' decodes to ");
        Serial.print(dataLength);
        Serial.print(", data starts at pos ");
        Serial.println(pos);
    }
    
    if(chunkNumber == 1) {
        Serial.println("\n=== FIRST CHUNK (SQUARES Test) ===");
        Serial.print("Buffer pos=");
        Serial.print(pos);
        Serial.print(" to ");
        Serial.println(Buff__bufInd);
        Serial.print("Raw buffer at pos: ");
        for(int i = 0; i < 40 && (pos + i) < Buff__bufInd; i++) {
            Serial.print((char)Buff__bufArr[pos + i]);
            if(i % 2 == 1) Serial.print(" ");
        }
        Serial.println();
        
        // Expected first 18 bytes for SQUARES pattern
        const char* expectedEncoding[] = {
            "aa", "aa", "ba", "bb", "bb",  // Black to White
            "cc", "cc", "dc",               // Green to Blue
            "dd", "dd",                     // Blue
            "ee", "ee", "fe",               // Red to Yellow
            "ff", "ff",                     // Yellow
            "gg", "gg", "bg"                // Orange to White
        };
        
        bool patternMatch = true;
        
        // Only check and report on the critical 18 bytes
        for(int i = 0; i < 18 && (pos + i*2) < Buff__bufInd; i++) {
            char ch1 = Buff__bufArr[pos + i*2];
            char ch2 = Buff__bufArr[pos + i*2 + 1];
            
            // Only log if there's a mismatch
            if(ch1 != expectedEncoding[i][0] || ch2 != expectedEncoding[i][1]) {
                if(patternMatch) {
                    Serial.println("MISMATCH at byte " + String(i) + ":");
                }
                Serial.print("  Got '");
                Serial.print(ch1);
                Serial.print(ch2);
                Serial.print("' Expected '");
                Serial.print(expectedEncoding[i]);
                Serial.println("'");
                patternMatch = false;
            }
        }
        
        if(patternMatch) {
            Serial.println("✓ SQUARES pattern CORRECT!");
        } else {
            Serial.println("✗ SQUARES pattern FAILED!");
        }
    } else if(chunkNumber <= 3) {
        // Only log chunk 2 and 3 briefly
        Serial.print("Chunk ");
        Serial.print(chunkNumber);
        Serial.print(": ");
        // Check if it's all white (bb)
        bool allWhite = true;
        for(int i = 0; i < 10 && (pos + i*2) < Buff__bufInd; i++) {
            if(Buff__bufArr[pos + i*2] != 'b' || Buff__bufArr[pos + i*2 + 1] != 'b') {
                allWhite = false;
                break;
            }
        }
        if(allWhite) {
            Serial.println("All white (expected for rows 5+)");
        } else {
            Serial.println("Contains non-white data");
        }
    }
    
    // Enumerate all of image data bytes
    while (pos < Buff__bufInd)
    {
        // Get current byte from obtained image data
        int value = Buff__getByte(pos);  
        
        if(value < 0) {
            // Send white if invalid
            value = 0x11; // Two white pixels
        }
        
        // For 7-color display, send the byte as-is without swapping
        // Each byte contains 2 pixels: high nibble and low nibble
        EPD_SendData((byte)value);
        
        // Increment the current byte index on 2 characters
        pos += 2;
    }
    
    // Reset chunk counter after SHOW command
    if(chunkNumber > 300) {
        chunkNumber = 0;
    }
}

/* The set of pointers on 'init', 'load' and 'show' functions ---------------*/
struct EPD_dispInfo
{
    int(*init)();
    void(*chBk)();
    int next;
    void(*chRd)();
    void(*show)();
    char*title;
};

/* Single display entry for 7.3" --------------------------------------------*/
EPD_dispInfo EPD_dispMass[] =
{
    { EPD_7IN3F_init, EPD_loadG, -1, 0, EPD_7IN3F_Show, "7.3 inch f" }
};

/* Initialization of e-Paper -------------------------------------------------*/
void EPD_dispInit()
{
    // Always use index 0 (only one display)
    EPD_dispIndex = 0;
    
    // Call initialization function
    EPD_dispMass[0].init();

    // Set loading function
    EPD_dispLoad = EPD_dispMass[0].chBk;

    // The inversion of image data bits isn't needed
    EPD_invert = false;
}