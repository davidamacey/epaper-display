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
    Serial.println("Starting EPD Reset sequence...");
    Serial.printf("Initial RST pin state: %d\n", digitalRead(PIN_SPI_RST));
    
    digitalWrite(PIN_SPI_RST, HIGH); 
    delay(500);    // Longer initial high
    Serial.println("RST set LOW...");
    digitalWrite(PIN_SPI_RST, LOW);    
    delay(50);     // Longer reset pulse
    Serial.println("RST set HIGH...");
    digitalWrite(PIN_SPI_RST, HIGH); 
    delay(500);    // Longer recovery time
    
    Serial.printf("Final RST pin state: %d\n", digitalRead(PIN_SPI_RST));
    Serial.println("Reset sequence complete");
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

    // Get the index of the image data begin
    int pos = Buff__bufInd - Buff__getWord(Buff__bufInd);

    // Enumerate all of image data bytes
    while (pos < Buff__bufInd)
    {
        // Get current byte from obtained image data
        int value = Buff__getByte(pos);  
		
        // For 7-color display, send the byte as-is without swapping
        // Each byte contains 2 pixels: high nibble and low nibble
        // Black:0x0;White:0x1;Green:0x2;Blue:0x3;Red:0x4;Yellow:0x5;Orange:0x6
        EPD_SendData((byte)value);
		
        // Increment the current byte index on 2 characters
        pos += 2;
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