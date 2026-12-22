import { Component, inject, ElementRef, viewChild, AfterViewInit } from '@angular/core';
import { TrinketService } from '../../shared/services/trinket.service';
import { TrinketComp } from '../trinket-comp/trinket-comp';

@Component({
  imports: [TrinketComp],
  selector: 'app-landing-comp',
  styleUrl: './landing-comp.scss',
  templateUrl: './landing-comp.html',
})
export class LandingComp implements AfterViewInit {
  trinketService = inject(TrinketService);

  trinketArea = viewChild<ElementRef<HTMLDivElement>>('trinketArea');
  trinketAreaWidth = 0;
  trinketAreaHeight = 0;
  trinketAreaLeft = 0;
  trinketAreaTop = 0;

  ngAfterViewInit() {
    this.showDimensions();
  }

  showDimensions() {
    const trinketArea = this.trinketArea()?.nativeElement;

    if (!trinketArea) return;

    this.trinketAreaWidth = trinketArea.clientWidth;
    this.trinketAreaHeight = trinketArea.clientHeight;

    const rect = trinketArea.getBoundingClientRect();
    this.trinketAreaLeft = rect.left;
    this.trinketAreaTop = rect.top;

    // console.log(this.trinketAreaWidth, this.trinketAreaHeight);
    // passes the dimensions to the service so trinkets can get random positions
    this.trinketService.setRandomPositions(
      this.trinketAreaWidth,
      this.trinketAreaHeight,
      this.trinketAreaLeft,
      this.trinketAreaTop,
    );
  }

  onImageLoaded(imageDimensions: { id: number; width: number; height: number }) {
    // console.log('Dimensions:', imageDimensions);

    this.trinketService.setImageDimensions(imageDimensions);
  }

  onPixelMaskCreated(pixelMask: { id: number; mask: number[]; width: number; height: number }) {
    this.trinketService.setPixelMask(pixelMask);
  }

  onPointerStarted(pointerLocation: { id: number; offsetX: number; offsetY: number }) {
    this.trinketService.setDragOffset(
      pointerLocation.id,
      pointerLocation.offsetX,
      pointerLocation.offsetY,
    );
    this.trinketService.bringToFront(pointerLocation.id);

    this.trinketService.trinketTouched.set(true);
  }

  onPointerMoved(pointerLocation: { id: number; clientX: number; clientY: number }) {
    this.trinketService.dragTrinket(
      pointerLocation.id,
      pointerLocation.clientX,
      pointerLocation.clientY,
    );
  }

  // forwards the released trinket's ID to the service
  onPointerEnded(id: number) {
    this.trinketService.endDragging(id);
  }
}
