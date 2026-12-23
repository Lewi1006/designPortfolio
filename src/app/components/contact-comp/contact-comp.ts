import { Component } from '@angular/core';
import { PixelComp } from '../pixel-comp/pixel-comp';

@Component({
  imports: [PixelComp],
  selector: 'app-contact-comp',
  styleUrl: './contact-comp.scss',
  templateUrl: './contact-comp.html',
})
export class ContactComp {}
