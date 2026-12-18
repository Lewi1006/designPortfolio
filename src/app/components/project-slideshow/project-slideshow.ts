import { Component, input, signal, OnInit, OnDestroy } from '@angular/core';
import { Project } from '../../shared/interfaces/project.interface';

@Component({
  imports: [],
  selector: 'app-project-slideshow',
  styleUrl: './project-slideshow.scss',
  templateUrl: './project-slideshow.html',
})
export class ProjectSlideshowComp implements OnInit, OnDestroy {
  projects = input<Project[]>([]);
  hoveredProject = input<Project | null>(null);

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
    this.slideshowIntervalId = setInterval(this.nextSlide, this.slideDuration);
  }

  stopSlideshow() {
    if (this.slideshowIntervalId === null) return;

    clearInterval(this.slideshowIntervalId);
    this.slideshowIntervalId = null;
  }

  nextSlide = () => {
    if (this.hoveredProject()) return;

    const projectCount = this.projects().length;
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
