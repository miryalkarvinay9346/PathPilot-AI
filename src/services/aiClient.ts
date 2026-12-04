import type {
  AgentRecommendedAction,
  AgentSuggestedMilestone,
  CareerPrepKit,
  CareerRecommendation,
  NextBestMove,
  PathPilotState,
  ProjectDifficulty,
  ProjectIdea,
  RoadmapMilestone,
  SkillGapAnalysis,
  WeeklyTask,
} from '../types';
import {
  AiResponseCache,
  createAiRequestKey,
  InFlightRequestDeduper,
} from '../utils/aiCache';
import {
  validateAgentResponse,
  validateCareerPrepResponse,
  validateCareerRecommendationsResponse,
  validateNextMoveResponse,
  validateProjectsResponse,
  validateRoadmapResponse,
  validateSkillGapResponse,
  validateWeeklyTasks,
} from '../utils/aiValidation';
import { buildContextSummaryPayload } from '../utils/careerMetrics';
import { sanitizeText } from '../utils/inputSecurity';

const REQUEST_TIMEOUT_MS = 120000;
const aiResponseCache = new AiResponseCache(25, 5 * 60_000);
const inFlightDeduper = new InFlightRequestDeduper();

export function clearAiResponseCache(): void {
  aiResponseCache.clear();
}

interface PostJsonOptions<T> {
  cacheable?: boolean;
  forceRefresh?: boolean;
  validate?: (raw: unknown) => T;
}

async function postJson<T>(
  url: string,
  payload: unknown,
  options: PostJsonOptions<T> = {}
): Promise<T> {
  const { cacheable = false, forceRefresh = false, validate } = options;
  const requestKey = createAiRequestKey(url, payload);

  if (cacheable && !forceRefresh) {
    const cached = aiResponseCache.get<T>(requestKey);
    if (cached !== undefined) {
      return cached;
    }
  }

  return inFlightDeduper.run(requestKey, async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errData = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || `Request failed with status ${response.status}.`);
      }

      let rawData: unknown;
      try {
        rawData = await response.json();
      } catch {
        throw new Error('The AI service returned a malformed non-JSON response. Please try again.');
      }

      const validated = validate ? validate(rawData) : (rawData as T);

      if (cacheable) {
        aiResponseCache.set(requestKey, validated);
      }
      return validated;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('The AI request took too long to respond. Please try again.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  });
}

export async function fetchNextBestMove(
  state: PathPilotState,
  forceRefresh = false
): Promise<NextBestMove> {
  return postJson<NextBestMove>('/api/ai/next-move', buildContextSummaryPayload(state), {
    cacheable: true,
    forceRefresh,
    validate: (raw) => {
      const validated = validateNextMoveResponse(raw);
      const rawObj = raw as { generatedAt?: unknown };
      return {
        ...validated,
        generatedAt:
          sanitizeText(rawObj?.generatedAt, 60) || new Date().toISOString(),
      };
    },
  });
}

export async function fetchCareerRecommendations(
  state: PathPilotState,
  forceRefresh = false
): Promise<{
  analysisOverview: string;
  recommendations: CareerRecommendation[];
}> {
  return postJson<{
    analysisOverview: string;
    recommendations: CareerRecommendation[];
  }>('/api/ai/discover-careers', buildContextSummaryPayload(state), {
    cacheable: true,
    forceRefresh,
    validate: (raw) => validateCareerRecommendationsResponse(raw),
  });
}

export async function fetchCareerRoadmap(
  state: PathPilotState,
  targetCareer: string,
  isRevision = false,
  forceRefresh = false
): Promise<{
  targetCareer: string;
  roadmapRationale: string;
  milestones: RoadmapMilestone[];
}> {
  const payload = buildContextSummaryPayload(state);
  return postJson<{
    targetCareer: string;
    roadmapRationale: string;
    milestones: RoadmapMilestone[];
  }>(
    '/api/ai/roadmap',
    {
      ...payload,
      targetCareer,
      isRevision,
    },
    {
      cacheable: true,
      forceRefresh: forceRefresh || isRevision,
      validate: (raw) => {
        const validated = validateRoadmapResponse(raw, payload.completedTaskTitles);
        const rawObj = raw as { targetCareer?: unknown };
        return {
          targetCareer: sanitizeText(rawObj?.targetCareer, 100) || targetCareer,
          ...validated,
        };
      },
    }
  );
}

export async function fetchSkillGapAnalysis(
  state: PathPilotState,
  targetCareer: string,
  forceRefresh = false
): Promise<SkillGapAnalysis> {
  const profileSkills = state.profile?.skills ?? [];
  return postJson<SkillGapAnalysis>(
    '/api/ai/skill-gap',
    {
      ...buildContextSummaryPayload(state),
      targetCareer,
    },
    {
      cacheable: true,
      forceRefresh,
      validate: (raw) => {
        const validated = validateSkillGapResponse(raw, profileSkills);
        const rawObj = raw as { targetCareer?: unknown; analyzedAt?: unknown };
        return {
          targetCareer: sanitizeText(rawObj?.targetCareer, 100) || targetCareer,
          analyzedAt: sanitizeText(rawObj?.analyzedAt, 60) || new Date().toISOString(),
          ...validated,
        };
      },
    }
  );
}

export async function fetchProjectIdeas(
  state: PathPilotState,
  difficulty: ProjectDifficulty,
  focusTopic: string,
  forceRefresh = false
): Promise<ProjectIdea[]> {
  const missingSkills =
    state.skillGap?.items
      .filter((i) => i.status === 'missing' || i.currentLevel < i.targetLevel)
      .map((i) => i.skill) ?? [];

  const res = await postJson<{ projects: ProjectIdea[] }>(
    '/api/ai/projects',
    {
      ...buildContextSummaryPayload(state),
      difficulty,
      focusTopic,
      missingSkills,
    },
    {
      cacheable: true,
      forceRefresh,
      validate: (raw) => ({
        projects: validateProjectsResponse(raw, difficulty),
      }),
    }
  );
  return res.projects;
}

export async function fetchWeeklyPlan(
  state: PathPilotState,
  forceRefresh = false
): Promise<WeeklyTask[]> {
  const hoursPerDay = state.profile?.hoursPerDay ?? 2;
  const res = await postJson<{ tasks: WeeklyTask[] }>(
    '/api/ai/weekly-plan',
    buildContextSummaryPayload(state),
    {
      cacheable: true,
      forceRefresh,
      validate: (raw) => {
        const obj = (raw ?? {}) as { tasks?: unknown };
        const tasks = validateWeeklyTasks(obj.tasks, hoursPerDay, 'wk');
        if (tasks.length === 0) {
          throw new Error('The AI returned an empty or invalid weekly plan. Please try again.');
        }
        return { tasks };
      },
    }
  );
  return res.tasks;
}

export interface AgentResponse {
  reply: string;
  whyUseful: string;
  suggestedNextAction: string;
  groundedFactsUsed: string[];
  recommendedAction?: AgentRecommendedAction;
  weeklyPlanTasks: WeeklyTask[];
  suggestedMilestone?: AgentSuggestedMilestone;
}

export async function sendAgentMessage(
  state: PathPilotState,
  message: string
): Promise<AgentResponse> {
  const hoursPerDay = state.profile?.hoursPerDay ?? 2;
  return postJson<AgentResponse>(
    '/api/ai/agent',
    {
      ...buildContextSummaryPayload(state),
      message,
      history: state.chatMessages.slice(-8).map((m) => ({
        role: m.role,
        content: m.content,
      })),
    },
    {
      cacheable: false,
      validate: (raw) => validateAgentResponse(raw, hoursPerDay),
    }
  );
}

export async function fetchCareerPrepKit(
  state: PathPilotState,
  targetCareer: string,
  forceRefresh = false
): Promise<CareerPrepKit> {
  return postJson<CareerPrepKit>(
    '/api/ai/career-prep',
    {
      ...buildContextSummaryPayload(state),
      targetCareer,
    },
    {
      cacheable: true,
      forceRefresh,
      validate: (raw) => validateCareerPrepResponse(raw, targetCareer),
    }
  );
}
