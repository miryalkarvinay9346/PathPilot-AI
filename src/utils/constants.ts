import type {
  ActivityLog,
  ApplicationStatus,
  NavTab,
  OpportunityCategory,
  PriorityLevel,
  ProjectDifficulty,
  RoadmapPhase,
  SkillStatus,
} from '../types.ts';

export const NAV_TABS: readonly NavTab[] = [
  'dashboard',
  'discover',
  'roadmap',
  'skills',
  'projects',
  'opportunities',
  'prep',
  'agent',
  'profile',
];

export const VALID_TABS = new Set<NavTab>(NAV_TABS);

export const ROADMAP_PHASES: RoadmapPhase[] = [
  'Foundation',
  'Core skills',
  'Advanced skills',
  'Practical projects',
  'Portfolio development',
  'Career preparation',
];

export const VALID_PHASES = new Set<RoadmapPhase>(ROADMAP_PHASES);

export const VALID_PRIORITIES = new Set<PriorityLevel>(['High', 'Medium', 'Low']);
export const VALID_SKILL_STATUSES = new Set<SkillStatus>(['existing', 'developing', 'missing']);

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Not Applied',
  'Interested',
  'Preparing',
  'Applied',
];
export const VALID_STATUSES = new Set<ApplicationStatus>(APPLICATION_STATUSES);

export const OPPORTUNITY_CATEGORIES: OpportunityCategory[] = [
  'Hackathon',
  'Coding Competition',
  'Internship',
  'Scholarship',
  'Workshop',
  'Buildathon',
];
export const VALID_OPP_CATEGORIES = new Set<OpportunityCategory>(OPPORTUNITY_CATEGORIES);

export const PROJECT_DIFFICULTIES: ProjectDifficulty[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
];
export const VALID_DIFFICULTIES = new Set<ProjectDifficulty>(PROJECT_DIFFICULTIES);

export const VALID_ACTIVITY_CATEGORIES = new Set<ActivityLog['category']>([
  'profile',
  'roadmap',
  'skill',
  'project',
  'opportunity',
  'prep',
  'agent',
]);

export const DEFAULT_README_SECTIONS: readonly string[] = [
  'Problem Statement & Motivation',
  'Architecture & Tech Stack',
  'Local Setup & Run Instructions',
  'Screenshots / Demo Output & Learnings',
];

export const DEFAULT_SHOWCASE_TIP =
  'Include clean setup steps, sample output screenshots, and a brief reflection on challenges solved.';

export function toRepoSlug(title: string, fallback = 'student-portfolio-project'): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return slug || fallback;
}
