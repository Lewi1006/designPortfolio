import { Component, input, OnChanges, SimpleChanges, signal } from '@angular/core';
import { Pixel, PixelWord } from '../../shared/interfaces/pixel.interface';

// Font resolution used when converting Departure Mono into pixels.
const FONT_PIXEL_SIZE = 11;

// Maximum distance between the pointer and a pixel for it to react.
const IMPACT_RADIUS = 14;

@Component({
  selector: 'app-pixel-comp',
  imports: [],
  templateUrl: './pixel-comp.html',
  styleUrl: './pixel-comp.scss',
})
export class PixelComp implements OnChanges {
  // Text passed into the component by its parent.
  text = input('');

  // Stores the generated pixel data and notifies Angular when it changes.
  pixelWords = signal<PixelWord[]>([]);

  // Height of the font used for pixel generation.
  readonly fontPixelSize = FONT_PIXEL_SIZE;

  // Stores the pixels currently inside the pointer's impact area.
  private touchedPixels = new Set<Element>();

  // Regenerate the pixels whenever the input text changes.
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['text']) {
      this.createPixelText();
    }
  }

  // Coordinates the process of converting text into pixels.
  async createPixelText(): Promise<void> {
    const text = this.text();

    // Stop if there is no text to convert.
    if (!text) {
      this.pixelWords.set([]);
      return;
    }

    // Prepare the canvas drawing context.
    const context = await this.createCanvasContext();

    if (!context) return;

    // Convert each word into its own collection of pixels.
    const words = text.split(' ').map((word) => this.createPixelWord(word, context));

    // Update the signal with the generated pixel data.
    this.pixelWords.set(words);
  }

  // Creates a canvas and prepares it for drawing text.
  async createCanvasContext(): Promise<CanvasRenderingContext2D | null> {
    const font = `${this.fontPixelSize}px 'Departure Mono'`;

    // Wait until Departure Mono is loaded.
    await document.fonts.load(font);

    // Create an invisible canvas for drawing.
    const canvas = document.createElement('canvas');

    return canvas.getContext('2d', {
      willReadFrequently: true,
    });
  }

  // Draws one word and returns its pixel data and dimensions.
  createPixelWord(word: string, context: CanvasRenderingContext2D): PixelWord {
    const font = `${this.fontPixelSize}px 'Departure Mono'`;

    // Measure the word to determine the canvas width.
    context.font = font;
    const width = Math.ceil(context.measureText(word).width);
    const height = this.fontPixelSize * 2;

    // Resize the canvas to fit the word.
    context.canvas.width = width;
    context.canvas.height = height;

    // Resizing resets the canvas settings, so apply them again.
    context.font = font;
    context.textBaseline = 'top';

    // Draw the word onto the canvas.
    context.fillText(word, 0, 0);

    // Read the canvas data to find the visible pixels.
    const imageData = context.getImageData(0, 0, width, height);

    return {
      pixels: this.getPixelCoordinates(imageData, width, height),
      width,
      height: this.fontPixelSize,
    };
  }

  // Finds the coordinates of all visible pixels in the canvas.
  getPixelCoordinates(imageData: ImageData, width: number, height: number): Pixel[] {
    const pixels: Pixel[] = [];
    const data = imageData.data;

    // Check every pixel, moving row by row.
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        // Each pixel has four values: red, green, blue and alpha.
        const alpha = data[(y * width + x) * 4 + 3];

        // Keep pixels that are sufficiently visible.
        if (alpha > 128) {
          pixels.push({ x, y });
        }
      }
    }

    return pixels;
  }

  // #region hover effect
  // Handles pointer movement over the pixel text.
  onPointerMove(event: PointerEvent): void {
    const component = event.currentTarget as HTMLElement;
    const pixels = component.querySelectorAll('.pixel-text rect');
    const touchedNow = new Set<Element>();

    // Check every pixel to see if it is close to the pointer.
    pixels.forEach((pixel) => {
      const distance = this.getPixelDistance(pixel, event);

      if (distance <= IMPACT_RADIUS) {
        touchedNow.add(pixel);
      }
    });

    // Apply the hover effect and remove it from pixels no longer touched.
    this.updateTouchedPixels(touchedNow);
  }

  // Calculates the distance between the pointer and the nearest point of a pixel.
  getPixelDistance(pixel: Element, event: PointerEvent): number {
    const box = pixel.getBoundingClientRect();

    // Find the horizontal and vertical distance to the pixel.
    const distanceX = Math.max(box.left - event.clientX, 0, event.clientX - box.right);
    const distanceY = Math.max(box.top - event.clientY, 0, event.clientY - box.bottom);

    // Calculate the straight-line distance.
    return Math.hypot(distanceX, distanceY);
  }

  // Updates which pixels currently have the pink hover effect.
  updateTouchedPixels(touchedNow: Set<Element>): void {
    // Remove the effect from pixels that are no longer touched.
    this.touchedPixels.forEach((pixel) => {
      if (!touchedNow.has(pixel)) {
        pixel.classList.remove('touched');
      }
    });

    // Apply the effect to all currently touched pixels.
    touchedNow.forEach((pixel) => {
      pixel.classList.add('touched');
    });

    // Store the current set for the next pointer movement.
    this.touchedPixels = touchedNow;
  }

  // Removes the hover effect when the pointer leaves the component.
  onPointerLeave(): void {
    this.updateTouchedPixels(new Set<Element>());
  }

  // #endregion
}
