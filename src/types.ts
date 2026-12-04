export type NavTab =
  | 'dashboard'
  | 'discover'
  | 'roadmap'
  | 'skills'
  | 'projects'
  | 'opportunities'
  | 'prep'
  | 'agent'
  | 'profile';

export type SkillCategory = 'technical' | 'non-technical';

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  proficiency: number; // 1 to 5
}

export interface StudentProfile {
  name: string;
  educationLevel: string;
  academicYear: string;
  branch: string;
  favoriteSubjects: string[];
  interests: string[];
  skills: SkillItem[];
  strengths: string[];
  careerInterests: string[];
  targetCareer: string;
  hoursPerDay: number;
  avatarUrl?: string;
}

export interface CareerRecommendation {
  id: string;
  title: string;
  matchScore: number;
  whyItMatches: string;
  profileEvidence?: string[];
  requiredSkills: string[];
  educationalRequirements: string;
  potentialProjects: string[];
  futureProgression: string[];
  missingSkills: string[];
}

export type RoadmapPhase =
  | 'Foundation'
  | 'Core skills'
  | 'Advanced skills'
  | 'Practical projects'
  | 'Portfolio development'
  | 'Career preparation';

export interface RoadmapTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface RoadmapResource {
  title: string;
  type: string;
  description: string;
}

export interface RoadmapMilestone {
  id: string;
  phase: RoadmapPhase;
  title: string;
  description: string;
  whyThisStage?: string;
  estimatedDuration: string;
  tasks: RoadmapTask[];
  resources: RoadmapResource[];
}

export type SkillStatus = 'existing' | 'developing' | 'missing';
export type PriorityLevel = 'High' | 'Medium' | 'Low';

export interface SkillGapItem {
  id: string;
  skill: string;
  status: SkillStatus;
  currentLevel: number; // 0 to 5
  targetLevel: number; // 1 to 5
  priority: PriorityLevel;
  priorityReasoning?: string;
  learningActivities: string[];
  practiceProject: string;
}

export interface SkillGapAnalysis {
  targetCareer: string;
  analyzedAt: string;
  summary: string;
  items: SkillGapItem[];
}

export type ProjectDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface ProjectGithubGuide {
  repoName: string;
  readmeSections: string[];
  showcaseTip: string;
}

export interface ProjectIdea {
  id: string;
  title: string;
  difficulty: ProjectDifficulty;
  problemSolved: string;
  proposedSolution: string;
  technologies: string[];
  features: string[];
  milestones: string[];
  learningOutcomes: string[];
  portfolioValue: string;
  githubGuide?: ProjectGithubGuide;
  saved: boolean;
}

export type OpportunityCategory =
  | 'Hackathon'
  | 'Coding Competition'
  | 'Internship'
  | 'Scholarship'
  | 'Workshop'
  | 'Buildathon';

export type ApplicationStatus =
  | 'Not Applied'
  | 'Interested'
  | 'Preparing'
  | 'Applied';

export interface Opportunity {
  id: string;
  name: string;
  category: OpportunityCategory;
  description: string;
  eligibility: string;
  requiredSkills: string[];
  deadline: string | null;
  applicationUrl: string | null;
  isSampleData: boolean;
  sourceNote: string;
}

export interface OpportunityTracking {
  bookmarkedIds: string[];
  statusById: Record<string, ApplicationStatus>;
  notesById?: Record<string, string>;
  reminderById?: Record<string, string>;
  customOpportunities?: Opportunity[];
}

export interface WeeklyTask {
  id: string;
  day: string;
  taskName: string;
  description: string;
  estimatedMinutes: number;
  priority: PriorityLevel;
  completed: boolean;
}

export interface AgentRecommendedAction {
  label: string;
  targetTab: NavTab;
  focusSkill?: string;
}

export interface AgentSuggestedMilestone {
  phase: RoadmapPhase;
  title: string;
  description: string;
  estimatedDuration: string;
  tasks: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  whyUseful?: string;
  suggestedNextAction?: string;
  groundedFactsUsed?: string[];
  recommendedAction?: AgentRecommendedAction;
  suggestedWeeklyPlan?: WeeklyTask[];
  weeklyPlanApplied?: boolean;
  suggestedMilestone?: AgentSuggestedMilestone;
  milestoneApplied?: boolean;
}

export interface ActivityLog {
  id: string;
  text: string;
  category: 'roadmap' | 'skill' | 'project' | 'opportunity' | 'prep' | 'agent' | 'profile';
  timestamp: string;
}

export interface NextBestMove {
  headline: string;
  rationale: string;
  actionLabel: string;
  targetTab: NavTab;
  estimatedTime: string;
  generatedAt: string;
}

export interface InterviewPrepItem {
  question: string;
  category: 'Technical' | 'Behavioral' | 'Project';
  whyAsked: string;
  answerFramework: string;
}

export interface CareerPrepKit {
  targetCareer: string;
  generatedAt: string;
  resumeHeadline: string;
  resumeSummary: string;
  resumeBullets: string[];
  resumeImprovements: string[];
  linkedinHeadline: string;
  linkedinAbout: string;
  interviewQuestions: InterviewPrepItem[];
}

export interface PathPilotState {
  profile: StudentProfile | null;
  isDemoProfile: boolean;
  careerDiscoveryOverview?: string | null;
  careerRecommendations: CareerRecommendation[];
  roadmap: RoadmapMilestone[];
  roadmapRationale?: string | null;
  roadmapCareer: string | null;
  roadmapSkillSnapshot?: string | null;
  skillGap: SkillGapAnalysis | null;
  projects: ProjectIdea[];
  opportunityTracking: OpportunityTracking;
  weeklyPlan: WeeklyTask[];
  careerPrep?: CareerPrepKit | null;
  chatMessages: ChatMessage[];
  activities: ActivityLog[];
  nextBestMove: NextBestMove | null;
}
