import { Component, signal } from '@angular/core';
import { CvSection } from '../../shared/enums/cv-sections.enum';
import { CVSECTIONSDB } from '../../data/cv-sections.db';

@Component({
  imports: [],
  selector: 'app-about-comp',
  styleUrl: './about-comp.scss',
  templateUrl: './about-comp.html'
})
export class AboutComp {
  showCv = signal(false);

  cvSections = CVSECTIONSDB;
  CvSection = CvSection;
  activeCvSection = signal<CvSection>(CvSection.Experience);

  openCv() {
    this.showCv.set(true);
  }
}
