import { Injectable, signal } from '@angular/core';
import { Trinket } from '../interfaces/trinket.interface';
import { TRINKETSDB } from '../../data/trinkets.db';

@Injectable({
  providedIn: 'root',
})
export class TrinketService {
  trinkets = signal<Trinket[]>(TRINKETSDB);
  // imageDimensions signal contains an array with the dimensions of all images that have loaded
  imageDimensions = signal<{ id: number; width: number; height: number }[]>([]);
  pixelMasks = signal<
    {
      id: number;
      mask: number[];
      width: number;
      height: number;
    }[]
  >([]);

  trinketAreaWidth = 0;
  trinketAreaHeight = 0;
  trinketAreaLeft = 0;
  trinketAreaTop = 0;

  dragOffsetX = 0;
  dragOffsetY = 0;

  // animation
  animationFrameId = 0;
  friction = 0.995;

  // gets dimension values passed into from landing comp,
  // which meassures the trinketArea
  setRandomPositions(width: number, height: number, left: number, top: number) {
    this.trinketAreaWidth = width;
    this.trinketAreaHeight = height;
    this.trinketAreaLeft = left;
    this.trinketAreaTop = top;
  }

  // gets dimensions of each trinket
  // Updates the imageDimensions signal:
  // existingDimensions = the array currently stored in the signal (automatically passed by .update())
  // ...existingDimensions = copies all existing objects into a new array
  // imageDimensions = adds the newly received dimensions object to the array
  setImageDimensions(imageDimensions: { id: number; width: number; height: number }) {
    this.imageDimensions.update((existingDimensions) => [...existingDimensions, imageDimensions]);

    if (this.imageDimensions().length === TRINKETSDB.length) {
      // console.log('All images loaded!');
      this.randomizePositions();
      this.startAnimation();
    }
  }

  // this.trinkets() gets the current array of trinkets.
  // .map() goes through each trinket, one at a time.
  // .map() loops through items and creates a new array from the returned values.
  // trinket represents the current trinket being processed.
  // updatedTrinkets will contain the new array that .map() creates

  // maxX: the furthest right the image can go without leaving the area.
  // maxY: the furthest down the image can go without leaving the area.
  // Math.random(): gives us a random number between 0 (inclusive) and 1 (exclusive).
  // Multiplying it by maxX or maxY gives us a random position within the available space.

  randomizePositions() {
    // 1. Find the dimensions
    // find the img dimensions for every trinket
    // matches both our arrays that are stored in the signals to the right trinket (id compare)
    const updatedTrinkets = this.trinkets().map((trinket) => {
      const dimensions = this.imageDimensions().find((image) => image.id === trinket.id);

      // 2. Calculate random coordinates
      const maxX = this.trinketAreaWidth - dimensions!.width;
      const maxY = this.trinketAreaHeight - dimensions!.height;

      const randomX = Math.random() * maxX;
      const randomY = Math.random() * maxY;

      // 3. Return the updated trinket
      // copy all the existing properties of the trinket into a new object
      // x and y are overwritten with new random coordinates
      return { ...trinket, x: randomX, y: randomY };
    });

    // 4. Update the signal with the new array
    this.trinkets.set(updatedTrinkets);
  }

  setDragOffset(offsetX: number, offsetY: number) {
    this.dragOffsetX = offsetX;
    this.dragOffsetY = offsetY;
  }

  dragTrinket(id: number, clientX: number, clientY: number) {
    // find the dimensions of the trinket image
    const dimensions = this.imageDimensions().find((image) => image.id === id);

    // calculate new x and y coordinates
    const newX = clientX - this.trinketAreaLeft - this.dragOffsetX;
    const newY = clientY - this.trinketAreaTop - this.dragOffsetY;

    // trinketarea bounds --> making sure trinket stays in container
    const maxX = this.trinketAreaWidth - dimensions!.width;
    const maxY = this.trinketAreaHeight - dimensions!.height;

    // clamp coordinates so the cannot extend the trinketarea --> maxX and max>
    // making sure newX and newY never go below 0 or above maxX / maxY.
    const x = Math.min(Math.max(0, newX), maxX);
    const y = Math.min(Math.max(0, newY), maxY);

    // 1. .update() updates the signal using its current array.
    // 2. .map() goes through every trinket.
    // 3. trinket.id === id checks whether this is the trinket we're dragging.
    // 4. If it matches, we create a copy with the new x and y.
    // 5. If it doesn't match, we return the original trinket unchanged.
    // This way, we only update the position of the trinket being dragged.

    this.trinkets.update((existingTrinkets) =>
      existingTrinkets.map((trinket) => (trinket.id === id ? { ...trinket, x: x, y: y } : trinket)),
    );
  }

  // this.trinkets() gets the array.
  // .map() creates a new array containing only the zIndex values.
  // ... spreads those numbers out as individual arguments.
  // Math.max() returns the highest number.

  bringToFront(id: number) {
    const highestZIndex = Math.max(...this.trinkets().map((trinket) => trinket.zIndex));
    const newZIndex = highestZIndex + 1;

    this.trinkets.update((existingTrinkets) =>
      existingTrinkets.map((trinket) =>
        trinket.id === id ? { ...trinket, zIndex: newZIndex } : trinket,
      ),
    );
  }

  endDragging(id: number) {
    // console.log('Trinket released:', id);
  }

  // animation

  startAnimation() {
    const animate = () => {
      this.moveTrinkets();
      this.checkAllCollisions();
      this.checkBoundaries();

      this.animationFrameId = requestAnimationFrame(animate);
    };

    this.animationFrameId = requestAnimationFrame(animate);
  }

  stopAnimation() {
    cancelAnimationFrame(this.animationFrameId);
  }

  moveTrinkets() {
    this.trinkets.update((trinkets) =>
      trinkets.map((trinket) => ({
        ...trinket,
        x: trinket.x + trinket.velocityX,
        y: trinket.y + trinket.velocityY,
      })),
    );
  }

  checkBoundaries() {
    this.trinkets.update((trinkets) =>
      trinkets.map((trinket) => {
        const dimensions = this.imageDimensions().find((image) => image.id === trinket.id);

        if (!dimensions) return trinket;

        let { x, y, velocityX, velocityY } = trinket;

        // Left and right walls
        if (x <= 0 || x + dimensions.width >= this.trinketAreaWidth) {
          velocityX = -velocityX;
        }

        // Top and bottom walls
        if (y <= 0 || y + dimensions.height >= this.trinketAreaHeight) {
          velocityY = -velocityY;
        }

        return { ...trinket, velocityX, velocityY };
      }),
    );
  }

  // Stores the collision mask for each trinket.
  setPixelMask(pixelMask: { id: number; mask: number[]; width: number; height: number }) {
    this.pixelMasks.update((existingMasks) => [...existingMasks, pixelMask]);
    // console.log('Stored pixel masks:', this.pixelMasks());
  }

  // Converts x/y coordinates into an index in the one-dimensional mask array.
  getMaskIndex(x: number, y: number, maskWidth: number, maskHeight: number) {
    if (x < 0 || x >= maskWidth || y < 0 || y >= maskHeight) {
      return -1;
    }

    return y * maskWidth + x;
  }

  getMaskCellSize(
    displayWidth: number,
    displayHeight: number,
    maskWidth: number,
    maskHeight: number,
  ) {
    return {
      cellWidth: displayWidth / maskWidth,
      cellHeight: displayHeight / maskHeight,
    };
  }

  getHorizontalOverlap(xA: number, widthA: number, xB: number, widthB: number) {
    return {
      left: Math.max(xA, xB),
      right: Math.min(xA + widthA, xB + widthB),
    };
  }

  getVerticalOverlap(yA: number, heightA: number, yB: number, heightB: number) {
    return {
      top: Math.max(yA, yB),
      bottom: Math.min(yA + heightA, yB + heightB),
    };
  }

  hasRectangleOverlap(
    horizontal: { left: number; right: number },
    vertical: { top: number; bottom: number },
  ) {
    return horizontal.right > horizontal.left && vertical.bottom > vertical.top;
  }

  getTrinketData(id: number) {
    const trinket = this.trinkets().find((item) => item.id === id);
    const dimensions = this.imageDimensions().find((item) => item.id === id);
    const mask = this.pixelMasks().find((item) => item.id === id);

    if (!trinket || !dimensions || !mask) {
      return undefined;
    }

    return { trinket, dimensions, mask };
  }

  getOverlapArea(
    trinketA: Trinket,
    dimensionsA: { width: number; height: number },
    trinketB: Trinket,
    dimensionsB: { width: number; height: number },
  ) {
    const horizontal = this.getHorizontalOverlap(
      trinketA.x,
      dimensionsA.width,
      trinketB.x,
      dimensionsB.width,
    );

    const vertical = this.getVerticalOverlap(
      trinketA.y,
      dimensionsA.height,
      trinketB.y,
      dimensionsB.height,
    );

    if (!this.hasRectangleOverlap(horizontal, vertical)) {
      return undefined;
    }

    return { horizontal, vertical };
  }

  checkPixelOverlap(
    dataA: NonNullable<ReturnType<TrinketService['getTrinketData']>>,
    dataB: NonNullable<ReturnType<TrinketService['getTrinketData']>>,
    horizontal: { left: number; right: number },
    vertical: { top: number; bottom: number },
  ) {
    const cellSizeA = this.getMaskCellSize(
      dataA.dimensions.width,
      dataA.dimensions.height,
      dataA.mask.width,
      dataA.mask.height,
    );

    const cellSizeB = this.getMaskCellSize(
      dataB.dimensions.width,
      dataB.dimensions.height,
      dataB.mask.width,
      dataB.mask.height,
    );

    const overlapWidth = horizontal.right - horizontal.left;
    const overlapHeight = vertical.bottom - vertical.top;

    const startAX = horizontal.left - dataA.trinket.x;
    const startAY = vertical.top - dataA.trinket.y;
    const startBX = horizontal.left - dataB.trinket.x;
    const startBY = vertical.top - dataB.trinket.y;

    const stepX = Math.min(cellSizeA.cellWidth, cellSizeB.cellWidth);
    const stepY = Math.min(cellSizeA.cellHeight, cellSizeB.cellHeight);

    for (let y = 0; y < overlapHeight; y += stepY) {
      for (let x = 0; x < overlapWidth; x += stepX) {
        const maskAX = Math.floor((startAX + x) / cellSizeA.cellWidth);
        const maskAY = Math.floor((startAY + y) / cellSizeA.cellHeight);

        const maskBX = Math.floor((startBX + x) / cellSizeB.cellWidth);
        const maskBY = Math.floor((startBY + y) / cellSizeB.cellHeight);

        const indexA = this.getMaskIndex(maskAX, maskAY, dataA.mask.width, dataA.mask.height);
        const indexB = this.getMaskIndex(maskBX, maskBY, dataB.mask.width, dataB.mask.height);

        if (
          indexA !== -1 &&
          indexB !== -1 &&
          dataA.mask.mask[indexA] === 1 &&
          dataB.mask.mask[indexB] === 1
        ) {
          return true;
        }
      }
    }

    return false;
  }

  // Checks whether two specific trinkets collide.
  checkMaskCollision(idA: number, idB: number) {
    const dataA = this.getTrinketData(idA);
    const dataB = this.getTrinketData(idB);

    if (!dataA || !dataB) return false;

    const overlap = this.getOverlapArea(
      dataA.trinket,
      dataA.dimensions,
      dataB.trinket,
      dataB.dimensions,
    );

    if (!overlap) return false;

    return this.checkPixelOverlap(dataA, dataB, overlap.horizontal, overlap.vertical);
  }

  // Checks all possible pairs of trinkets.
  checkAllCollisions() {
  const trinkets = this.trinkets();

  for (let i = 0; i < trinkets.length; i++) {
    for (let j = i + 1; j < trinkets.length; j++) {
      const collision = this.checkMaskCollision(
        trinkets[i].id,
        trinkets[j].id,
      );

      if (collision) {
        console.log(
          `Collision between ${trinkets[i].id} and ${trinkets[j].id}`,
        );
      }
    }
  }
}
}
