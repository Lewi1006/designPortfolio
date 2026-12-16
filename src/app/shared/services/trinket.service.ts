import { Injectable, signal } from '@angular/core';
import { Trinket } from '../interfaces/trinket.interface';
import { TRINKETSDB } from '../../data/trinkets.db';

@Injectable({
  providedIn: 'root',
})
export class TrinketService {
  // #region Properties
  // trinkets = signal<Trinket[]>(TRINKETSDB.slice(0, 8));
  // Shuffle all trinkets once
  shuffledTrinkets = [...TRINKETSDB].sort(() => Math.random() - 0.5);

  // Display the first 8
  trinkets = signal<Trinket[]>(this.shuffledTrinkets.slice(0, 8));

  // Keep track of the next trinket to add
  nextTrinketIndex = 8;

  initialTrinketsLoaded = false;
  isInitialLayoutReady = signal(false);

  trinketTouched = signal(false);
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

  draggingId: number | null = null;

  // animation
  animationFrameId = 0;
  friction = 0.9995;
  restitution = 1.25;
  maxSpeed = 3;

  // Spawning
  spawnTimeoutId: ReturnType<typeof setTimeout> | null = null;

  // Stores pairs of trinkets that are currently colliding.
  activeCollisions = new Set<string>();

  // #endregion

  // #region methods / positioning and movement of trinkets
  // gets dimension values passed into from landing comp,
  // which meassures the trinketArea
  setRandomPositions(width: number, height: number, left: number, top: number) {
    this.trinketAreaWidth = width;
    this.trinketAreaHeight = height;
    this.trinketAreaLeft = left;
    this.trinketAreaTop = top;

    this.randomizeVelocity();
  }

  // gets dimensions of each trinket
  // Updates the imageDimensions signal:
  // existingDimensions = the array currently stored in the signal (automatically passed by .update())
  // ...existingDimensions = copies all existing objects into a new array
  // imageDimensions = adds the newly received dimensions object to the array
  // setImageDimensions(imageDimensions: { id: number; width: number; height: number }) {
  //   this.imageDimensions.update((existingDimensions) => [...existingDimensions, imageDimensions]);

  //   const allLoaded = this.trinkets().every((trinket) =>
  //     this.imageDimensions().some((image) => image.id === trinket.id),
  //   );

  //   if (allLoaded) {
  //     this.randomizePositions();
  //     this.startAnimation();
  //   }

  //   // if (this.imageDimensions().length === TRINKETSDB.length) {
  //   //   // console.log('All images loaded!');
  //   //   this.randomizePositions();
  //   //   this.startAnimation();
  //   // }
  // }

  setImageDimensions(imageDimensions: { id: number; width: number; height: number }) {
    this.imageDimensions.update((existingDimensions) => [
      ...existingDimensions.filter((image) => image.id !== imageDimensions.id),
      imageDimensions,
    ]);

    const firstEightLoaded = this.trinkets()
      .slice(0, 8)
      .every((trinket) => this.imageDimensions().some((image) => image.id === trinket.id));

    if (firstEightLoaded && !this.initialTrinketsLoaded) {
      this.initialTrinketsLoaded = true;

      this.randomizePositions();
      this.isInitialLayoutReady.set(true);

      this.startAnimation();
      this.startSpawning();
    } else if (this.initialTrinketsLoaded) {
      this.setNewTrinketPosition(imageDimensions.id);
    }
  }

  setNewTrinketPosition(id: number) {
    const dimensions = this.imageDimensions().find((image) => image.id === id);

    if (!dimensions) return;

    this.trinkets.update((trinkets) =>
      trinkets.map((trinket) => {
        if (trinket.id !== id) return trinket;

        return {
          ...trinket,
          x: Math.random() * Math.max(0, this.trinketAreaWidth - dimensions.width),
          y: Math.random() * Math.max(0, this.trinketAreaHeight - dimensions.height),
          velocityX: Math.random() * 2 - 1,
          velocityY: Math.random() * 2 - 1,
        };
      }),
    );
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
  // set random velocity
  randomizeVelocity() {
    this.trinkets.update((trinkets) =>
      trinkets.map((trinket) => ({
        ...trinket,
        velocityX: Math.random() * 2 - 1,
        velocityY: Math.random() * 2 - 1,
      })),
    );
  }

  // #endregion

  // #region drag object
  setDragOffset(id: number, offsetX: number, offsetY: number) {
    this.draggingId = id;
    this.dragOffsetX = offsetX;
    this.dragOffsetY = offsetY;
  }

  dragTrinket(id: number, clientX: number, clientY: number) {
    const position = this.getClampedPosition(id, clientX, clientY);
    if (!position) return;

    const { x, y } = position;

    const current = this.trinkets().find((trinket) => trinket.id === id);
    if (!current) return;

    const movementX = x - current.x;
    const movementY = y - current.y;

    const distance = Math.sqrt(movementX ** 2 + movementY ** 2);
    const steps = Math.max(1, Math.ceil(distance / 5));

    const stepX = movementX / steps;
    const stepY = movementY / steps;

    for (let i = 1; i <= steps; i++) {
      const nextX = current.x + stepX * i;
      const nextY = current.y + stepY * i;

      this.trinkets.update((trinkets) =>
        trinkets.map((trinket) =>
          trinket.id === id ? { ...trinket, x: nextX, y: nextY } : trinket,
        ),
      );

      const otherTrinkets = this.trinkets().filter((trinket) => trinket.id !== id);

      for (const other of otherTrinkets) {
        if (this.checkMaskCollision(id, other.id)) {
          break;
        }
      }
    }
  }

  getClampedPosition(id: number, clientX: number, clientY: number) {
    const dimensions = this.imageDimensions().find((image) => image.id === id);
    if (!dimensions) return null;

    const newX = clientX - this.trinketAreaLeft - this.dragOffsetX;
    const newY = clientY - this.trinketAreaTop - this.dragOffsetY;

    const maxX = this.trinketAreaWidth - dimensions.width;
    const maxY = this.trinketAreaHeight - dimensions.height;

    return {
      x: Math.min(Math.max(0, newX), maxX),
      y: Math.min(Math.max(0, newY), maxY),
    };
  }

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
    this.draggingId = null;
  }

  // #endregion

  // #region animation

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
      trinkets.map((trinket) => {
        if (trinket.id === this.draggingId) {
          return trinket;
        }

        return {
          ...trinket,
          x: trinket.x + trinket.velocityX,
          y: trinket.y + trinket.velocityY,
          velocityX: trinket.velocityX * this.friction,
          velocityY: trinket.velocityY * this.friction,
        };
      }),
    );
  }

  checkBoundaries() {
    this.trinkets.update((trinkets) =>
      trinkets.map((trinket) => {
        const dimensions = this.imageDimensions().find((image) => image.id === trinket.id);

        if (!dimensions) return trinket;

        let { x, y, velocityX, velocityY } = trinket;

        // Left boundary
        if (x < 0) {
          x = 0;
          velocityX = Math.abs(velocityX);
        }

        // Right boundary
        if (x + dimensions.width > this.trinketAreaWidth) {
          x = this.trinketAreaWidth - dimensions.width;
          velocityX = -Math.abs(velocityX);
        }

        // Top boundary
        if (y < 0) {
          y = 0;
          velocityY = Math.abs(velocityY);
        }

        // Bottom boundary
        if (y + dimensions.height > this.trinketAreaHeight) {
          y = this.trinketAreaHeight - dimensions.height;
          velocityY = -Math.abs(velocityY);
        }

        return { ...trinket, x, y, velocityX, velocityY };
      }),
    );
  }

  // #region mask for collision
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

  getTrinketData(id: number) {
    const trinket = this.trinkets().find((item) => item.id === id);
    const dimensions = this.imageDimensions().find((item) => item.id === id);
    const mask = this.pixelMasks().find((item) => item.id === id);

    if (!trinket || !dimensions || !mask) {
      return undefined;
    }

    return { trinket, dimensions, mask };
  }

  checkPixelOverlap(dataA: any, dataB: any) {
    const { trinket: trinketA, dimensions: dimensionsA, mask: maskA } = dataA;
    const { trinket: trinketB, dimensions: dimensionsB, mask: maskB } = dataB;

    // Find the area where the two image rectangles overlap.
    const left = Math.max(trinketA.x, trinketB.x);
    const right = Math.min(trinketA.x + dimensionsA.width, trinketB.x + dimensionsB.width);

    const top = Math.max(trinketA.y, trinketB.y);
    const bottom = Math.min(trinketA.y + dimensionsA.height, trinketB.y + dimensionsB.height);

    // No overlap means no possible collision.
    if (right <= left || bottom <= top) return false;

    // Find the size of one mask cell in screen pixels.
    const cellA = this.getMaskCellSize(
      dimensionsA.width,
      dimensionsA.height,
      maskA.width,
      maskA.height,
    );

    const cellB = this.getMaskCellSize(
      dimensionsB.width,
      dimensionsB.height,
      maskB.width,
      maskB.height,
    );

    const stepX = Math.min(cellA.cellWidth, cellB.cellWidth);
    const stepY = Math.min(cellA.cellHeight, cellB.cellHeight);

    // Check points inside the overlapping area against both masks.
    for (let y = top; y < bottom; y += stepY) {
      for (let x = left; x < right; x += stepX) {
        const indexA = this.getMaskIndex(
          Math.floor((x - trinketA.x) / cellA.cellWidth),
          Math.floor((y - trinketA.y) / cellA.cellHeight),
          maskA.width,
          maskA.height,
        );

        const indexB = this.getMaskIndex(
          Math.floor((x - trinketB.x) / cellB.cellWidth),
          Math.floor((y - trinketB.y) / cellB.cellHeight),
          maskB.width,
          maskB.height,
        );

        if (
          indexA !== -1 &&
          indexB !== -1 &&
          maskA.mask[indexA] === 1 &&
          maskB.mask[indexB] === 1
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

    const pairKey = `${Math.min(idA, idB)}-${Math.max(idA, idB)}`;

    // Check whether the pixel masks overlap.
    const collision = this.checkPixelOverlap(dataA, dataB);

    if (!collision) {
      // They no longer collide, so the pair can trigger a new response later.
      this.activeCollisions.delete(pairKey);
      return false;
    }

    // Only calculate the response when a new collision starts.
    if (!this.activeCollisions.has(pairKey)) {
      this.calculateCollisionResponse(dataA, dataB);
      this.activeCollisions.add(pairKey);
    }

    this.separateTrinkets(dataA, dataB);

    return true;
  }

  // Checks all possible pairs of trinkets.
  checkAllCollisions() {
    const trinkets = this.trinkets();

    for (let i = 0; i < trinkets.length; i++) {
      for (let j = i + 1; j < trinkets.length; j++) {
        const collision = this.checkMaskCollision(trinkets[i].id, trinkets[j].id);

        if (collision) {
          console.log(`Collision between ${trinkets[i].id} and ${trinkets[j].id}`);
        }
      }
    }
  }

  // Calculates the direction from the center of trinket A to the center of trinket B.
  getCollisionNormal(
    dataA: NonNullable<ReturnType<TrinketService['getTrinketData']>>,
    dataB: NonNullable<ReturnType<TrinketService['getTrinketData']>>,
  ) {
    // Calculate the center point of trinket A.
    const centerAX = dataA.trinket.x + dataA.dimensions.width / 2;
    const centerAY = dataA.trinket.y + dataA.dimensions.height / 2;

    // Calculate the center point of trinket B.
    const centerBX = dataB.trinket.x + dataB.dimensions.width / 2;
    const centerBY = dataB.trinket.y + dataB.dimensions.height / 2;

    // Calculate the distance in the x and y directions between the centers.
    const dx = centerBX - centerAX;
    const dy = centerBY - centerAY;

    // Calculate the straight-line distance between the two centers.
    const distance = Math.sqrt(dx ** 2 + dy ** 2);

    // Avoid dividing by zero if both centers are at exactly the same position.
    if (distance === 0) return undefined;

    // Normalize the direction so its length is exactly 1.
    // This gives us the direction of the collision, independent of distance.
    return {
      x: dx / distance,
      y: dy / distance,
    };
  }

  calculateCollisionResponse(dataA: any, dataB: any) {
    const normal = this.getCollisionNormal(dataA, dataB);
    if (!normal) return;

    const relativeVelocityX = dataB.trinket.velocityX - dataA.trinket.velocityX;
    const relativeVelocityY = dataB.trinket.velocityY - dataA.trinket.velocityY;

    const velocityAlongNormal = relativeVelocityX * normal.x + relativeVelocityY * normal.y;

    if (velocityAlongNormal > 0) return;

    const impulse = -velocityAlongNormal * this.restitution;

    this.trinkets.update((trinkets) =>
      trinkets.map((trinket) => {
        if (trinket.id === dataA.trinket.id || trinket.id === dataB.trinket.id) {
          const direction = trinket.id === dataA.trinket.id ? -1 : 1;

          let velocityX = trinket.velocityX + direction * impulse * normal.x;
          let velocityY = trinket.velocityY + direction * impulse * normal.y;

          const speed = Math.sqrt(velocityX ** 2 + velocityY ** 2);

          if (speed > this.maxSpeed) {
            velocityX = (velocityX / speed) * this.maxSpeed;
            velocityY = (velocityY / speed) * this.maxSpeed;
          }

          return { ...trinket, velocityX, velocityY };
        }

        return trinket;
      }),
    );
  }

  separateTrinkets(dataA: any, dataB: any) {
    const normal = this.getCollisionNormal(dataA, dataB);

    if (!normal) return;

    this.trinkets.update((trinkets) =>
      trinkets.map((trinket) => {
        if (trinket.id === dataA.trinket.id) {
          return {
            ...trinket,
            x: trinket.x - normal.x * 3,
            y: trinket.y - normal.y * 3,
          };
        }

        if (trinket.id === dataB.trinket.id) {
          return {
            ...trinket,
            x: trinket.x + normal.x * 3,
            y: trinket.y + normal.y * 3,
          };
        }

        return trinket;
      }),
    );
  }

  startSpawning() {
    // Wait 10 seconds before adding the first new trinket
    this.spawnTimeoutId = setTimeout(() => {
      this.addNextTrinket();
    }, 10000);
  }

  addNextTrinket() {
    // Stop if all trinkets have appeared
    if (this.nextTrinketIndex >= this.shuffledTrinkets.length) {
      return;
    }

    const nextTrinket = this.shuffledTrinkets[this.nextTrinketIndex];

    // Add the next trinket to the displayed list
    this.trinkets.update((trinkets) => [...trinkets, nextTrinket]);

    // Move to the next entry
    this.nextTrinketIndex++;

    // Wait a random 3–5 seconds before adding another
    const nextDelay = 3000 + Math.random() * 2000;

    this.spawnTimeoutId = setTimeout(() => {
      this.addNextTrinket();
    }, nextDelay);
  }

  resetTrinkets() {
    // Stop the previous animation
    this.stopAnimation();

    // Stop the previous spawning timer
    if (this.spawnTimeoutId) {
      clearTimeout(this.spawnTimeoutId);
    }

    // Create a fresh random order
    this.shuffledTrinkets = [...TRINKETSDB].sort(() => Math.random() - 0.5);

    // Reset the first 8 trinkets
    this.trinkets.set(this.shuffledTrinkets.slice(0, 8));
    this.nextTrinketIndex = 8;

    // Reset the loading state
    this.initialTrinketsLoaded = false;
    this.trinketTouched.set(false);

    // Clear old image dimensions
    this.imageDimensions.set([]);

    this.isInitialLayoutReady.set(false);
  }
  // #endregion
}
