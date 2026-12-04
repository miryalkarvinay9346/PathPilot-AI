import type {
  ActivityLog,
  ApplicationStatus,
  CareerPrepKit,
  CareerRecommendation,
  ChatMessage,
  InterviewPrepItem,
  NavTab,
  NextBestMove,
  Opportunity,
  OpportunityCategory,
  PathPilotState,
  PriorityLevel,
  ProjectDifficulty,
  ProjectGithubGuide,
  ProjectIdea,
  RoadmapMilestone,
  RoadmapPhase,
  SkillGapAnalysis,
  SkillGapItem,
  SkillStatus,
  WeeklyTask,
} from '../types';
import { createDemoInitialState, createEmptyState } from '../data/demoData';
import {
  toRepoSlug,
  VALID_ACTIVITY_CATEGORIES,
  VALID_DIFFICULTIES,
  VALID_OPP_CATEGORIES,
  VALID_PHASES,
  VALID_PRIORITIES,
  VALID_SKILL_STATUSES,
  VALID_STATUSES,
  VALID_TABS,
} from './constants';
import {
  isSafeRecordKey,
  sanitizeIsoDate,
  sanitizeSafeExternalUrl,
  sanitizeStudentProfile,
  sanitizeText,
} from './inputSecurity';

export const STORAGE_KEY = 'pathpilot_ai_career_os_v1';
export const ACTIVE_TAB_KEY = 'pathpilot_ai_active_tab_v1';

export interface StorageWriteResult {
  ok: boolean;
  error?: string;
}

export interface StorageLoadResult {
  state: PathPilotState;
  warning?: string;
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function sanitizeStringArray(val: unknown, maxItems = 20, maxLen = 200): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => sanitizeText(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizeStoredRoadmap(raw: unknown): { items: RoadmapMilestone[]; repaired: boolean } {
  if (raw === undefined || raw === null) return { items: [], repaired: false };
  if (!Array.isArray(raw)) return { items: [], repaired: true };

  let repaired = false;
  const items: RoadmapMilestone[] = [];

  for (let i = 0; i < Math.min(raw.length, 20); i++) {
    const entry = raw[i];
    if (!isPlainRecord(entry)) {
      repaired = true;
      continue;
    }
    const title = sanitizeText(entry.title, 200);
    if (!title || !Array.isArray(entry.tasks)) {
      repaired = true;
      continue;
    }

    const tasks = entry.tasks
      .map((t, tIdx) => {
        if (!isPlainRecord(t)) {
          repaired = true;
          return null;
        }
        const taskTitle = sanitizeText(t.title, 200);
        if (!taskTitle) {
          repaired = true;
          return null;
        }
        return {
          id: sanitizeText(t.id, 80) || `task-restored-${i}-${tIdx}`,
          title: taskTitle,
          completed: Boolean(t.completed),
        };
      })
      .filter((t): t is NonNullable<typeof t> => t !== null);

    if (tasks.length === 0) {
      repaired = true;
      continue;
    }

    const resources = Array.isArray(entry.resources)
      ? entry.resources
          .map((r) => {
            if (!isPlainRecord(r)) return null;
            const rTitle = sanitizeText(r.title, 150);
            if (!rTitle) return null;
            return {
              title: rTitle,
              type: sanitizeText(r.type, 50) || 'Guide',
              description: sanitizeText(r.description, 400),
            };
          })
          .filter((r): r is NonNullable<typeof r> => r !== null)
      : [];

    const phase = sanitizeText(entry.phase, 40) as RoadmapPhase;
    items.push({
      id: sanitizeText(entry.id, 80) || `ms-restored-${i}`,
      phase: VALID_PHASES.has(phase) ? phase : 'Foundation',
      title,
      description: sanitizeText(entry.description, 600),
      whyThisStage: sanitizeText(entry.whyThisStage, 600) || undefined,
      estimatedDuration: sanitizeText(entry.estimatedDuration, 60) || '2 weeks',
      tasks,
      resources,
    });
  }

  return { items, repaired };
}

function sanitizeStoredSkillGap(raw: unknown): { value: SkillGapAnalysis | null; repaired: boolean } {
  if (raw === undefined || raw === null) return { value: null, repaired: false };
  if (!isPlainRecord(raw) || !Array.isArray(raw.items)) {
    return { value: null, repaired: true };
  }

  let repaired = false;
  const items: SkillGapItem[] = [];
  for (let i = 0; i < Math.min(raw.items.length, 30); i++) {
    const entry = raw.items[i];
    if (!isPlainRecord(entry)) {
      repaired = true;
      continue;
    }
    const skill = sanitizeText(entry.skill, 80);
    if (!skill) {
      repaired = true;
      continue;
    }
    const currentRaw = Number(entry.currentLevel);
    const targetRaw = Number(entry.targetLevel);
    const currentLevel = Number.isFinite(currentRaw)
      ? Math.max(0, Math.min(5, Math.round(currentRaw)))
      : 0;
    const targetLevel = Number.isFinite(targetRaw)
      ? Math.max(1, Math.min(5, Math.round(targetRaw)))
      : 4;
    const status = sanitizeText(entry.status, 20) as SkillStatus;
    const priority = sanitizeText(entry.priority, 20) as PriorityLevel;

    items.push({
      id: sanitizeText(entry.id, 80) || `sg-restored-${i}`,
      skill,
      status: VALID_SKILL_STATUSES.has(status)
        ? status
        : currentLevel >= targetLevel
          ? 'existing'
          : currentLevel > 0
            ? 'developing'
            : 'missing',
      currentLevel,
      targetLevel,
      priority: VALID_PRIORITIES.has(priority) ? priority : 'Medium',
      priorityReasoning: sanitizeText(entry.priorityReasoning, 400) || undefined,
      learningActivities: sanitizeStringArray(entry.learningActivities, 10, 300),
      practiceProject: sanitizeText(entry.practiceProject, 300),
    });
  }

  return {
    value: {
      targetCareer: sanitizeText(raw.targetCareer, 100),
      analyzedAt: sanitizeText(raw.analyzedAt, 60) || new Date().toISOString(),
      summary: sanitizeText(raw.summary, 600),
      items,
    },
    repaired,
  };
}

function sanitizeStoredProjects(raw: unknown): { items: ProjectIdea[]; repaired: boolean } {
  if (raw === undefined || raw === null) return { items: [], repaired: false };
  if (!Array.isArray(raw)) return { items: [], repaired: true };

  let repaired = false;
  const items: ProjectIdea[] = [];
  for (let i = 0; i < Math.min(raw.length, 30); i++) {
    const entry = raw[i];
    if (!isPlainRecord(entry)) {
      repaired = true;
      continue;
    }
    const title = sanitizeText(entry.title, 200);
    if (!title) {
      repaired = true;
      continue;
    }
    const diff = sanitizeText(entry.difficulty, 20) as ProjectDifficulty;
    let githubGuide: ProjectGithubGuide | undefined;
    if (isPlainRecord(entry.githubGuide)) {
      const repoName = sanitizeText(entry.githubGuide.repoName, 100);
      const readmeSections = sanitizeStringArray(entry.githubGuide.readmeSections, 10, 120);
      const showcaseTip = sanitizeText(entry.githubGuide.showcaseTip, 300);
      if (repoName || readmeSections.length > 0 || showcaseTip) {
        githubGuide = {
          repoName: repoName || toRepoSlug(title),
          readmeSections,
          showcaseTip,
        };
      }
    }

    items.push({
      id: sanitizeText(entry.id, 80) || `proj-restored-${i}`,
      title,
      difficulty: VALID_DIFFICULTIES.has(diff) ? diff : 'Beginner',
      problemSolved: sanitizeText(entry.problemSolved, 600),
      proposedSolution: sanitizeText(entry.proposedSolution, 600),
      technologies: sanitizeStringArray(entry.technologies, 12, 60),
      features: sanitizeStringArray(entry.features, 12, 200),
      milestones: sanitizeStringArray(entry.milestones, 12, 200),
      learningOutcomes: sanitizeStringArray(entry.learningOutcomes, 12, 200),
      portfolioValue: sanitizeText(entry.portfolioValue, 400),
      githubGuide,
      saved: Boolean(entry.saved),
    });
  }
  return { items, repaired };
}

function sanitizeStoredWeeklyPlan(raw: unknown): { items: WeeklyTask[]; repaired: boolean } {
  if (raw === undefined || raw === null) return { items: [], repaired: false };
  if (!Array.isArray(raw)) return { items: [], repaired: true };

  let repaired = false;
  const items: WeeklyTask[] = [];
  for (let i = 0; i < Math.min(raw.length, 7); i++) {
    const entry = raw[i];
    if (!isPlainRecord(entry)) {
      repaired = true;
      continue;
    }
    const taskName = sanitizeText(entry.taskName, 200);
    if (!taskName) {
      repaired = true;
      continue;
    }
    const mins = Number(entry.estimatedMinutes);
    const priority = sanitizeText(entry.priority, 20) as PriorityLevel;
    items.push({
      id: sanitizeText(entry.id, 80) || `wk-restored-${i}`,
      day: sanitizeText(entry.day, 30) || `Day ${i + 1}`,
      taskName,
      description: sanitizeText(entry.description, 400),
      estimatedMinutes: Number.isFinite(mins) ? Math.max(15, Math.min(720, Math.round(mins))) : 45,
      priority: VALID_PRIORITIES.has(priority) ? priority : 'Medium',
      completed: Boolean(entry.completed),
    });
  }
  return { items, repaired };
}

function sanitizeStoredRecommendations(raw: unknown): {
  items: CareerRecommendation[];
  repaired: boolean;
} {
  if (raw === undefined || raw === null) return { items: [], repaired: false };
  if (!Array.isArray(raw)) return { items: [], repaired: true };

  let repaired = false;
  const items: CareerRecommendation[] = [];
  for (let i = 0; i < Math.min(raw.length, 5); i++) {
    const entry = raw[i];
    if (!isPlainRecord(entry)) {
      repaired = true;
      continue;
    }
    const title = sanitizeText(entry.title, 120);
    if (!title) {
      repaired = true;
      continue;
    }
    const score = Number(entry.matchScore);
    items.push({
      id: sanitizeText(entry.id, 80) || `career-restored-${i}`,
      title,
      matchScore: Number.isFinite(score) ? Math.max(0, Math.min(100, Math.round(score))) : 80,
      whyItMatches: sanitizeText(entry.whyItMatches, 1200),
      profileEvidence: sanitizeStringArray(entry.profileEvidence, 8, 200),
      requiredSkills: sanitizeStringArray(entry.requiredSkills, 12, 80),
      educationalRequirements: sanitizeText(entry.educationalRequirements, 400),
      potentialProjects: sanitizeStringArray(entry.potentialProjects, 8, 200),
      futureProgression: sanitizeStringArray(entry.futureProgression, 8, 120),
      missingSkills: sanitizeStringArray(entry.missingSkills, 12, 80),
    });
  }
  return { items, repaired };
}

function sanitizeStoredChatMessages(raw: unknown): { items: ChatMessage[]; repaired: boolean } {
  if (raw === undefined || raw === null) return { items: [], repaired: false };
  if (!Array.isArray(raw)) return { items: [], repaired: true };

  let repaired = false;
  const items: ChatMessage[] = [];
  for (let i = 0; i < raw.slice(-40).length; i++) {
    const entry = raw.slice(-40)[i];
    if (!isPlainRecord(entry)) {
      repaired = true;
      continue;
    }
    if (entry.role !== 'user' && entry.role !== 'assistant') {
      repaired = true;
      continue;
    }
    const content = sanitizeText(entry.content, 4000);
    if (!content) {
      repaired = true;
      continue;
    }

    let recommendedAction: ChatMessage['recommendedAction'];
    if (isPlainRecord(entry.recommendedAction)) {
      const label = sanitizeText(entry.recommendedAction.label, 80);
      const rawTab = sanitizeText(entry.recommendedAction.targetTab, 30) as NavTab;
      if (label && VALID_TABS.has(rawTab)) {
        recommendedAction = {
          label,
          targetTab: rawTab,
          focusSkill: sanitizeText(entry.recommendedAction.focusSkill, 80) || undefined,
        };
      }
    }

    const suggestedWeeklyPlan = Array.isArray(entry.suggestedWeeklyPlan)
      ? sanitizeStoredWeeklyPlan(entry.suggestedWeeklyPlan).items
      : undefined;

    let suggestedMilestone: ChatMessage['suggestedMilestone'];
    if (isPlainRecord(entry.suggestedMilestone)) {
      const msTitle = sanitizeText(entry.suggestedMilestone.title, 140);
      const msTasks = sanitizeStringArray(entry.suggestedMilestone.tasks, 6, 160);
      if (msTitle && msTasks.length > 0) {
        const msPhase = sanitizeText(entry.suggestedMilestone.phase, 40) as RoadmapPhase;
        suggestedMilestone = {
          phase: VALID_PHASES.has(msPhase) ? msPhase : 'Core skills',
          title: msTitle,
          description: sanitizeText(entry.suggestedMilestone.description, 400),
          estimatedDuration:
            sanitizeText(entry.suggestedMilestone.estimatedDuration, 40) || '1–2 weeks',
          tasks: msTasks,
        };
      }
    }

    items.push({
      id: sanitizeText(entry.id, 80) || `msg-restored-${i}`,
      role: entry.role,
      content,
      whyUseful: sanitizeText(entry.whyUseful, 1000) || undefined,
      suggestedNextAction: sanitizeText(entry.suggestedNextAction, 500) || undefined,
      groundedFactsUsed: Array.isArray(entry.groundedFactsUsed)
        ? sanitizeStringArray(entry.groundedFactsUsed, 8, 200)
        : undefined,
      recommendedAction,
      suggestedWeeklyPlan:
        suggestedWeeklyPlan && suggestedWeeklyPlan.length > 0 ? suggestedWeeklyPlan : undefined,
      weeklyPlanApplied:
        typeof entry.weeklyPlanApplied === 'boolean' ? entry.weeklyPlanApplied : undefined,
      suggestedMilestone,
      milestoneApplied:
        typeof entry.milestoneApplied === 'boolean' ? entry.milestoneApplied : undefined,
      timestamp: sanitizeText(entry.timestamp, 60) || new Date().toISOString(),
    });
  }
  return { items, repaired };
}

function sanitizeStoredCareerPrep(raw: unknown): { value: CareerPrepKit | null; repaired: boolean } {
  if (raw === undefined || raw === null) return { value: null, repaired: false };
  if (!isPlainRecord(raw)) return { value: null, repaired: true };

  const targetCareer = sanitizeText(raw.targetCareer, 100);
  const resumeHeadline = sanitizeText(raw.resumeHeadline, 200);
  const resumeSummary = sanitizeText(raw.resumeSummary, 1000);
  const linkedinHeadline = sanitizeText(raw.linkedinHeadline, 240);
  const linkedinAbout = sanitizeText(raw.linkedinAbout, 2000);
  if (!targetCareer || !resumeSummary || !linkedinAbout) {
    return { value: null, repaired: true };
  }

  const interviewQuestions = Array.isArray(raw.interviewQuestions)
    ? raw.interviewQuestions
        .slice(0, 6)
        .map((q) => {
          if (!isPlainRecord(q)) return null;
          const question = sanitizeText(q.question, 300);
          const whyAsked = sanitizeText(q.whyAsked, 400);
          const answerFramework = sanitizeText(q.answerFramework, 800);
          if (!question || !answerFramework) return null;
          const rawCat = sanitizeText(q.category, 20);
          const category: InterviewPrepItem['category'] =
            rawCat === 'Behavioral' || rawCat === 'Project' ? rawCat : 'Technical';
          return { question, category, whyAsked, answerFramework };
        })
        .filter((q): q is InterviewPrepItem => q !== null)
    : [];

  return {
    value: {
      targetCareer,
      generatedAt: sanitizeText(raw.generatedAt, 60) || new Date().toISOString(),
      resumeHeadline: resumeHeadline || `${targetCareer} Candidate`,
      resumeSummary,
      resumeBullets: sanitizeStringArray(raw.resumeBullets, 8, 300),
      resumeImprovements: sanitizeStringArray(raw.resumeImprovements, 8, 300),
      linkedinHeadline: linkedinHeadline || `${targetCareer} Aspirant`,
      linkedinAbout,
      interviewQuestions,
    },
    repaired: false,
  };
}

function sanitizeStoredCustomOpportunities(raw: unknown): Opportunity[] {
  if (!Array.isArray(raw)) return [];
  const items: Opportunity[] = [];
  for (let i = 0; i < Math.min(raw.length, 20); i++) {
    const entry = raw[i];
    if (!isPlainRecord(entry)) continue;
    const name = sanitizeText(entry.name, 140);
    if (!name) continue;
    const rawCat = sanitizeText(entry.category, 30) as OpportunityCategory;
    items.push({
      id: sanitizeText(entry.id, 80) || `opp-custom-${i}`,
      name,
      category: VALID_OPP_CATEGORIES.has(rawCat) ? rawCat : 'Hackathon',
      description: sanitizeText(entry.description, 500),
      eligibility: sanitizeText(entry.eligibility, 200) || 'Student-verified listing',
      requiredSkills: sanitizeStringArray(entry.requiredSkills, 10, 60),
      deadline: sanitizeIsoDate(entry.deadline),
      applicationUrl: sanitizeSafeExternalUrl(entry.applicationUrl),
      isSampleData: false,
      sourceNote: sanitizeText(entry.sourceNote, 200) || 'Added and verified by student.',
    });
  }
  return items;
}

function sanitizeStoredActivities(raw: unknown): { items: ActivityLog[]; repaired: boolean } {
  if (raw === undefined || raw === null) return { items: [], repaired: false };
  if (!Array.isArray(raw)) return { items: [], repaired: true };

  let repaired = false;
  const items: ActivityLog[] = [];
  for (let i = 0; i < Math.min(raw.length, 20); i++) {
    const entry = raw[i];
    if (!isPlainRecord(entry)) {
      repaired = true;
      continue;
    }
    const text = sanitizeText(entry.text, 240);
    if (!text) {
      repaired = true;
      continue;
    }
    const category = sanitizeText(entry.category, 30) as ActivityLog['category'];
    items.push({
      id: sanitizeText(entry.id, 80) || `act-restored-${i}`,
      text,
      category: VALID_ACTIVITY_CATEGORIES.has(category) ? category : 'profile',
      timestamp: sanitizeText(entry.timestamp, 60) || new Date().toISOString(),
    });
  }
  return { items, repaired };
}

function sanitizeStoredNextBestMove(raw: unknown): {
  value: NextBestMove | null;
  repaired: boolean;
} {
  if (raw === undefined || raw === null) return { value: null, repaired: false };
  if (!isPlainRecord(raw)) return { value: null, repaired: true };
  const headline = sanitizeText(raw.headline, 300);
  const rationale = sanitizeText(raw.rationale, 1000);
  if (!headline || !rationale) return { value: null, repaired: true };
  const rawTab = sanitizeText(raw.targetTab, 30) as NavTab;
  return {
    value: {
      headline,
      rationale,
      actionLabel: sanitizeText(raw.actionLabel, 80) || 'Open Module',
      targetTab: VALID_TABS.has(rawTab) ? rawTab : 'discover',
      estimatedTime: sanitizeText(raw.estimatedTime, 60) || '30 mins',
      generatedAt: sanitizeText(raw.generatedAt, 60) || new Date().toISOString(),
    },
    repaired: false,
  };
}

export function parseStoredStateJson(raw: string | null): StorageLoadResult {
  if (raw === null) {
    return { state: createDemoInitialState() };
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isPlainRecord(parsed)) {
      return {
        state: createDemoInitialState(),
        warning: 'Saved browser progress was corrupted, so the demo profile was restored.',
      };
    }

    const sanitizedProfile = sanitizeStudentProfile(parsed.profile);
    if (!sanitizedProfile) {
      return {
        state: createDemoInitialState(),
        warning:
          'Saved browser profile data was missing or invalid, so the demo profile was restored.',
      };
    }

    const base = createEmptyState();
    const roadmap = sanitizeStoredRoadmap(parsed.roadmap);
    const skillGap = sanitizeStoredSkillGap(parsed.skillGap);
    const projects = sanitizeStoredProjects(parsed.projects);
    const weeklyPlan = sanitizeStoredWeeklyPlan(parsed.weeklyPlan);
    const careerRecs = sanitizeStoredRecommendations(parsed.careerRecommendations);
    const chatMessages = sanitizeStoredChatMessages(parsed.chatMessages);
    const activities = sanitizeStoredActivities(parsed.activities);
    const nextBestMove = sanitizeStoredNextBestMove(parsed.nextBestMove);
    const careerPrep = sanitizeStoredCareerPrep(parsed.careerPrep);

    const rawTracking = isPlainRecord(parsed.opportunityTracking)
      ? parsed.opportunityTracking
      : null;
    const bookmarkedIds =
      rawTracking && Array.isArray(rawTracking.bookmarkedIds)
        ? rawTracking.bookmarkedIds
            .filter((id): id is string => typeof id === 'string')
            .slice(0, 50)
        : [];
    const statusById: Record<string, ApplicationStatus> = {};
    if (rawTracking && isPlainRecord(rawTracking.statusById)) {
      for (const [key, val] of Object.entries(rawTracking.statusById)) {
        if (
          isSafeRecordKey(key) &&
          typeof val === 'string' &&
          VALID_STATUSES.has(val as ApplicationStatus)
        ) {
          statusById[key] = val as ApplicationStatus;
        }
      }
    }
    const notesById: Record<string, string> = {};
    if (rawTracking && isPlainRecord(rawTracking.notesById)) {
      for (const [key, val] of Object.entries(rawTracking.notesById)) {
        if (!isSafeRecordKey(key)) continue;
        const cleaned = sanitizeText(val, 240);
        if (cleaned) notesById[key] = cleaned;
      }
    }
    const reminderById: Record<string, string> = {};
    if (rawTracking && isPlainRecord(rawTracking.reminderById)) {
      for (const [key, val] of Object.entries(rawTracking.reminderById)) {
        if (!isSafeRecordKey(key)) continue;
        const cleaned = sanitizeIsoDate(val);
        if (cleaned) reminderById[key] = cleaned;
      }
    }
    const customOpportunities = sanitizeStoredCustomOpportunities(
      rawTracking?.customOpportunities
    );

    const anyRepaired =
      roadmap.repaired ||
      skillGap.repaired ||
      projects.repaired ||
      weeklyPlan.repaired ||
      careerRecs.repaired ||
      chatMessages.repaired ||
      activities.repaired ||
      nextBestMove.repaired ||
      careerPrep.repaired;

    return {
      state: {
        ...base,
        profile: sanitizedProfile,
        isDemoProfile: Boolean(parsed.isDemoProfile),
        careerDiscoveryOverview:
          typeof parsed.careerDiscoveryOverview === 'string'
            ? sanitizeText(parsed.careerDiscoveryOverview, 1200) || null
            : null,
        careerRecommendations: careerRecs.items,
        roadmap: roadmap.items,
        roadmapRationale:
          typeof parsed.roadmapRationale === 'string'
            ? sanitizeText(parsed.roadmapRationale, 1200) || null
            : null,
        roadmapCareer:
          typeof parsed.roadmapCareer === 'string'
            ? sanitizeText(parsed.roadmapCareer, 100) || null
            : null,
        roadmapSkillSnapshot:
          typeof parsed.roadmapSkillSnapshot === 'string'
            ? sanitizeText(parsed.roadmapSkillSnapshot, 500) || null
            : null,
        skillGap: skillGap.value,
        projects: projects.items,
        opportunityTracking: {
          bookmarkedIds,
          statusById,
          notesById,
          reminderById,
          customOpportunities,
        },
        weeklyPlan: weeklyPlan.items,
        careerPrep: careerPrep.value,
        chatMessages: chatMessages.items,
        activities: activities.items,
        nextBestMove: nextBestMove.value,
      },
      warning: anyRepaired
        ? 'Some corrupted progress entries in browser storage were safely cleaned up.'
        : undefined,
    };
  } catch {
    return {
      state: createDemoInitialState(),
      warning: 'Saved browser progress could not be read, so the demo profile was restored.',
    };
  }
}

export function loadPersistedStateWithStatus(): StorageLoadResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return parseStoredStateJson(raw);
  } catch {
    return {
      state: createDemoInitialState(),
      warning: 'Browser storage is unavailable, so the demo profile was loaded.',
    };
  }
}

export function loadPersistedState(): PathPilotState {
  return loadPersistedStateWithStatus().state;
}

export function savePersistedState(state: PathPilotState): StorageWriteResult {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.name === 'QuotaExceededError'
          ? 'Browser storage quota exceeded. Recent changes may not persist after refresh.'
          : 'Unable to save progress to browser storage.',
    };
  }
}

export function loadPersistedTab(): NavTab {
  try {
    const raw = window.localStorage.getItem(ACTIVE_TAB_KEY) as NavTab | null;
    return raw && VALID_TABS.has(raw) ? raw : 'dashboard';
  } catch {
    return 'dashboard';
  }
}

export function savePersistedTab(tab: NavTab): StorageWriteResult {
  try {
    window.localStorage.setItem(ACTIVE_TAB_KEY, tab);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Unable to persist active navigation tab in browser storage.',
    };
  }
}

export function clearPersistedState(): StorageWriteResult {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(ACTIVE_TAB_KEY);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Unable to clear browser storage.',
    };
  }
}
