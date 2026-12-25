import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PixelComp } from '../pixel-comp/pixel-comp';
@Component({
  imports: [RouterLink, PixelComp],
  selector: 'app-work-comp',
  styleUrl: './work-comp.scss',
  templateUrl: './work-comp.html',
})
export class WorkComp {}
