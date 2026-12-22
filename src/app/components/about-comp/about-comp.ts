import { Component, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CvSection } from '../../shared/enums/cv-sections.enum';
import { CVSECTIONSDB } from '../../data/cv-sections.db';
import { CVEXPERIENCEDB } from '../../data/cv-experience.db';
import { CVSKILLSDB } from '../../data/cv-skills.db';
import { CVEDUCATIONDB } from '../../data/cv-education.db';
import { CVPROJECTSDB } from '../../data/cv-project.db';

@Component({
  imports: [],
  selector: 'app-about-comp',
  styleUrl: './about-comp.scss',
  templateUrl: './about-comp.html',
})
export class AboutComp {
  showCv = signal(false);
  activeCvSection = signal<CvSection>(CvSection.Experience);

  CvSection = CvSection;

  cvSections = CVSECTIONSDB;
  cvExperience = CVEXPERIENCEDB;
  cvSkills = CVSKILLSDB;
  cvEducation = CVEDUCATIONDB;
  cvProject = CVPROJECTSDB;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  openCv() {
    this.showCv.set(true);
     this.router.navigate(['/about/cv']);
  }

  closeCv() {
    this.showCv.set(false);
    this.router.navigate(['/about']);
  }
}
