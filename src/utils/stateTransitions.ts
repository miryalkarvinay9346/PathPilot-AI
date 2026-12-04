import type {
  ActivityLog,
  ApplicationStatus,
  CareerPrepKit,
  ChatMessage,
  Opportunity,
  PathPilotState,
  PriorityLevel,
  ProjectDifficulty,
  ProjectIdea,
  SkillGapAnalysis,
  SkillStatus,
  StudentProfile,
  WeeklyTask,
} from '../types';
import { INPUT_LIMITS, sanitizeIsoDate, sanitizeText } from './inputSecurity';

/**
 * Prepends an activity entry while keeping the recent activity log bounded to 20 entries.
 */
export function appendActivity(
  activities: ActivityLog[],
  text: string,
  category: ActivityLog['category'],
  timestamp = new Date().toISOString()
): ActivityLog[] {
  const entry: ActivityLog = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    text,
    category,
    timestamp,
  };
  return [entry, ...activities].slice(0, 20);
}

export function completeOnboardingInState(
  prev: PathPilotState,
  profile: StudentProfile
): PathPilotState {
  return {
    ...prev,
    profile,
    isDemoProfile: false,
    activities: appendActivity(
      prev.activities,
      `Created profile for ${profile.name} (${profile.branch})`,
      'profile'
    ),
  };
}

export function updateProfileInState(
  prev: PathPilotState,
  profile: StudentProfile
): PathPilotState {
  const targetChanged =
    (prev.profile?.targetCareer ?? '').trim().toLowerCase() !==
    profile.targetCareer.trim().toLowerCase();

  let syncedSkillGap = prev.skillGap;
  if (prev.skillGap && prev.skillGap.items.length > 0) {
    const profileSkillMap = new Map<string, number>();
    for (const sk of profile.skills) {
      profileSkillMap.set(sk.name.trim().toLowerCase(), sk.proficiency);
    }

    syncedSkillGap = {
      ...prev.skillGap,
      items: prev.skillGap.items.map((item) => {
        const prof = profileSkillMap.get(item.skill.trim().toLowerCase());
        const nextLevel = typeof prof === 'number' ? prof : 0;
        if (nextLevel === item.currentLevel) return item;
        const nextStatus: SkillStatus =
          nextLevel >= item.targetLevel
            ? 'existing'
            : nextLevel > 0
              ? 'developing'
              : 'missing';
        return { ...item, currentLevel: nextLevel, status: nextStatus };
      }),
    };
  }

  return {
    ...prev,
    profile,
    skillGap: syncedSkillGap,
    nextBestMove: targetChanged ? null : prev.nextBestMove,
    activities: appendActivity(
      prev.activities,
      `Updated profile & target career (${profile.targetCareer || 'Undecided'})`,
      'profile'
    ),
  };
}

export function selectTargetCareerInState(
  prev: PathPilotState,
  title: string
): PathPilotState {
  if (!prev.profile) return prev;
  const cleanTitle = sanitizeText(title, INPUT_LIMITS.CAREER_MAX);
  if (!cleanTitle) return prev;
  return {
    ...prev,
    profile: { ...prev.profile, targetCareer: cleanTitle },
    nextBestMove: null,
    activities: appendActivity(
      prev.activities,
      `Selected "${cleanTitle}" as target career`,
      'profile'
    ),
  };
}

export interface NewMilestoneInput {
  phase: PathPilotState['roadmap'][number]['phase'];
  title: string;
  description: string;
  estimatedDuration: string;
  tasks: string[];
}

export function addRoadmapMilestoneInState(
  prev: PathPilotState,
  input: NewMilestoneInput
): PathPilotState {
  const now = Date.now();
  const cleanTitle = sanitizeText(input.title, 140);
  const cleanDescription = sanitizeText(input.description, 400);
  const cleanDuration = sanitizeText(input.estimatedDuration, 40) || '1–2 weeks';
  const taskTitles = input.tasks
    .map((t) => sanitizeText(t, 160))
    .filter(Boolean)
    .slice(0, 8);
  if (!cleanTitle || taskTitles.length === 0) return prev;

  const newMilestone: PathPilotState['roadmap'][number] = {
    id: `ms-custom-${now}-${Math.random().toString(36).slice(2, 6)}`,
    phase: input.phase,
    title: cleanTitle,
    description: cleanDescription || `Custom milestone for ${input.phase}`,
    whyThisStage: 'Custom milestone added by student.',
    estimatedDuration: cleanDuration,
    tasks: taskTitles.map((t, idx) => ({
      id: `task-custom-${now}-${idx}`,
      title: t,
      completed: false,
    })),
    resources: [],
  };

  return {
    ...prev,
    roadmapCareer: prev.roadmapCareer || prev.profile?.targetCareer || null,
    roadmap: [...prev.roadmap, newMilestone],
    activities: appendActivity(
      prev.activities,
      `Created custom roadmap milestone: ${cleanTitle}`,
      'roadmap'
    ),
  };
}

export function toggleRoadmapTaskInState(
  prev: PathPilotState,
  milestoneId: string,
  taskId: string
): PathPilotState {
  let toggledTitle = '';
  let nowDone = false;

  const updatedRoadmap = prev.roadmap.map((ms) => {
    if (ms.id !== milestoneId) return ms;
    return {
      ...ms,
      tasks: ms.tasks.map((t) => {
        if (t.id !== taskId) return t;
        toggledTitle = t.title;
        nowDone = !t.completed;
        return { ...t, completed: nowDone };
      }),
    };
  });

  return {
    ...prev,
    roadmap: updatedRoadmap,
    activities: toggledTitle
      ? appendActivity(
          prev.activities,
          `${nowDone ? 'Completed' : 'Reopened'} roadmap task: ${toggledTitle}`,
          'roadmap'
        )
      : prev.activities,
  };
}

export function updateSkillGapLevelInState(
  prev: PathPilotState,
  skillGapId: string,
  newLevel: number
): PathPilotState {
  if (!prev.skillGap || !prev.profile) return prev;

  const clampedLevel = Math.max(0, Math.min(5, Math.round(newLevel)));
  let skillName = '';

  const updatedItems = prev.skillGap.items.map((item) => {
    if (item.id !== skillGapId) return item;
    skillName = item.skill;
    const nextStatus: SkillStatus =
      clampedLevel >= item.targetLevel
        ? 'existing'
        : clampedLevel > 0
          ? 'developing'
          : 'missing';
    return { ...item, currentLevel: clampedLevel, status: nextStatus };
  });

  if (!skillName) return prev;

  const existingIdx = prev.profile.skills.findIndex(
    (s) => s.name.toLowerCase() === skillName.toLowerCase()
  );
  const updatedSkills = [...prev.profile.skills];

  if (existingIdx >= 0) {
    if (clampedLevel === 0) {
      updatedSkills.splice(existingIdx, 1);
    } else {
      updatedSkills[existingIdx] = {
        ...updatedSkills[existingIdx],
        proficiency: clampedLevel,
      };
    }
  } else if (clampedLevel > 0) {
    updatedSkills.push({
      id: `sk-${Date.now()}-${skillName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: skillName,
      category: 'technical',
      proficiency: clampedLevel,
    });
  }

  const nextSkillGap: SkillGapAnalysis = {
    ...prev.skillGap,
    items: updatedItems,
  };

  return {
    ...prev,
    profile: { ...prev.profile, skills: updatedSkills },
    skillGap: nextSkillGap,
    activities: appendActivity(
      prev.activities,
      `Updated ${skillName} proficiency to ${clampedLevel}/5`,
      'skill'
    ),
  };
}

export function applyGeneratedProjectsInState(
  prev: PathPilotState,
  newProjects: ProjectIdea[],
  difficulty: ProjectDifficulty
): PathPilotState {
  return {
    ...prev,
    projects: [...newProjects, ...prev.projects.filter((p) => p.saved)],
    activities: appendActivity(
      prev.activities,
      `Generated ${newProjects.length} ${difficulty} project blueprints`,
      'project'
    ),
  };
}

export function toggleSaveProjectInState(
  prev: PathPilotState,
  projectId: string
): PathPilotState {
  let title = '';
  let savedNow = false;

  const updatedProjects = prev.projects.map((p) => {
    if (p.id !== projectId) return p;
    title = p.title;
    savedNow = !p.saved;
    return { ...p, saved: savedNow };
  });

  return {
    ...prev,
    projects: updatedProjects,
    activities: title
      ? appendActivity(
          prev.activities,
          `${savedNow ? 'Saved' : 'Removed'} project: ${title}`,
          'project'
        )
      : prev.activities,
  };
}

export function toggleOpportunityBookmarkInState(
  prev: PathPilotState,
  oppId: string
): PathPilotState {
  const exists = prev.opportunityTracking.bookmarkedIds.includes(oppId);
  const bookmarkedIds = exists
    ? prev.opportunityTracking.bookmarkedIds.filter((id) => id !== oppId)
    : [...prev.opportunityTracking.bookmarkedIds, oppId];

  return {
    ...prev,
    opportunityTracking: {
      ...prev.opportunityTracking,
      bookmarkedIds,
    },
    activities: appendActivity(
      prev.activities,
      `${exists ? 'Removed bookmark on' : 'Bookmarked'} opportunity`,
      'opportunity'
    ),
  };
}

export function updateOpportunityStatusInState(
  prev: PathPilotState,
  oppId: string,
  status: ApplicationStatus
): PathPilotState {
  return {
    ...prev,
    opportunityTracking: {
      ...prev.opportunityTracking,
      statusById: {
        ...prev.opportunityTracking.statusById,
        [oppId]: status,
      },
    },
    activities: appendActivity(
      prev.activities,
      `Updated opportunity application status to ${status}`,
      'opportunity'
    ),
  };
}

export function updateOpportunityReminderInState(
  prev: PathPilotState,
  oppId: string,
  reminderDate: string,
  note: string
): PathPilotState {
  const cleanDate = sanitizeIsoDate(reminderDate);
  const cleanNote = sanitizeText(note, INPUT_LIMITS.OPPORTUNITY_NOTE_MAX);

  const nextReminders = { ...(prev.opportunityTracking.reminderById ?? {}) };
  if (cleanDate) {
    nextReminders[oppId] = cleanDate;
  } else {
    delete nextReminders[oppId];
  }

  const nextNotes = { ...(prev.opportunityTracking.notesById ?? {}) };
  if (cleanNote) {
    nextNotes[oppId] = cleanNote;
  } else {
    delete nextNotes[oppId];
  }

  return {
    ...prev,
    opportunityTracking: {
      ...prev.opportunityTracking,
      reminderById: nextReminders,
      notesById: nextNotes,
    },
    activities: appendActivity(
      prev.activities,
      cleanDate
        ? `Set preparation reminder (${cleanDate}) for tracked opportunity`
        : 'Updated preparation note for tracked opportunity',
      'opportunity'
    ),
  };
}

export function addCustomOpportunityInState(
  prev: PathPilotState,
  opportunity: Opportunity
): PathPilotState {
  const existingCustom = prev.opportunityTracking.customOpportunities ?? [];
  return {
    ...prev,
    opportunityTracking: {
      ...prev.opportunityTracking,
      bookmarkedIds: prev.opportunityTracking.bookmarkedIds.includes(opportunity.id)
        ? prev.opportunityTracking.bookmarkedIds
        : [opportunity.id, ...prev.opportunityTracking.bookmarkedIds],
      statusById: {
        ...prev.opportunityTracking.statusById,
        [opportunity.id]: 'Interested',
      },
      customOpportunities: [opportunity, ...existingCustom].slice(0, 20),
    },
    activities: appendActivity(
      prev.activities,
      `Logged verified opportunity: ${opportunity.name}`,
      'opportunity'
    ),
  };
}

export function removeCustomOpportunityInState(
  prev: PathPilotState,
  oppId: string
): PathPilotState {
  const existingCustom = prev.opportunityTracking.customOpportunities ?? [];
  const nextCustom = existingCustom.filter((o) => o.id !== oppId);
  if (nextCustom.length === existingCustom.length) return prev;

  const nextStatus = { ...prev.opportunityTracking.statusById };
  delete nextStatus[oppId];
  const nextNotes = { ...(prev.opportunityTracking.notesById ?? {}) };
  delete nextNotes[oppId];
  const nextReminders = { ...(prev.opportunityTracking.reminderById ?? {}) };
  delete nextReminders[oppId];

  return {
    ...prev,
    opportunityTracking: {
      ...prev.opportunityTracking,
      bookmarkedIds: prev.opportunityTracking.bookmarkedIds.filter((id) => id !== oppId),
      statusById: nextStatus,
      notesById: nextNotes,
      reminderById: nextReminders,
      customOpportunities: nextCustom,
    },
    activities: appendActivity(prev.activities, 'Removed custom tracked opportunity', 'opportunity'),
  };
}

export function toggleWeeklyTaskInState(
  prev: PathPilotState,
  taskId: string
): PathPilotState {
  let taskTitle = '';
  let doneNow = false;

  const updatedPlan = prev.weeklyPlan.map((t) => {
    if (t.id !== taskId) return t;
    taskTitle = t.taskName;
    doneNow = !t.completed;
    return { ...t, completed: doneNow };
  });

  return {
    ...prev,
    weeklyPlan: updatedPlan,
    activities: taskTitle
      ? appendActivity(
          prev.activities,
          `${doneNow ? 'Completed' : 'Reopened'} weekly task: ${taskTitle}`,
          'roadmap'
        )
      : prev.activities,
  };
}

export function applyAgentMessageInState(
  prev: PathPilotState,
  userMessage: ChatMessage,
  assistantMessage: ChatMessage,
  weeklyPlanTasks: WeeklyTask[],
  promptText: string
): PathPilotState {
  const hasSuggestedPlan = Array.isArray(weeklyPlanTasks) && weeklyPlanTasks.length > 0;
  const shouldAutoApply = hasSuggestedPlan && prev.weeklyPlan.length === 0;
  const enrichedAssistant: ChatMessage = hasSuggestedPlan
    ? {
        ...assistantMessage,
        suggestedWeeklyPlan: weeklyPlanTasks,
        weeklyPlanApplied: shouldAutoApply,
      }
    : assistantMessage;

  return {
    ...prev,
    chatMessages: [...prev.chatMessages, userMessage, enrichedAssistant].slice(-40),
    weeklyPlan: shouldAutoApply ? weeklyPlanTasks : prev.weeklyPlan,
    activities: appendActivity(
      prev.activities,
      shouldAutoApply
        ? 'AI Career Agent created a 7-day weekly action plan'
        : hasSuggestedPlan
          ? 'AI Career Agent drafted a new 7-day plan for your review'
          : `Consulted AI Career Agent: "${promptText.slice(0, 48)}"`,
      'agent'
    ),
  };
}

export function applyWeeklyPlanFromAgentInState(
  prev: PathPilotState,
  messageId: string
): PathPilotState {
  const targetMsg = prev.chatMessages.find((m) => m.id === messageId);
  if (!targetMsg?.suggestedWeeklyPlan || targetMsg.suggestedWeeklyPlan.length === 0) {
    return prev;
  }
  return {
    ...prev,
    weeklyPlan: targetMsg.suggestedWeeklyPlan,
    chatMessages: prev.chatMessages.map((m) =>
      m.id === messageId ? { ...m, weeklyPlanApplied: true } : m
    ),
    activities: appendActivity(
      prev.activities,
      'Applied AI Career Agent 7-day plan to Weekly Planner',
      'agent'
    ),
  };
}

export function applyMilestoneFromAgentInState(
  prev: PathPilotState,
  messageId: string
): PathPilotState {
  const targetMsg = prev.chatMessages.find((m) => m.id === messageId);
  if (!targetMsg?.suggestedMilestone || targetMsg.milestoneApplied) {
    return prev;
  }
  const withMilestone = addRoadmapMilestoneInState(prev, targetMsg.suggestedMilestone);
  if (withMilestone === prev) return prev;
  return {
    ...withMilestone,
    chatMessages: withMilestone.chatMessages.map((m) =>
      m.id === messageId ? { ...m, milestoneApplied: true } : m
    ),
  };
}

export interface FocusTaskInput {
  taskName: string;
  description: string;
  estimatedMinutes?: number;
  priority?: PriorityLevel;
}

const WEEK_DAY_LABELS = [
  'Day 1 (Mon)',
  'Day 2 (Tue)',
  'Day 3 (Wed)',
  'Day 4 (Thu)',
  'Day 5 (Fri)',
  'Day 6 (Sat)',
  'Day 7 (Sun)',
] as const;

export function scheduleFocusTaskInWeeklyPlanInState(
  prev: PathPilotState,
  input: FocusTaskInput
): PathPilotState {
  const cleanName = sanitizeText(input.taskName, 160);
  if (!cleanName) return prev;

  const alreadyPending = prev.weeklyPlan.some(
    (t) => !t.completed && t.taskName.trim().toLowerCase() === cleanName.toLowerCase()
  );
  if (alreadyPending) {
    return prev;
  }

  const dailyLimit = Math.max(30, Math.round((prev.profile?.hoursPerDay ?? 2) * 60));
  const rawMinutes = input.estimatedMinutes ?? Math.min(60, dailyLimit);
  const estimatedMinutes = Math.max(15, Math.min(dailyLimit, Math.round(rawMinutes)));
  const cleanDescription =
    sanitizeText(input.description, 320) || 'Focused practice block aligned with your Career OS goals.';
  const priority: PriorityLevel = input.priority ?? 'High';

  const nextPlan = [...prev.weeklyPlan];
  let assignedDay: string = WEEK_DAY_LABELS[Math.min(nextPlan.length, WEEK_DAY_LABELS.length - 1)];
  const newTask: WeeklyTask = {
    id: `wk-focus-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    day: assignedDay,
    taskName: cleanName,
    description: cleanDescription,
    estimatedMinutes,
    priority,
    completed: false,
  };

  if (nextPlan.length < 7) {
    nextPlan.push(newTask);
  } else {
    // Replace the lowest-priority incomplete task, or the first completed task if all are done
    const candidateIdx =
      nextPlan.findIndex((t) => !t.completed && t.priority === 'Low') !== -1
        ? nextPlan.findIndex((t) => !t.completed && t.priority === 'Low')
        : nextPlan.findIndex((t) => !t.completed && t.priority === 'Medium') !== -1
          ? nextPlan.findIndex((t) => !t.completed && t.priority === 'Medium')
          : nextPlan.findIndex((t) => t.completed);

    const replaceIdx = candidateIdx >= 0 ? candidateIdx : nextPlan.length - 1;
    assignedDay = nextPlan[replaceIdx]?.day || WEEK_DAY_LABELS[replaceIdx] || 'Day 1 (Mon)';
    nextPlan[replaceIdx] = { ...newTask, day: assignedDay };
  }

  return {
    ...prev,
    weeklyPlan: nextPlan,
    activities: appendActivity(
      prev.activities,
      `Scheduled weekly focus task: ${cleanName}`,
      'roadmap'
    ),
  };
}

export function setCareerPrepInState(
  prev: PathPilotState,
  kit: CareerPrepKit
): PathPilotState {
  return {
    ...prev,
    careerPrep: kit,
    activities: appendActivity(
      prev.activities,
      `Generated Resume, LinkedIn & Interview Prep kit for ${kit.targetCareer}`,
      'prep'
    ),
  };
}
