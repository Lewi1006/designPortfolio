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
  category = this.route.snapshot.url[0].path;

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
  }

  showNext(images: string[] | undefined) {
    const index = this.selectedImageIndex();

    if (index === null || !images) return;

    if (index < images.length - 1) {
      this.selectedImageIndex.set(index + 1);
    } else {
      this.selectedImageIndex.set(0);
    }
  }

  openVideo(dialog: HTMLDialogElement) {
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
  }

  startDragging(event: PointerEvent, index: number) {
    this.hasDragged = false;

    const image = event.target as HTMLImageElement;
    const rect = image.getBoundingClientRect();

    this.dragState = {
      index,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
    };

    image.setPointerCapture(event.pointerId);
  }

  dragImage(event: PointerEvent) {
    if (!this.dragState) return;

    this.hasDragged = true;

    const image = event.currentTarget as HTMLImageElement;
    const container = image.parentElement;

    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const imageRect = image.getBoundingClientRect();

    // Calculate the image's new position inside the container
    let left = event.clientX - containerRect.left - this.dragState.offsetX;
    let top = event.clientY - containerRect.top - this.dragState.offsetY;

    // Keep the entire image inside the container
    left = Math.max(0, Math.min(left, containerRect.width - imageRect.width));
    top = Math.max(0, Math.min(top, containerRect.height - imageRect.height));

    // Convert the position to percentages (the image is positioned by its center)
    const x = ((left + imageRect.width / 2) / containerRect.width) * 100;
    const y = ((top + imageRect.height / 2) / containerRect.height) * 100;

    this.scatteredImages.update((images) =>
      images.map((item, index) => (index === this.dragState!.index ? { ...item, x, y } : item)),
    );
  }

  stopDragging() {
    if (!this.dragState) return;
    this.dragState = null;
  }
}
