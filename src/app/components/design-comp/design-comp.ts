
import { Component, inject, signal, viewChild, OnInit, OnDestroy } from '@angular/core';
import { DesignListService } from '../../shared/services/design-list.service';
import { ProjectListComp } from '../project-list-comp/project-list-comp';

@Component({
  imports: [ProjectListComp],
  selector: 'app-design-comp',
  styleUrl: './design-comp.scss',
  templateUrl: './design-comp.html',
})
export class DesignComp implements OnInit, OnDestroy {
  designListService = inject(DesignListService);

  projectList = viewChild(ProjectListComp);

  currentSlide = signal(0);

  slideJitter = signal<{ x: number; y: number; rotation: number }>({
    x: 0,
    y: 0,
    rotation: 0,
  });

  slideDuration = 600;

  slideshowIntervalId: ReturnType<typeof setInterval> | null = null;

  ngOnInit() {
    this.setRandomJitter();
    this.startSlideshow();
  }

  ngOnDestroy() {
    this.stopSlideshow();
  }

  startSlideshow() {
    this.stopSlideshow();
    this.slideshowIntervalId = setInterval(
      this.nextSlide,
      this.slideDuration,
    );
  }

  stopSlideshow() {
    if (this.slideshowIntervalId === null) return;

    clearInterval(this.slideshowIntervalId);
    this.slideshowIntervalId = null;
  }

  nextSlide = () => {
    if (this.projectList()?.hoveredProject()) return;

    const projectCount = this.designListService.projects().length;
    if (projectCount === 0) return;

    this.currentSlide.update((index) => (index + 1) % projectCount);
    this.setRandomJitter();
  };

  setRandomJitter() {
    const direction = Math.random() < 0.5 ? -1 : 1;
    const rotation = direction * this.randomBetween(1, 2.5);

    this.slideJitter.set({
      x: -this.randomBetween(0, 30),
      y: -Math.abs(rotation) * 4 - this.randomBetween(0, 40),
      rotation,
    });
  }

  randomBetween(min: number, max: number) {
    return min + Math.random() * (max - min);
  }
}
