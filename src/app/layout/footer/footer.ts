import { Component } from '@angular/core';
import { RouterLink, Router, RouterLinkActive } from '@angular/router';
import { TrinketService } from '../../shared/services/trinket.service';
import { PixelComp } from '../../components/pixel-comp/pixel-comp';

@Component({
  imports: [RouterLink, RouterLinkActive, PixelComp],
  selector: 'app-footer',
  styleUrl: './footer.scss',
  templateUrl: './footer.html',
})
export class Footer {
constructor(
  private router: Router,
  private trinketService: TrinketService,
) {}

  isAboutPage() {
    return (
      this.router.url.startsWith('/about') ||
      this.router.url.startsWith('/impressum') ||
      this.router.url.startsWith('/privacy-policy')
    );
  }

  resetLanding() {
  this.trinketService.resetTrinkets();
}
}
