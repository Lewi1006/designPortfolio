import { Component, inject, viewChild } from '@angular/core';
import { FrontendListService } from '../../shared/services/frontend-list.service';
import { ProjectListComp } from '../project-list-comp/project-list-comp';
import { ProjectSlideshowComp } from '../project-slideshow/project-slideshow';

@Component({
  imports: [ProjectListComp, ProjectSlideshowComp],
  selector: 'app-frontend-comp',
  styleUrl: './frontend-comp.scss',
  templateUrl: './frontend-comp.html',
})
export class FrontendComp {
  frontendListService = inject(FrontendListService);

  projectList = viewChild(ProjectListComp);
}
