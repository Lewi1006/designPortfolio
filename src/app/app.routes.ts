import { Routes } from '@angular/router';
import { LandingComp } from './components/landing-comp/landing-comp';
import { AboutComp } from './components/about-comp/about-comp';
import { FrontendComp } from './components/frontend-comp/frontend-comp';
import { DesignComp } from './components/design-comp/design-comp';
import { ProjectDetailComp } from './components/project-detail-comp/project-detail-comp';
import { LegalComp } from './components/legal-comp/legal-comp';
import { PrivacyComp } from './components/privacy-comp/privacy-comp';

export const routes: Routes = [
  { path: '', component: LandingComp },
  { path: 'about', component: AboutComp },
  { path: 'about/cv', component: AboutComp },
  { path: 'frontend', component: FrontendComp },
  { path: 'design', component: DesignComp },
  { path: 'frontend/:slug', component: ProjectDetailComp },
  { path: 'design/:slug', component: ProjectDetailComp },
  { path: 'impressum', component: LegalComp },
{ path: 'privacy-policy', component: PrivacyComp },
];
