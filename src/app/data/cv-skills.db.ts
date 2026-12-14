import { CvSkillCategory } from "../shared/interfaces/cvSkills.interface";

export const CVSKILLSDB: CvSkillCategory[] = [
  {
    category: 'Design',
    skills: [
      { name: 'Adobe Photoshop', level: 'Advanced' },
      { name: 'Adobe InDesign', level: 'Advanced' },
      { name: 'Adobe Illustrator', level: 'Advanced' },
      { name: 'Adobe Premiere', level: 'Advanced' },
      { name: 'Adobe After Effects', level: 'Advanced' },
      { name: 'Pro Tools', level: 'Advanced' },
      { name: 'Canva', level: 'Advanced' },
      { name: 'Figma', level: 'Proficient' },
      { name: 'Final Cut Pro', level: 'Basic' }
    ]
  },
  {
    category: 'Frontend',
    skills: [
      { name: 'HTML & CSS', level: 'Proficient' },
      { name: 'SCSS', level: 'Proficient' },
      { name: 'JavaScript & Typescript', level: 'Intermediate' },
      { name: 'Angular', level: 'Intermediate' },
      { name: 'Git & GitHub', level: 'Intermediate' },
      { name: 'C++', level: 'Basic' }
    ]
  },
  {
    category: 'Language',
    skills: [
      { name: 'German', level: 'Native' },
      { name: 'English', level: 'C2 (Native-level proficiency)' },
      { name: 'French', level: 'B1 (Intermediate)' },
      { name: 'Spanish', level: 'A1 (Beginner)' },
      { name: 'Finnish', level: 'A1 (Beginner)' }
    ]
  }
];