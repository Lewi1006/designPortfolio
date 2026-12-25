import { Component, inject, signal, OnInit, HostListener } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FrontendListService } from '../../shared/services/frontend-list.service';
import { DesignListService } from '../../shared/services/design-list.service';
import { Project } from '../../shared/interfaces/project.interface';
import { PixelComp } from '../pixel-comp/pixel-comp';
import { ScatteredImage } from '../../shared/interfaces/scatteredImage.interface';
import { DragState } from '../../shared/interfaces/dragState.interface';

@Component({
  imports: [PixelComp, RouterLink],
  selector: 'app-project-detail-comp',
  styleUrl: './project-detail-comp.scss',
  templateUrl: './project-detail-comp.html',
})
export class ProjectDetailComp implements OnInit {
  ngOnInit() {
    this.findProject();
    this.scatterImages();
  }

  private dragState: DragState | null = null;
  private hasDragged = false;

  designListService = inject(DesignListService);
  frontendListService = inject(FrontendListService);

  project = signal<Project | undefined>(undefined);
  selectedImageIndex = signal<number | null>(null);
  scatteredImages = signal<ScatteredImage[]>([]);
  scatteredVideo = signal<ScatteredImage | null>(null);
  galleryHasBlackBackground = signal(false);
  showInteractionHint = signal(true);

  cursorPosition = signal({ x: 0, y: 0 });
  navigationDirection = signal<'previous' | 'next' | null>(null);
  // Gives us access to information about the currently active route (URL).
  route = inject(ActivatedRoute);
  
  // Reads the value of the 'slug' parameter from the URL.
  // Example: /design/spielraum → slug = 'spielraum'
  slug = this.route.snapshot.paramMap.get('slug');
  
  // Reads the first segment of the URL to identify the project category.
  // Example: /design/spielraum → category = 'design'
  //          /frontend/my-website → category = 'frontend'
  category = this.route.snapshot.url[1].path;
  backRoute = ['/work', this.category];

  findProject() {
    if (this.category === 'design') {
      const foundProject = this.designListService
        .projects()
        .find((project) => project.slug === this.slug);

      this.project.set(foundProject);
    }

    if (this.category === 'frontend') {
      const foundProject = this.frontendListService
        .projects()
        .find((project) => project.slug === this.slug);
      this.project.set(foundProject);
    }
  }

  openGallery(index: number, dialog: HTMLDialogElement) {
    if (this.hasDragged) {
      this.hasDragged = false;
      return;
    }

    this.selectedImageIndex.set(index);
    this.checkGalleryBackground(this.getSelectedImage(this.project()?.images));
    dialog.showModal();
  }

  closeGallery(dialog: HTMLDialogElement) {
    dialog.close();
    this.selectedImageIndex.set(null);
    this.navigationDirection.set(null);
  }

  getSelectedImage(images: string[] | undefined): string {
    const index = this.selectedImageIndex();
    if (index === null || images === undefined) {
      return '';
    }

    return images[index];
  }

  async checkGalleryBackground(src: string) {
    const image = new Image();
    image.src = src;

    try {
      await image.decode();

      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');

      if (!context) return;

      // A small image is enough to inspect the edges.
      canvas.width = 50;
      canvas.height = 50;

      context.drawImage(image, 0, 0, 50, 50);

      const pixels = context.getImageData(0, 0, 50, 50).data;

      let blackPixels = 0;
      let edgePixels = 0;

      for (let y = 0; y < 50; y++) {
        for (let x = 0; x < 50; x++) {
          // Only inspect pixels along the outer edges.
          if (x < 3 || x >= 47 || y < 3 || y >= 47) {
            const index = (y * 50 + x) * 4;

            const red = pixels[index];
            const green = pixels[index + 1];
            const blue = pixels[index + 2];

            edgePixels++;

            if (red < 25 && green < 25 && blue < 25) {
              blackPixels++;
            }
          }
        }
      }

      this.galleryHasBlackBackground.set(blackPixels / edgePixels >= 0.8);
    } catch {
      this.galleryHasBlackBackground.set(false);
    }
  }

  onDialogMouseMove(event: MouseEvent) {
    const dialog = event.currentTarget as HTMLDialogElement;
    const dialogWidth = dialog.clientWidth;
    const mouseX = event.clientX;

    this.cursorPosition.set({
      x: event.clientX,
      y: event.clientY,
    });

    if (event.clientY <= 80) {
      this.navigationDirection.set(null);
    } else if (mouseX <= 200) {
      this.navigationDirection.set('previous');
    } else if (mouseX >= dialogWidth - 200) {
      this.navigationDirection.set('next');
    } else {
      this.navigationDirection.set(null);
    }
  }

  showPrevious(images: string[] | undefined) {
    const index = this.selectedImageIndex();

    if (index === null || !images) return;

    if (index > 0) {
      this.selectedImageIndex.set(index - 1);
    } else {
      this.selectedImageIndex.set(images.length - 1);
    }

    this.checkGalleryBackground(this.getSelectedImage(images));
  }

  showNext(images: string[] | undefined) {
    const index = this.selectedImageIndex();

    if (index === null || !images) return;

    if (index < images.length - 1) {
      this.selectedImageIndex.set(index + 1);
    } else {
      this.selectedImageIndex.set(0);
    }

    this.checkGalleryBackground(this.getSelectedImage(images));
  }

  openVideo(dialog: HTMLDialogElement) {
    if (this.hasDragged) {
      this.hasDragged = false;
      return;
    }

    dialog.showModal();
  }

  stopVideo(dialog: HTMLDialogElement) {
    const video = dialog.querySelector('video');
    video?.pause();
    if (video) {
      video.currentTime = 0;
    }
  }

  scatterImages() {
    const images = this.project()?.images ?? [];

    const scattered = images.map((): ScatteredImage => ({
      x: Math.random() * 80 + 10,
      y: Math.random() * 70 + 15,
      rotation: Math.random() * 10 - 5,
      zIndex: Math.floor(Math.random() * images.length) + 1,
    }));

    this.scatteredImages.set(scattered);

    if (this.project()?.videos?.length) {
      this.scatteredVideo.set({
        x: Math.random() * 80 + 10,
        y: Math.random() * 70 + 15,
        rotation: Math.random() * 10 - 5,
        zIndex: images.length + 1,
      });
    }
  }

  startDragging(event: PointerEvent, type: 'image' | 'video', index?: number) {
    const element = event.currentTarget as HTMLElement;
    const rect = element.getBoundingClientRect();

    this.hasDragged = false;
    this.showInteractionHint.set(false);

    this.dragState = {
      type,
      index,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
    };

    // Find the highest z-index and bring the selected object in front
    const highestZIndex = Math.max(
      0,
      ...this.scatteredImages().map((image) => image.zIndex),
      this.scatteredVideo()?.zIndex ?? 0,
    );

    if (type === 'image') {
      this.scatteredImages.update((images) =>
        images.map((image, i) => (i === index ? { ...image, zIndex: highestZIndex + 1 } : image)),
      );
    } else {
      this.scatteredVideo.update((video) =>
        video ? { ...video, zIndex: highestZIndex + 1 } : null,
      );
    }

    element.setPointerCapture(event.pointerId);
  }

  dragImage(event: PointerEvent) {
    if (!this.dragState) return;

    this.hasDragged = true;

    const element = event.currentTarget as HTMLElement;
    const container = element.closest('.media');

    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();

    // Calculate the new position inside the container
    let left = event.clientX - containerRect.left - this.dragState.offsetX;
    let top = event.clientY - containerRect.top - this.dragState.offsetY;

    // Keep the element inside the container
    left = Math.max(0, Math.min(left, containerRect.width - elementRect.width));
    top = Math.max(0, Math.min(top, containerRect.height - elementRect.height));

    // Convert the position to percentages
    const x = ((left + elementRect.width / 2) / containerRect.width) * 100;
    const y = ((top + elementRect.height / 2) / containerRect.height) * 100;

    if (this.dragState.type === 'image') {
      this.scatteredImages.update((images) =>
        images.map((item, index) => (index === this.dragState!.index ? { ...item, x, y } : item)),
      );
    }

    if (this.dragState.type === 'video') {
      this.scatteredVideo.update((video) => (video ? { ...video, x, y } : null));
    }
  }
  stopDragging() {
    if (!this.dragState) return;
    this.dragState = null;
  }
}
