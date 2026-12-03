import { SAMPLE_OPPORTUNITIES } from '../data/demoData';
import type {
  Opportunity,
  PathPilotState,
  ProjectIdea,
  RoadmapMilestone,
  RoadmapPhase,
  SkillGapAnalysis,
  StudentProfile,
  WeeklyTask,
} from '../types';
import { INPUT_LIMITS } from './inputSecurity';

export const ROADMAP_PHASES: RoadmapPhase[] = [
  'Foundation',
  'Core skills',
  'Advanced skills',
  'Practical projects',
  'Portfolio development',
  'Career preparation',
];

export interface RoadmapProgressResult {
  completedTasks: number;
  totalTasks: number;
  percentage: number;
  phaseStats: Array<{
    phase: RoadmapPhase;
    completed: number;
    total: number;
    percentage: number;
  }>;
}

export function calculateRoadmapProgress(milestones: RoadmapMilestone[]): RoadmapProgressResult {
  let completedTasks = 0;
  let totalTasks = 0;

  const phaseMap = new Map<RoadmapPhase, { completed: number; total: number }>();
  for (const phase of ROADMAP_PHASES) {
    phaseMap.set(phase, { completed: 0, total: 0 });
  }

  for (const ms of milestones) {
    const entry = phaseMap.get(ms.phase) ?? { completed: 0, total: 0 };
    for (const task of ms.tasks) {
      totalTasks += 1;
      entry.total += 1;
      if (task.completed) {
        completedTasks += 1;
        entry.completed += 1;
      }
    }
    phaseMap.set(ms.phase, entry);
  }

  const percentage = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
  const phaseStats = ROADMAP_PHASES.map((phase) => {
    const stats = phaseMap.get(phase) ?? { completed: 0, total: 0 };
    return {
      phase,
      completed: stats.completed,
      total: stats.total,
      percentage: stats.total === 0 ? 0 : Math.round((stats.completed / stats.total) * 100),
    };
  });

  return { completedTasks, totalTasks, percentage, phaseStats };
}

export interface SkillMetricsResult {
  completedSkillsCount: number;
  remainingSkillsCount: number;
  averageProficiency: number;
}

export function calculateSkillMetrics(
  profile: StudentProfile | null,
  skillGap: SkillGapAnalysis | null
): SkillMetricsResult {
  if (skillGap && skillGap.items.length > 0) {
    const completed = skillGap.items.filter(
      (item) => item.currentLevel >= item.targetLevel || item.status === 'existing'
    ).length;
    const remaining = Math.max(0, skillGap.items.length - completed);
    const totalLevels = skillGap.items.reduce((acc, item) => acc + item.currentLevel, 0);
    return {
      completedSkillsCount: completed,
      remainingSkillsCount: remaining,
      averageProficiency: Number((totalLevels / skillGap.items.length).toFixed(1)),
    };
  }

  if (!profile || profile.skills.length === 0) {
    return { completedSkillsCount: 0, remainingSkillsCount: 0, averageProficiency: 0 };
  }

  const strong = profile.skills.filter((s) => s.proficiency >= 3).length;
  const developing = profile.skills.filter((s) => s.proficiency < 3).length;
  const avg =
    profile.skills.reduce((acc, s) => acc + s.proficiency, 0) / profile.skills.length;

  return {
    completedSkillsCount: strong,
    remainingSkillsCount: developing,
    averageProficiency: Number(avg.toFixed(1)),
  };
}

export interface WeeklyProgressResult {
  completed: number;
  total: number;
  percentage: number;
  totalMinutes: number;
  completedMinutes: number;
}

export function calculateWeeklyProgress(weeklyPlan: WeeklyTask[]): WeeklyProgressResult {
  const total = weeklyPlan.length;
  const completed = weeklyPlan.filter((t) => t.completed).length;
  const totalMinutes = weeklyPlan.reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0);
  const completedMinutes = weeklyPlan
    .filter((t) => t.completed)
    .reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0);
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  return { completed, total, percentage, totalMinutes, completedMinutes };
}

export interface ReadinessComponent {
  id: 'profile' | 'skills' | 'roadmap' | 'momentum';
  label: string;
  score: number;
  maxScore: number;
  detail: string;
  actionTab: PathPilotState['nextBestMove'] extends infer T ? (T extends { targetTab: infer U } ? U : never) : never;
}

export interface CareerReadinessBreakdown {
  total: number;
  stageLabel: 'Strong track' | 'Building momentum' | 'Early stage';
  components: ReadinessComponent[];
  topBoostRecommendation: {
    text: string;
    pointsGainHint: string;
    targetTab: ReadinessComponent['actionTab'];
    actionLabel: string;
  };
}

export function calculateCareerReadinessBreakdown(
  profile: StudentProfile | null,
  roadmap: RoadmapMilestone[],
  skillGap: SkillGapAnalysis | null,
  projects: ProjectIdea[],
  weeklyPlan: WeeklyTask[]
): CareerReadinessBreakdown {
  if (!profile) {
    return {
      total: 0,
      stageLabel: 'Early stage',
      components: [],
      topBoostRecommendation: {
        text: 'Complete student onboarding to calculate your personalized Career Readiness breakdown.',
        pointsGainHint: '+15 pts available',
        targetTab: 'profile',
        actionLabel: 'Complete Profile',
      },
    };
  }

  // Component 1: Profile & Target Clarity (15 pts)
  const hasTarget = profile.targetCareer.trim().length > 0 ? 10 : 0;
  const skillCountPts = Math.min(5, profile.skills.length);
  const profileScore = hasTarget + skillCountPts;
  const profileDetail =
    hasTarget > 0
      ? `Target "${profile.targetCareer}" set (${hasTarget}/10) + ${profile.skills.length} skills logged (${skillCountPts}/5)`
      : `Target career not chosen yet (0/10) + ${profile.skills.length} skills logged (${skillCountPts}/5)`;

  // Component 2: Skill Readiness (35 pts)
  let skillScore = 0;
  let skillDetail = 'Log initial skills to start measuring skill readiness';
  if (skillGap && skillGap.items.length > 0) {
    const ratioSum = skillGap.items.reduce((acc, item) => {
      const ratio = Math.min(1, item.currentLevel / Math.max(1, item.targetLevel));
      return acc + ratio;
    }, 0);
    skillScore = Math.round((ratioSum / skillGap.items.length) * 35);
    const readyCount = skillGap.items.filter((i) => i.currentLevel >= i.targetLevel).length;
    skillDetail = `${readyCount}/${skillGap.items.length} benchmarked skills meet target level`;
  } else if (profile.skills.length > 0) {
    const avgRatio =
      profile.skills.reduce((acc, s) => acc + s.proficiency / 5, 0) / profile.skills.length;
    skillScore = Math.round(avgRatio * 20);
    skillDetail = `Baseline from ${profile.skills.length} profile skills (capped at 20/35 until Skill Gap Analysis runs)`;
  }

  // Component 3: Roadmap Execution (30 pts)
  const roadmapProgress = calculateRoadmapProgress(roadmap);
  const roadmapScore = Math.round((roadmapProgress.percentage / 100) * 30);
  const roadmapDetail =
    roadmapProgress.totalTasks > 0
      ? `${roadmapProgress.completedTasks}/${roadmapProgress.totalTasks} roadmap tasks completed (${roadmapProgress.percentage}%)`
      : 'No career roadmap generated yet';

  // Component 4: Portfolio & Weekly Momentum (20 pts)
  const savedCount = projects.filter((p) => p.saved).length;
  const projectScore = Math.min(10, savedCount * 5);
  const weeklyProgress = calculateWeeklyProgress(weeklyPlan);
  const weeklyScore = Math.round((weeklyProgress.percentage / 100) * 10);
  const momentumScore = projectScore + weeklyScore;
  const momentumDetail = `${savedCount} saved project${savedCount === 1 ? '' : 's'} (${projectScore}/10) + ${weeklyProgress.completed}/${weeklyProgress.total} weekly tasks (${weeklyScore}/10)`;

  const total = Math.min(100, Math.max(0, profileScore + skillScore + roadmapScore + momentumScore));
  const stageLabel: CareerReadinessBreakdown['stageLabel'] =
    total >= 70 ? 'Strong track' : total >= 40 ? 'Building momentum' : 'Early stage';

  const components: ReadinessComponent[] = [
    {
      id: 'profile',
      label: 'Profile & Target Clarity',
      score: profileScore,
      maxScore: 15,
      detail: profileDetail,
      actionTab: hasTarget > 0 ? 'profile' : 'discover',
    },
    {
      id: 'skills',
      label: 'Target Skill Readiness',
      score: skillScore,
      maxScore: 35,
      detail: skillDetail,
      actionTab: 'skills',
    },
    {
      id: 'roadmap',
      label: 'Roadmap Execution',
      score: roadmapScore,
      maxScore: 30,
      detail: roadmapDetail,
      actionTab: 'roadmap',
    },
    {
      id: 'momentum',
      label: 'Portfolio & Weekly Momentum',
      score: momentumScore,
      maxScore: 20,
      detail: momentumDetail,
      actionTab: savedCount === 0 ? 'projects' : 'dashboard',
    },
  ];

  let topBoostRecommendation: CareerReadinessBreakdown['topBoostRecommendation'];
  if (!profile.targetCareer.trim()) {
    topBoostRecommendation = {
      text: 'Choose a target career in Discover Careers to unlock +10 clarity points and personalized roadmaps.',
      pointsGainHint: '+10 pts',
      targetTab: 'discover',
      actionLabel: 'Discover Careers',
    };
  } else if (!skillGap) {
    topBoostRecommendation = {
      text: `Run AI Skill Gap Analysis for ${profile.targetCareer} to remove the 20-pt baseline cap and pinpoint high-leverage gaps.`,
      pointsGainHint: 'Up to +15 pts',
      targetTab: 'skills',
      actionLabel: 'Analyze Skill Gaps',
    };
  } else if (roadmap.length === 0) {
    topBoostRecommendation = {
      text: `Generate your 6-phase roadmap for ${profile.targetCareer} and check off initial Foundation tasks.`,
      pointsGainHint: 'Up to +30 pts',
      targetTab: 'roadmap',
      actionLabel: 'Build Roadmap',
    };
  } else if (savedCount < 2) {
    topBoostRecommendation = {
      text: 'Save hands-on portfolio projects in Project Studio to demonstrate proof of work.',
      pointsGainHint: `+${10 - projectScore} pts`,
      targetTab: 'projects',
      actionLabel: 'Open Project Studio',
    };
  } else if (roadmapProgress.percentage < 100) {
    topBoostRecommendation = {
      text: `Complete remaining roadmap tasks (${roadmapProgress.totalTasks - roadmapProgress.completedTasks} left) to raise execution score.`,
      pointsGainHint: `+${30 - roadmapScore} pts left`,
      targetTab: 'roadmap',
      actionLabel: 'Continue Roadmap',
    };
  } else {
    topBoostRecommendation = {
      text: 'Polish your resume, LinkedIn, and interview answers in Career Prep.',
      pointsGainHint: 'Career Prep',
      targetTab: 'prep',
      actionLabel: 'Open Career Prep',
    };
  }

  return { total, stageLabel, components, topBoostRecommendation };
}

export function calculateCareerReadiness(
  profile: StudentProfile | null,
  roadmap: RoadmapMilestone[],
  skillGap: SkillGapAnalysis | null,
  projects: ProjectIdea[],
  weeklyPlan: WeeklyTask[]
): number {
  return calculateCareerReadinessBreakdown(profile, roadmap, skillGap, projects, weeklyPlan).total;
}

export function computeSkillSnapshotSignature(skills: StudentProfile['skills']): string {
  return [...skills]
    .map((s) => `${s.name.trim().toLowerCase()}:${s.proficiency}`)
    .sort()
    .join('|');
}

export function computeLocalNextBestMove(state: PathPilotState): {
  headline: string;
  rationale: string;
  actionLabel: string;
  targetTab: ReadinessComponent['actionTab'];
  estimatedTime: string;
} {
  const profile = state.profile;
  if (!profile) {
    return {
      headline: 'Complete your student profile to unlock Career OS',
      rationale: 'Your academic background, strengths, and daily study time personalize every recommendation.',
      actionLabel: 'Start Onboarding',
      targetTab: 'profile',
      estimatedTime: '3 mins',
    };
  }

  const roadmapProgress = calculateRoadmapProgress(state.roadmap);
  const savedProjects = state.projects.filter((p) => p.saved);
  const topMissing = state.skillGap?.items
    .filter((i) => i.currentLevel < i.targetLevel)
    .sort((a, b) => (a.priority === 'High' ? -1 : b.priority === 'High' ? 1 : 0))[0];

  if (!profile.targetCareer.trim() || state.careerRecommendations.length === 0) {
    return {
      headline: `Evaluate top-fit career options for ${profile.name}`,
      rationale: `With ${profile.skills.length} logged skills and ${profile.hoursPerDay} hr(s)/day in ${profile.academicYear} (${profile.branch}), AI Career Discovery will match your subjects (${profile.favoriteSubjects.slice(0, 2).join(', ')}) to concrete career tracks.`,
      actionLabel: 'Discover Careers with AI',
      targetTab: 'discover',
      estimatedTime: '15 mins',
    };
  }

  if (state.roadmap.length === 0) {
    return {
      headline: `Build a 6-phase roadmap for ${profile.targetCareer}`,
      rationale: `You selected ${profile.targetCareer} with ${profile.hoursPerDay} hr(s)/day available, but haven't generated your structured milestones yet. Creating a roadmap aligns your ${profile.skills.length} current skills into sequential weekly steps.`,
      actionLabel: 'Generate Personalized Roadmap',
      targetTab: 'roadmap',
      estimatedTime: '20 mins',
    };
  }

  if (!state.skillGap) {
    return {
      headline: `Benchmark skill gaps for ${profile.targetCareer}`,
      rationale: `Your roadmap is ${roadmapProgress.percentage}% complete (${roadmapProgress.completedTasks}/${roadmapProgress.totalTasks} tasks). Analyzing your ${profile.skills.length} skills against ${profile.targetCareer} expectations unlocks targeted practice projects.`,
      actionLabel: 'Run Skill Gap Analysis',
      targetTab: 'skills',
      estimatedTime: '15 mins',
    };
  }

  if (savedProjects.length === 0) {
    return {
      headline: topMissing
        ? `Build a portfolio project practicing ${topMissing.skill}`
        : `Design your first portfolio project for ${profile.targetCareer}`,
      rationale: `${topMissing ? `${topMissing.skill} is currently ${topMissing.currentLevel}/${topMissing.targetLevel} (${topMissing.priority} priority) and ` : ''}You have 0 saved projects so far. Building a scoped project at ${profile.hoursPerDay} hr(s)/day creates GitHub proof of work.`,
      actionLabel: 'Open Project Studio',
      targetTab: 'projects',
      estimatedTime: `${Math.round(profile.hoursPerDay * 60)} mins`,
    };
  }

  if (!state.careerPrep) {
    return {
      headline: 'Prepare your resume, LinkedIn, and interview answers',
      rationale: `You have ${savedProjects.length} saved project(s) and ${roadmapProgress.completedTasks} completed roadmap tasks. Translate that real progress into recruiter-ready resume bullets and role-specific interview prep.`,
      actionLabel: 'Open Career Prep',
      targetTab: 'prep',
      estimatedTime: '20 mins',
    };
  }

  return {
    headline: `Keep executing your ${profile.targetCareer} roadmap & applications`,
    rationale: `Your roadmap is at ${roadmapProgress.percentage}% (${roadmapProgress.completedTasks}/${roadmapProgress.totalTasks} tasks) with ${savedProjects.length} saved project(s). Focus ${profile.hoursPerDay} hr(s) today on your next pending task or matched opportunity.`,
    actionLabel: 'Continue Roadmap',
    targetTab: 'roadmap',
    estimatedTime: `${Math.round(profile.hoursPerDay * 60)} mins`,
  };
}

export interface OpportunityMatchResult {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
}

export function scoreOpportunityMatch(
  opportunity: Opportunity,
  profile: StudentProfile | null
): OpportunityMatchResult {
  if (!profile) {
    return {
      matchScore: 0,
      matchedSkills: [],
      missingSkills: opportunity.requiredSkills,
    };
  }

  const studentSkillTokens = profile.skills.map((s) => s.name.toLowerCase());
  const interestTokens = [
    ...profile.interests,
    ...profile.careerInterests,
    profile.targetCareer,
    profile.branch,
  ]
    .join(' ')
    .toLowerCase();

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const req of opportunity.requiredSkills) {
    const reqLower = req.toLowerCase();
    const hasMatch = studentSkillTokens.some(
      (sk) => sk.includes(reqLower) || reqLower.includes(sk)
    );
    if (hasMatch) {
      matchedSkills.push(req);
    } else {
      missingSkills.push(req);
    }
  }

  const skillRatio =
    opportunity.requiredSkills.length === 0
      ? 0.5
      : matchedSkills.length / opportunity.requiredSkills.length;

  const textBlob = `${opportunity.name} ${opportunity.description} ${opportunity.category}`.toLowerCase();
  let interestBonus = 0;
  const keywords = ['ai', 'ml', 'machine learning', 'python', 'software', 'build', 'code', 'data', 'student', 'beginner'];
  for (const kw of keywords) {
    if (textBlob.includes(kw) && interestTokens.includes(kw)) {
      interestBonus += 6;
    }
  }
  interestBonus = Math.min(25, interestBonus);

  const baseScore = 40 + Math.round(skillRatio * 35) + interestBonus;
  return {
    matchScore: Math.min(98, Math.max(35, baseScore)),
    matchedSkills,
    missingSkills,
  };
}

export interface OnboardingDraft {
  name: string;
  educationLevel: string;
  academicYear: string;
  branch: string;
  favoriteSubjects: string[];
  interests: string[];
  skills: StudentProfile['skills'];
  strengths: string[];
  careerInterests: string[];
  targetCareer: string;
  hoursPerDay: number;
}

export function validateOnboardingStep(
  step: number,
  draft: OnboardingDraft
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (step === 1) {
    const trimmedName = draft.name.trim();
    if (!trimmedName) {
      errors.name = 'Please enter your full name or preferred name.';
    } else if (trimmedName.length > INPUT_LIMITS.NAME_MAX) {
      errors.name = `Name must be ${INPUT_LIMITS.NAME_MAX} characters or fewer.`;
    }
    if (!draft.educationLevel.trim()) {
      errors.educationLevel = 'Select your current education level.';
    }
    if (!draft.academicYear.trim()) {
      errors.academicYear = 'Select your academic year.';
    }
    const trimmedBranch = draft.branch.trim();
    if (!trimmedBranch) {
      errors.branch = 'Specify your branch, stream, or major.';
    } else if (trimmedBranch.length > INPUT_LIMITS.BRANCH_MAX) {
      errors.branch = `Branch/stream must be ${INPUT_LIMITS.BRANCH_MAX} characters or fewer.`;
    }
  }

  if (step === 2) {
    if (draft.favoriteSubjects.length === 0) {
      errors.favoriteSubjects = 'Select or add at least one favorite subject.';
    }
    if (draft.interests.length === 0) {
      errors.interests = 'Select or add at least one interest.';
    }
    if (draft.strengths.length === 0) {
      errors.strengths = 'Select or add at least one personal strength.';
    }
  }

  if (step === 3) {
    if (draft.skills.length === 0) {
      errors.skills = 'Add at least one technical or non-technical skill.';
    }
    if (draft.careerInterests.length === 0 && !draft.targetCareer.trim()) {
      errors.careerInterests = 'Choose at least one career interest or enter a preferred role.';
    } else if (draft.targetCareer.trim().length > INPUT_LIMITS.CAREER_MAX) {
      errors.careerInterests = `Target career must be ${INPUT_LIMITS.CAREER_MAX} characters or fewer.`;
    }
    if (!Number.isFinite(draft.hoursPerDay) || draft.hoursPerDay < 0.5 || draft.hoursPerDay > 12) {
      errors.hoursPerDay = 'Daily learning availability must be between 0.5 and 12 hours.';
    }
  }

  return errors;
}

export function buildContextSummaryPayload(state: PathPilotState) {
  const roadmapProgress = calculateRoadmapProgress(state.roadmap);
  const weeklyProgress = calculateWeeklyProgress(state.weeklyPlan);
  const readinessBreakdown = calculateCareerReadinessBreakdown(
    state.profile,
    state.roadmap,
    state.skillGap,
    state.projects,
    state.weeklyPlan
  );

  const completedTaskTitles = state.roadmap.flatMap((m) =>
    m.tasks.filter((t) => t.completed).map((t) => t.title)
  );

  const allOpportunities = [
    ...SAMPLE_OPPORTUNITIES,
    ...(state.opportunityTracking.customOpportunities ?? []),
  ];

  const trackedIds = new Set<string>([
    ...state.opportunityTracking.bookmarkedIds,
    ...Object.keys(state.opportunityTracking.reminderById ?? {}),
    ...Object.entries(state.opportunityTracking.statusById)
      .filter(([, status]) => status !== 'Not Applied')
      .map(([id]) => id),
  ]);

  const bookmarkedOpportunities = Array.from(trackedIds)
    .map((id) => {
      const opp = allOpportunities.find((o) => o.id === id);
      if (!opp) return null;
      return {
        name: opp.name,
        category: opp.category,
        status: state.opportunityTracking.statusById[id] || 'Not Applied',
        reminderDate: state.opportunityTracking.reminderById?.[id] || null,
        note: state.opportunityTracking.notesById?.[id] || '',
        isSampleData: opp.isSampleData,
      };
    })
    .filter((o): o is NonNullable<typeof o> => o !== null);

  return {
    profile: state.profile,
    readinessBreakdown: {
      total: readinessBreakdown.total,
      stageLabel: readinessBreakdown.stageLabel,
      components: readinessBreakdown.components.map((c) => ({
        label: c.label,
        score: c.score,
        maxScore: c.maxScore,
      })),
    },
    careerRecommendationsSummary: state.careerRecommendations.map((c) => ({
      title: c.title,
      matchScore: c.matchScore,
      missingSkills: c.missingSkills,
    })),
    completedTaskTitles,
    roadmapSummary:
      state.roadmap.length > 0
        ? {
            targetCareer: state.roadmapCareer,
            completedTasks: roadmapProgress.completedTasks,
            totalTasks: roadmapProgress.totalTasks,
            percentage: roadmapProgress.percentage,
            completedByPhase: roadmapProgress.phaseStats.map((p) => ({
              phase: p.phase,
              completed: p.completed,
              total: p.total,
            })),
            incompleteMilestones: state.roadmap
              .filter((m) => m.tasks.some((t) => !t.completed))
              .slice(0, 4)
              .map((m) => ({
                phase: m.phase,
                title: m.title,
                remainingTasks: m.tasks.filter((t) => !t.completed).map((t) => t.title),
              })),
          }
        : null,
    skillGapSummary: state.skillGap
      ? {
          targetCareer: state.skillGap.targetCareer,
          summary: state.skillGap.summary,
          readySkills: state.skillGap.items
            .filter((i) => i.currentLevel >= i.targetLevel)
            .map((i) => i.skill),
          missingOrDeveloping: state.skillGap.items
            .filter((i) => i.currentLevel < i.targetLevel)
            .map((i) => ({
              skill: i.skill,
              currentLevel: i.currentLevel,
              targetLevel: i.targetLevel,
              priority: i.priority,
            })),
        }
      : null,
    weeklySummary:
      state.weeklyPlan.length > 0
        ? {
            completed: weeklyProgress.completed,
            total: weeklyProgress.total,
            completedTasks: state.weeklyPlan
              .filter((t) => t.completed)
              .map((t) => `${t.day}: ${t.taskName}`),
            pendingTasks: state.weeklyPlan
              .filter((t) => !t.completed)
              .map((t) => `${t.day}: ${t.taskName} (${t.estimatedMinutes}m)`),
          }
        : null,
    savedProjects: state.projects
      .filter((p) => p.saved)
      .map((p) => ({
        title: p.title,
        difficulty: p.difficulty,
        technologies: p.technologies,
        portfolioValue: p.portfolioValue,
      })),
    bookmarkedOpportunities,
    hasCareerPrep: Boolean(state.careerPrep),
    recentActivities: state.activities.slice(0, 5).map((a) => a.text),
  };
}
