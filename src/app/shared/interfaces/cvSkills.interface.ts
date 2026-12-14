export interface CvSkill {
  name: string;
  level: string;
}

export interface CvSkillCategory {
  category: string;
  skills: CvSkill[];
}