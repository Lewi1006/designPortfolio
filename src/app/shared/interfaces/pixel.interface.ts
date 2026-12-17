export interface Pixel {
  x: number;
  y: number;
}

export interface PixelWord {
  pixels: Pixel[];
  width: number;
  height: number;
}