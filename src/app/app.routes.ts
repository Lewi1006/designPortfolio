import { Routes } from '@angular/router';
import { LandingComp } from './components/landing-comp/landing-comp';
import { AboutComp } from './components/about-comp/about-comp';
import { FrontendComp } from './components/frontend-comp/frontend-comp';
import { DesignComp } from './components/design-comp/design-comp';
import { ProjectDetailComp } from './components/project-detail-comp/project-detail-comp';
import { LegalComp } from './components/legal-comp/legal-comp';
import { PrivacyComp } from './components/privacy-comp/privacy-comp';
import { WorkComp } from './components/work-comp/work-comp';
import { ContactComp } from './components/contact-comp/contact-comp';

export const routes: Routes = [
  { path: '', component: LandingComp },
  { path: 'work', component: WorkComp },
  { path: 'contact', component: ContactComp },
  { path: 'about', component: AboutComp },
  { path: 'about/cv', component: AboutComp },

  { path: 'work/frontend', component: FrontendComp },
  { path: 'work/design', component: DesignComp },
  { path: 'work/frontend/:slug', component: ProjectDetailComp },
  { path: 'work/design/:slug', component: ProjectDetailComp },

  { path: 'impressum', component: LegalComp },
  { path: 'privacy-policy', component: PrivacyComp },
];
