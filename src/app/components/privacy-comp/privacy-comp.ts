import { Component } from '@angular/core';
import { PixelComp } from '../pixel-comp/pixel-comp';

@Component({
  imports: [PixelComp],
  selector: 'app-privacy-comp',
  styleUrl: './privacy-comp.scss',
  templateUrl: './privacy-comp.html',
})
export class PrivacyComp {}
