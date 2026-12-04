import type {
  AgentRecommendedAction,
  AgentSuggestedMilestone,
  CareerPrepKit,
  CareerRecommendation,
  InterviewPrepItem,
  NavTab,
  PriorityLevel,
  ProjectDifficulty,
  ProjectGithubGuide,
  ProjectIdea,
  RoadmapMilestone,
  RoadmapPhase,
  SkillGapItem,
  SkillItem,
  SkillStatus,
  WeeklyTask,
} from '../types.ts';
import {
  DEFAULT_README_SECTIONS,
  DEFAULT_SHOWCASE_TIP,
  toRepoSlug,
  VALID_PHASES,
  VALID_PRIORITIES,
  VALID_SKILL_STATUSES,
  VALID_TABS,
} from './constants.ts';
import { sanitizeText } from './inputSecurity.ts';

const MAX_AI_TEXT_LENGTH = 4000;
const MAX_AI_LIST_ITEMS = 12;

let idSequence = 0;
function nextUniqueStamp(): string {
  idSequence = (idSequence + 1) % 100_000;
  return `${Date.now()}-${idSequence}`;
}

function asNonEmptyString(val: unknown, fallback = '', maxLen = MAX_AI_TEXT_LENGTH): string {
  const cleaned = sanitizeText(val, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

function asStringArray(val: unknown, maxItems = MAX_AI_LIST_ITEMS, maxLen = 300): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => sanitizeText(item, maxLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

export function validateNextMoveResponse(raw: unknown) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('AI returned an invalid next-move object.');
  }
  const obj = raw as Record<string, unknown>;
  const headline = asNonEmptyString(obj.headline, '', 240);
  const rationale = asNonEmptyString(obj.rationale, '', 1200);
  if (!headline || !rationale) {
    throw new Error('AI next-move response was missing headline or rationale.');
  }
  const rawTab = asNonEmptyString(obj.targetTab, 'discover', 30) as NavTab;
  return {
    headline,
    rationale,
    actionLabel: asNonEmptyString(obj.actionLabel, 'Open Module', 80),
    targetTab: VALID_TABS.has(rawTab) ? rawTab : ('discover' as NavTab),
    estimatedTime: asNonEmptyString(obj.estimatedTime, '30–45 mins', 60),
  };
}

export function validateCareerRecommendationsResponse(raw: unknown): {
  analysisOverview: string;
  recommendations: CareerRecommendation[];
} {
  if (!raw || typeof raw !== 'object') {
    throw new Error('AI returned an invalid career discovery payload.');
  }
  const obj = raw as Record<string, unknown>;
  const rawRecs = Array.isArray(obj.recommendations) ? obj.recommendations : [];
  if (rawRecs.length === 0) {
    throw new Error('AI returned zero career recommendations.');
  }

  const recommendations: CareerRecommendation[] = rawRecs
    .slice(0, 3)
    .map((entry, idx) => {
      const rec = (entry ?? {}) as Record<string, unknown>;
      const title = asNonEmptyString(rec.title);
      const whyItMatches = asNonEmptyString(rec.whyItMatches);
      if (!title || !whyItMatches) {
        throw new Error(`Career recommendation #${idx + 1} was incomplete.`);
      }
      const rawScore = Number(rec.matchScore);
      const matchScore = Number.isFinite(rawScore)
        ? Math.max(50, Math.min(99, Math.round(rawScore)))
        : 80;

      return {
        id: `career-${idx + 1}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        title,
        matchScore,
        whyItMatches,
        profileEvidence: asStringArray(rec.profileEvidence),
        requiredSkills: asStringArray(rec.requiredSkills),
        educationalRequirements: asNonEmptyString(
          rec.educationalRequirements,
          'Relevant undergraduate coursework and applied portfolio work.'
        ),
        potentialProjects: asStringArray(rec.potentialProjects),
        futureProgression: asStringArray(rec.futureProgression),
        missingSkills: asStringArray(rec.missingSkills),
      };
    });

  return {
    analysisOverview: asNonEmptyString(
      obj.analysisOverview,
      'Recommendations ranked by aligning your academic background, strengths, and existing skills.'
    ),
    recommendations,
  };
}

export function validateRoadmapResponse(
  raw: unknown,
  completedTaskTitles: string[] = []
): {
  roadmapRationale: string;
  milestones: RoadmapMilestone[];
} {
  if (!raw || typeof raw !== 'object') {
    throw new Error('AI returned an invalid roadmap payload.');
  }
  const obj = raw as Record<string, unknown>;
  const rawMilestones = Array.isArray(obj.milestones) ? obj.milestones : [];
  if (rawMilestones.length === 0) {
    throw new Error('AI returned an empty roadmap.');
  }

  const completedSet = new Set(
    completedTaskTitles.map((t) => t.trim().toLowerCase())
  );
  const stamp = nextUniqueStamp();

  const milestones: RoadmapMilestone[] = rawMilestones.map((entry, mIdx) => {
    const m = (entry ?? {}) as Record<string, unknown>;
    const title = asNonEmptyString(m.title);
    const description = asNonEmptyString(m.description);
    if (!title || !description) {
      throw new Error(`Roadmap milestone #${mIdx + 1} is missing title or description.`);
    }
    const rawPhase = asNonEmptyString(m.phase, 'Foundation') as RoadmapPhase;
    const parsedTasks = asStringArray(m.tasks);
    const rawTasks =
      parsedTasks.length > 0
        ? parsedTasks
        : [`Complete core study and hands-on exercises for ${title}`];

    const rawResources = Array.isArray(m.resources) ? m.resources : [];
    const resources = rawResources
      .map((r) => {
        const ro = (r ?? {}) as Record<string, unknown>;
        const rTitle = asNonEmptyString(ro.title);
        if (!rTitle) return null;
        return {
          title: rTitle,
          type: asNonEmptyString(ro.type, 'Guide'),
          description: asNonEmptyString(ro.description),
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    return {
      id: `ms-${stamp}-${mIdx}`,
      phase: VALID_PHASES.has(rawPhase) ? rawPhase : 'Foundation',
      title,
      description,
      whyThisStage: asNonEmptyString(m.whyThisStage),
      estimatedDuration: asNonEmptyString(m.estimatedDuration, '2–3 weeks'),
      tasks: rawTasks.map((t, tIdx) => ({
        id: `task-${mIdx}-${tIdx}-${stamp}`,
        title: t,
        completed: completedSet.has(t.toLowerCase()),
      })),
      resources,
    };
  });

  return {
    roadmapRationale: asNonEmptyString(
      obj.roadmapRationale,
      'Sequenced from foundational concepts to portfolio-ready projects based on your current skill profile and daily availability.'
    ),
    milestones,
  };
}

export function validateSkillGapResponse(
  raw: unknown,
  profileSkills: SkillItem[] = []
): {
  summary: string;
  items: SkillGapItem[];
} {
  if (!raw || typeof raw !== 'object') {
    throw new Error('AI returned an invalid skill-gap analysis payload.');
  }
  const obj = raw as Record<string, unknown>;
  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  if (rawItems.length === 0) {
    throw new Error('AI returned an empty skill-gap list.');
  }

  const profileMap = new Map<string, number>();
  for (const sk of profileSkills) {
    profileMap.set(sk.name.trim().toLowerCase(), sk.proficiency);
  }

  const items: SkillGapItem[] = rawItems.map((entry, idx) => {
    const it = (entry ?? {}) as Record<string, unknown>;
    const skill = asNonEmptyString(it.skill);
    if (!skill) {
      throw new Error(`Skill-gap entry #${idx + 1} is missing a skill name.`);
    }

    const profileProf = profileMap.get(skill.toLowerCase());
    const rawCurrent = Number(it.currentLevel);
    const currentLevel =
      typeof profileProf === 'number'
        ? profileProf
        : Number.isFinite(rawCurrent)
          ? Math.max(0, Math.min(5, Math.round(rawCurrent)))
          : 0;

    const rawTarget = Number(it.targetLevel);
    const targetLevel = Number.isFinite(rawTarget)
      ? Math.max(1, Math.min(5, Math.round(rawTarget)))
      : 4;

    const rawStatus = asNonEmptyString(it.status) as SkillStatus;
    const derivedStatus: SkillStatus =
      currentLevel >= targetLevel
        ? 'existing'
        : currentLevel > 0
          ? 'developing'
          : 'missing';
    const status = VALID_SKILL_STATUSES.has(rawStatus)
      ? typeof profileProf === 'number'
        ? derivedStatus
        : rawStatus
      : derivedStatus;

    const rawPriority = asNonEmptyString(it.priority, 'Medium') as PriorityLevel;

    return {
      id: `sg-${idx}-${skill.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      skill,
      status,
      currentLevel,
      targetLevel,
      priority: VALID_PRIORITIES.has(rawPriority) ? rawPriority : 'Medium',
      priorityReasoning: asNonEmptyString(it.priorityReasoning),
      learningActivities: asStringArray(it.learningActivities),
      practiceProject: asNonEmptyString(it.practiceProject),
    };
  });

  return {
    summary: asNonEmptyString(
      obj.summary,
      'Prioritized comparison of your saved profile skills against target role expectations.'
    ),
    items,
  };
}

export function validateProjectsResponse(
  raw: unknown,
  difficulty: ProjectDifficulty
): ProjectIdea[] {
  if (!raw || typeof raw !== 'object') {
    throw new Error('AI returned an invalid project studio payload.');
  }
  const obj = raw as Record<string, unknown>;
  const rawProjects = Array.isArray(obj.projects) ? obj.projects : [];
  if (rawProjects.length === 0) {
    throw new Error('AI returned no project ideas.');
  }

  const stamp = nextUniqueStamp();
  return rawProjects.map((entry, idx) => {
    const proj = (entry ?? {}) as Record<string, unknown>;
    const title = asNonEmptyString(proj.title);
    const problemSolved = asNonEmptyString(proj.problemSolved);
    const proposedSolution = asNonEmptyString(proj.proposedSolution);
    if (!title || !problemSolved || !proposedSolution) {
      throw new Error(`Project #${idx + 1} was missing required overview fields.`);
    }

    const rawGuide =
      proj.githubGuide && typeof proj.githubGuide === 'object'
        ? (proj.githubGuide as Record<string, unknown>)
        : {};
    const slug = toRepoSlug(title);
    const parsedSections = asStringArray(rawGuide.readmeSections, 8, 120);
    const githubGuide: ProjectGithubGuide = {
      repoName: asNonEmptyString(rawGuide.repoName, slug, 80),
      readmeSections:
        parsedSections.length > 0 ? parsedSections : [...DEFAULT_README_SECTIONS],
      showcaseTip: asNonEmptyString(rawGuide.showcaseTip, DEFAULT_SHOWCASE_TIP, 300),
    };

    return {
      id: `proj-${stamp}-${idx}`,
      difficulty,
      saved: false,
      title,
      problemSolved,
      proposedSolution,
      technologies: asStringArray(proj.technologies),
      features: asStringArray(proj.features),
      milestones: asStringArray(proj.milestones),
      learningOutcomes: asStringArray(proj.learningOutcomes),
      portfolioValue: asNonEmptyString(
        proj.portfolioValue,
        'Demonstrates applied problem solving and end-to-end execution.'
      ),
      githubGuide,
    };
  });
}

export function validateWeeklyTasks(
  rawTasks: unknown,
  hoursPerDay: number,
  idPrefix = 'wk'
): WeeklyTask[] {
  if (!Array.isArray(rawTasks)) return [];
  const maxDailyMinutes = Math.max(30, Math.round((hoursPerDay || 2) * 60));
  const stamp = nextUniqueStamp();

  return rawTasks
    .slice(0, 7)
    .map((entry, idx) => {
      const t = (entry ?? {}) as Record<string, unknown>;
      const taskName = asNonEmptyString(t.taskName);
      if (!taskName) return null;
      const rawMinutes = Number(t.estimatedMinutes);
      const clampedMinutes = Number.isFinite(rawMinutes)
        ? Math.max(15, Math.min(maxDailyMinutes, Math.round(rawMinutes)))
        : Math.min(60, maxDailyMinutes);
      const rawPriority = asNonEmptyString(t.priority, 'Medium') as PriorityLevel;

      return {
        id: `${idPrefix}-${stamp}-${idx}`,
        day: asNonEmptyString(t.day, `Day ${idx + 1}`),
        taskName,
        description: asNonEmptyString(t.description),
        estimatedMinutes: clampedMinutes,
        priority: VALID_PRIORITIES.has(rawPriority) ? rawPriority : 'Medium',
        completed: false,
      };
    })
    .filter((t): t is WeeklyTask => t !== null);
}

export function validateAgentResponse(raw: unknown, hoursPerDay: number) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('AI Career Agent returned an invalid response payload.');
  }
  const obj = raw as Record<string, unknown>;
  const reply = asNonEmptyString(obj.reply);
  const whyUseful = asNonEmptyString(obj.whyUseful);
  const suggestedNextAction = asNonEmptyString(obj.suggestedNextAction);
  if (!reply || !whyUseful) {
    throw new Error('AI Career Agent response was missing answer or reasoning.');
  }

  let recommendedAction: AgentRecommendedAction | undefined;
  if (obj.recommendedAction && typeof obj.recommendedAction === 'object') {
    const act = obj.recommendedAction as Record<string, unknown>;
    const label = asNonEmptyString(act.label, '', 80);
    const rawTab = asNonEmptyString(act.targetTab, '', 30) as NavTab;
    const focusSkill = asNonEmptyString(act.focusSkill, '', 80);
    if (label && VALID_TABS.has(rawTab)) {
      recommendedAction = {
        label,
        targetTab: rawTab,
        focusSkill: focusSkill || undefined,
      };
    }
  }

  let suggestedMilestone: AgentSuggestedMilestone | undefined;
  if (obj.suggestedMilestone && typeof obj.suggestedMilestone === 'object') {
    const ms = obj.suggestedMilestone as Record<string, unknown>;
    const title = asNonEmptyString(ms.title, '', 140);
    const tasks = asStringArray(ms.tasks, 6, 160);
    if (title && tasks.length > 0) {
      const rawPhase = asNonEmptyString(ms.phase, 'Core skills', 40) as RoadmapPhase;
      suggestedMilestone = {
        phase: VALID_PHASES.has(rawPhase) ? rawPhase : 'Core skills',
        title,
        description: asNonEmptyString(
          ms.description,
          `Focused milestone recommended by AI Career Agent.`,
          400
        ),
        estimatedDuration: asNonEmptyString(ms.estimatedDuration, '1–2 weeks', 40),
        tasks,
      };
    }
  }

  return {
    reply,
    whyUseful,
    suggestedNextAction:
      suggestedNextAction || 'Review your next uncompleted milestone on the Roadmap tab.',
    groundedFactsUsed: asStringArray(obj.groundedFactsUsed),
    recommendedAction,
    weeklyPlanTasks: validateWeeklyTasks(obj.weeklyPlanTasks, hoursPerDay, 'wk-agent'),
    ...(suggestedMilestone ? { suggestedMilestone } : {}),
  };
}

export function validateCareerPrepResponse(raw: unknown, targetCareer: string): CareerPrepKit {
  if (!raw || typeof raw !== 'object') {
    throw new Error('AI returned an invalid Career Prep payload.');
  }
  const obj = raw as Record<string, unknown>;
  const resumeSummary = asNonEmptyString(obj.resumeSummary, '', 1200);
  const linkedinAbout = asNonEmptyString(obj.linkedinAbout, '', 2000);
  const resumeBullets = asStringArray(obj.resumeBullets, 8, 300);

  if (!resumeSummary || !linkedinAbout || resumeBullets.length === 0) {
    throw new Error('AI Career Prep response was incomplete.');
  }

  const rawQuestions = Array.isArray(obj.interviewQuestions) ? obj.interviewQuestions : [];
  const interviewQuestions: InterviewPrepItem[] = rawQuestions
    .slice(0, 6)
    .map((entry) => {
      const q = (entry ?? {}) as Record<string, unknown>;
      const question = asNonEmptyString(q.question, '', 300);
      const answerFramework = asNonEmptyString(q.answerFramework, '', 800);
      if (!question || !answerFramework) return null;
      const rawCat = asNonEmptyString(q.category, 'Technical', 20);
      const category: InterviewPrepItem['category'] =
        rawCat === 'Behavioral' || rawCat === 'Project' ? rawCat : 'Technical';
      return {
        question,
        category,
        whyAsked: asNonEmptyString(
          q.whyAsked,
          'Assesses problem-solving clarity and foundational understanding.'
        ),
        answerFramework,
      };
    })
    .filter((item): item is InterviewPrepItem => item !== null);

  return {
    targetCareer,
    generatedAt: new Date().toISOString(),
    resumeHeadline: asNonEmptyString(obj.resumeHeadline, `${targetCareer} Candidate`, 180),
    resumeSummary,
    resumeBullets,
    resumeImprovements: asStringArray(obj.resumeImprovements, 8, 300),
    linkedinHeadline: asNonEmptyString(obj.linkedinHeadline, `${targetCareer} Aspirant`, 220),
    linkedinAbout,
    interviewQuestions,
  };
}
