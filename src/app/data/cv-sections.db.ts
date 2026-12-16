import { CvSection } from '../shared/enums/cv-sections.enum';
import { CvSectionItem } from '../shared/interfaces/cv-sections.interface';

export const CVSECTIONSDB: CvSectionItem[] = [
  { id: CvSection.Experience, label: 'Experience' },
  { id: CvSection.Skills, label: 'Skills' },
  { id: CvSection.Education, label: 'Education' },
  { id: CvSection.Projects, label: 'Projects & Exhibitions' },
];
