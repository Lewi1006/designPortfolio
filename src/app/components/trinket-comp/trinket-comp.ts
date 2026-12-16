import { Component, input, output } from '@angular/core';
import { Trinket } from '../../shared/interfaces/trinket.interface';

@Component({
  imports: [],
  selector: 'app-trinket-comp',
  styleUrl: './trinket-comp.scss',
  templateUrl: './trinket-comp.html',
})
export class TrinketComp {
  // receives the current trinket from parent (landing)
  trinket = input<Trinket>();
  // sends output to parent
  imageLoaded = output<{ id: number; width: number; height: number }>();

  // offsetX and offsetY: where on the image the user grabbed it.
  pointerStarted = output<{
    id: number;
    offsetX: number;
    offsetY: number;
  }>();
  // clientX and clientY: the pointer's position in the viewport.
  pointerMoved = output<{
    id: number;
    clientX: number;
    clientY: number;
  }>();

pixelMaskCreated = output<{
  id: number;
  mask: number[];
  width: number;
  height: number;
}>();

  pointerEnded = output<number>();

  isDragging = false;

  // downsample our pixel mask
  maskScale = 16;

  // event.target — gets the HTML element that triggered the event.
  // as HTMLImageElement — tells TypeScript that this element is an image.
  // getBoundingClientRect() gives us the rendered dimensions, which is what we want.
  // The Element.getBoundingClientRect() method returns a DOMRect object providing information about the size of an element and its position relative to the viewport.

  onImageLoad(event: Event) {
    const image = event.target as HTMLImageElement;

    // Get the displayed image dimensions
    const imageWidth: number = image.getBoundingClientRect().width;
    const imageHeight: number = image.getBoundingClientRect().height;

    this.createPixelMask(image);
    // send the values as output signal to parent comp (landing) so that it can pass the img dimensions to the trinket service
    // data object is emitted as $event here
    this.imageLoaded.emit({ id: this.trinket()!.id, width: imageWidth, height: imageHeight });
  }

  // Creates a collision mask from the image.
  createPixelMask(image: HTMLImageElement) {
    const canvas = this.createCanvas(image);
    if (!canvas) return;

    // Reads the pixel data from the canvas.
    // Each pixel contains four values: red, green, blue and alpha (transparency).
    // We'll use the alpha values to determine which parts of the image are visible.
    const imageData = this.getImageData(canvas);
    if (!imageData) return;

    const mask = this.extractAlphaMask(imageData);
    const maskWidth = Math.ceil(imageData.width / this.maskScale);
    const maskHeight = Math.ceil(imageData.height / this.maskScale);

    this.pixelMaskCreated.emit({
      id: this.trinket()!.id,
      mask: mask,
      width: maskWidth,
      height: maskHeight,
    });
  }

  // Creates a canvas and draws the image onto it.
  createCanvas(image: HTMLImageElement) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');

    if (!context) return;

    // Match the canvas size to the original image.
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;

    context.drawImage(image, 0, 0);

    return canvas;
  }

  // Reads the pixel data from the canvas.
  getImageData(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');

    if (!context) return;

    return context.getImageData(0, 0, canvas.width, canvas.height);
  }

  // Creates a smaller mask using the transparency of each pixel block 16x 16.
  extractAlphaMask(imageData: ImageData) {
    const mask = [];
    const width = Math.ceil(imageData.width / this.maskScale);
    const height = Math.ceil(imageData.height / this.maskScale);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        mask.push(this.isBlockVisible(imageData, x, y));
      }
    }

    return mask;
  }

  // Checks whether a block contains visible pixels.
  isBlockVisible(imageData: ImageData, x: number, y: number) {
    const { data, width, height } = imageData;

    for (let by = 0; by < this.maskScale; by++) {
      for (let bx = 0; bx < this.maskScale; bx++) {
        const px = x * this.maskScale + bx;
        const py = y * this.maskScale + by;

        if (px < width && py < height && data[(py * width + px) * 4 + 3] > 0) return 1;
      }
    }

    return 0;
  }

  // coordinates where the trinket was clicked
  onPointerDown(event: PointerEvent) {
    this.isDragging = true;

    const offsetX = event.offsetX;
    const offsetY = event.offsetY;

    // event.currentTarget refers to the element the event listener is attached to (our image).
    // 'as HTMLImageElement' tells TypeScript that this element is an image.
    // setPointerCapture() makes sure the image continues receiving pointer events,
    // even when the pointer moves outside the image, until the interaction ends.
    const image = event.currentTarget as HTMLImageElement;
    image.setPointerCapture(event.pointerId);

    this.pointerStarted.emit({
      id: this.trinket()!.id,
      offsetX: offsetX,
      offsetY: offsetY,
    });

    // console.log('Grab position:', offsetX, offsetY);
  }

  // coordinates of where the pointer moves
  onPointerMove(event: PointerEvent) {
    if (!this.isDragging) return;

    this.pointerMoved.emit({
      id: this.trinket()!.id,
      clientX: event.clientX,
      clientY: event.clientY,
    });

    // console.log(event.clientX, event.clientY);
  }

  onPointerUp(event: PointerEvent) {
    this.isDragging = false;
    this.pointerEnded.emit(this.trinket()!.id);
  }
}
