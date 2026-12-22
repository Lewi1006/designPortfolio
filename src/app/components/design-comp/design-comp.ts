
import { Component, inject, signal, viewChild, OnInit, OnDestroy } from '@angular/core';
import { DesignListService } from '../../shared/services/design-list.service';
import { ProjectListComp } from '../project-list-comp/project-list-comp';
import { ProjectSlideshowComp } from '../project-slideshow/project-slideshow';

@Component({
  imports: [ProjectListComp, ProjectSlideshowComp],
  selector: 'app-design-comp',
  styleUrl: './design-comp.scss',
  templateUrl: './design-comp.html',
})

export class DesignComp {
  designListService = inject(DesignListService);

  projectList = viewChild(ProjectListComp);
}
