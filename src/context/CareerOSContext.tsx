import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createDemoInitialState, createEmptyState } from '../data/demoData';
import {
  clearAiResponseCache,
  fetchCareerPrepKit,
  fetchCareerRecommendations,
  fetchCareerRoadmap,
  fetchNextBestMove,
  fetchProjectIdeas,
  fetchSkillGapAnalysis,
  fetchWeeklyPlan,
  sendAgentMessage,
} from '../services/aiClient';
import type {
  ApplicationStatus,
  NavTab,
  Opportunity,
  PathPilotState,
  ProjectDifficulty,
  StudentProfile,
} from '../types';
import { computeSkillSnapshotSignature } from '../utils/careerMetrics';
import {
  addCustomOpportunityInState,
  addRoadmapMilestoneInState,
  appendActivity,
  applyAgentMessageInState,
  applyGeneratedProjectsInState,
  applyMilestoneFromAgentInState,
  applyWeeklyPlanFromAgentInState,
  completeOnboardingInState,
  removeCustomOpportunityInState,
  scheduleFocusTaskInWeeklyPlanInState,
  selectTargetCareerInState,
  setCareerPrepInState,
  toggleOpportunityBookmarkInState,
  toggleRoadmapTaskInState,
  toggleSaveProjectInState,
  toggleWeeklyTaskInState,
  updateOpportunityReminderInState,
  updateOpportunityStatusInState,
  updateProfileInState,
  updateSkillGapLevelInState,
  type FocusTaskInput,
  type NewMilestoneInput,
} from '../utils/stateTransitions';
import {
  clearPersistedState,
  loadPersistedStateWithStatus,
  loadPersistedTab,
  savePersistedState,
  savePersistedTab,
} from '../utils/storage';

const STORAGE_WRITE_DEBOUNCE_MS = 180;

export interface CareerOSDataContextValue {
  state: PathPilotState;
  loadDemo: () => void;
  resetAll: () => void;
  completeOnboarding: (profile: StudentProfile) => void;
  updateProfile: (profile: StudentProfile) => void;
  generateNextMove: (forceRefresh?: boolean) => Promise<void>;
  generateCareers: (forceRefresh?: boolean) => Promise<void>;
  selectTargetCareer: (title: string) => void;
  generateRoadmap: (isRevision?: boolean, forceRefresh?: boolean) => Promise<void>;
  addRoadmapMilestone: (input: NewMilestoneInput) => void;
  toggleRoadmapTask: (milestoneId: string, taskId: string) => void;
  analyzeSkills: (forceRefresh?: boolean) => Promise<void>;
  updateSkillGapLevel: (skillGapId: string, newLevel: number) => void;
  generateProjects: (
    difficulty: ProjectDifficulty,
    focusTopic: string,
    forceRefresh?: boolean
  ) => Promise<void>;
  toggleSaveProject: (projectId: string) => void;
  toggleOpportunityBookmark: (oppId: string) => void;
  updateOpportunityStatus: (oppId: string, status: ApplicationStatus) => void;
  updateOpportunityReminder: (oppId: string, reminderDate: string, note: string) => void;
  addCustomOpportunity: (opportunity: Opportunity) => void;
  removeCustomOpportunity: (oppId: string) => void;
  generateWeeklyPlan: (forceRefresh?: boolean) => Promise<void>;
  toggleWeeklyTask: (taskId: string) => void;
  scheduleFocusTask: (input: FocusTaskInput) => void;
  generateCareerPrep: (forceRefresh?: boolean) => Promise<void>;
  sendAgentPrompt: (
    message: string
  ) => Promise<{ createdWeeklyPlan: boolean; proposedWeeklyPlan: boolean }>;
  applyAgentWeeklyPlan: (messageId: string) => void;
  applyAgentMilestone: (messageId: string) => void;
  clearChat: () => void;
}

export interface CareerOSUIContextValue {
  activeTab: NavTab;
  mobileMenuOpen: boolean;
  projectFocusDraft: string;
  storageWarning: string | null;
  dismissStorageWarning: () => void;
  setActiveTab: (tab: NavTab) => void;
  setMobileMenuOpen: (open: boolean) => void;
  practiceSkillInStudio: (skillName: string) => void;
}

export type CareerOSContextValue = CareerOSDataContextValue & CareerOSUIContextValue;

const CareerOSDataContext = createContext<CareerOSDataContextValue | null>(null);
const CareerOSUIContext = createContext<CareerOSUIContextValue | null>(null);

function resolveInitialState(): { state: PathPilotState; warning: string | null } {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('onboarding') === '1') {
      return { state: createEmptyState(), warning: null };
    }
    const loaded = loadPersistedStateWithStatus();
    if (params.get('autostart') === '1') {
      return {
        state: loaded.state.profile ? loaded.state : createDemoInitialState(),
        warning: loaded.warning ?? null,
      };
    }
    return { state: loaded.state, warning: loaded.warning ?? null };
  }
  return { state: createDemoInitialState(), warning: null };
}

export function CareerOSProvider({ children }: { children: React.ReactNode }) {
  const initialRef = useMemo(() => resolveInitialState(), []);
  const [state, setState] = useState<PathPilotState>(initialRef.state);
  const [activeTab, setActiveTab] = useState<NavTab>(() => loadPersistedTab());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [projectFocusDraft, setProjectFocusDraft] = useState('');
  const [storageWarning, setStorageWarning] = useState<string | null>(initialRef.warning);

  // Latest state ref keeps async AI actions stable across unrelated UI updates
  const stateRef = useRef<PathPilotState>(state);
  stateRef.current = state;

  const didMountStateRef = useRef(false);
  const didMountTabRef = useRef(false);
  const dirtyStateRef = useRef(false);
  const persistTimerRef = useRef<number | null>(null);

  const flushPersistedState = useCallback(() => {
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    if (!dirtyStateRef.current) return;
    dirtyStateRef.current = false;
    if (stateRef.current.profile === null) {
      clearPersistedState();
      return;
    }
    const res = savePersistedState(stateRef.current);
    if (!res.ok && res.error) {
      setStorageWarning(res.error);
    }
  }, []);

  useEffect(() => {
    if (!didMountStateRef.current) {
      didMountStateRef.current = true;
      return;
    }
    if (state.profile === null) {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
      dirtyStateRef.current = false;
      clearPersistedState();
      return;
    }
    dirtyStateRef.current = true;
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = window.setTimeout(() => {
      flushPersistedState();
    }, STORAGE_WRITE_DEBOUNCE_MS);
  }, [state, flushPersistedState]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePageHide = () => flushPersistedState();
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      flushPersistedState();
    };
  }, [flushPersistedState]);

  useEffect(() => {
    if (!didMountTabRef.current) {
      didMountTabRef.current = true;
      return;
    }
    if (stateRef.current.profile === null) {
      return;
    }
    const res = savePersistedTab(activeTab);
    if (!res.ok && res.error) {
      setStorageWarning(res.error);
    }
  }, [activeTab]);

  const dismissStorageWarning = useCallback(() => setStorageWarning(null), []);

  const loadDemo = useCallback(() => {
    clearAiResponseCache();
    dirtyStateRef.current = true;
    setState(createDemoInitialState());
    setProjectFocusDraft('');
    setActiveTab('dashboard');
  }, []);

  const resetAll = useCallback(() => {
    clearAiResponseCache();
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    dirtyStateRef.current = false;
    const res = clearPersistedState();
    if (!res.ok && res.error) {
      setStorageWarning(res.error);
    }
    setState(createEmptyState());
    setProjectFocusDraft('');
    setActiveTab('dashboard');
  }, []);

  const practiceSkillInStudio = useCallback((skillName: string) => {
    setProjectFocusDraft(`Hands-on practice building with ${skillName}`);
    setActiveTab('projects');
  }, []);

  const completeOnboarding = useCallback((profile: StudentProfile) => {
    clearAiResponseCache();
    setState((prev) => completeOnboardingInState(prev, profile));
    setActiveTab('dashboard');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('onboarding')) {
        url.searchParams.delete('onboarding');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    }
  }, []);

  const updateProfile = useCallback((profile: StudentProfile) => {
    clearAiResponseCache();
    setState((prev) => updateProfileInState(prev, profile));
  }, []);

  const generateNextMove = useCallback(async (forceRefresh = false) => {
    const move = await fetchNextBestMove(stateRef.current, forceRefresh);
    setState((prev) => ({
      ...prev,
      nextBestMove: move,
      activities: appendActivity(
        prev.activities,
        `Generated AI Next Best Move: ${move.headline}`,
        'agent'
      ),
    }));
  }, []);

  const generateCareers = useCallback(async (forceRefresh = false) => {
    const res = await fetchCareerRecommendations(stateRef.current, forceRefresh);
    setState((prev) => ({
      ...prev,
      careerDiscoveryOverview: res.analysisOverview,
      careerRecommendations: res.recommendations,
      activities: appendActivity(
        prev.activities,
        `Analyzed profile and discovered ${res.recommendations.length} tailored career paths`,
        'profile'
      ),
    }));
  }, []);

  const selectTargetCareer = useCallback((title: string) => {
    clearAiResponseCache();
    setState((prev) => selectTargetCareerInState(prev, title));
  }, []);

  const generateRoadmap = useCallback(async (isRevision = false, forceRefresh = false) => {
    const current = stateRef.current;
    const target = current.profile?.targetCareer;
    if (!target) {
      throw new Error('Please select a target career first.');
    }
    const skillSnapshot = current.profile
      ? computeSkillSnapshotSignature(current.profile.skills)
      : null;
    const res = await fetchCareerRoadmap(current, target, isRevision, forceRefresh);
    setState((prev) => ({
      ...prev,
      roadmap: res.milestones,
      roadmapRationale: res.roadmapRationale,
      roadmapCareer: res.targetCareer,
      roadmapSkillSnapshot: skillSnapshot,
      nextBestMove: null,
      activities: appendActivity(
        prev.activities,
        `${isRevision ? 'Adapted' : 'Generated'} ${res.milestones.length}-milestone roadmap for ${res.targetCareer}`,
        'roadmap'
      ),
    }));
  }, []);

  const addRoadmapMilestone = useCallback((input: NewMilestoneInput) => {
    clearAiResponseCache();
    setState((prev) => addRoadmapMilestoneInState(prev, input));
  }, []);

  const toggleRoadmapTask = useCallback((milestoneId: string, taskId: string) => {
    setState((prev) => toggleRoadmapTaskInState(prev, milestoneId, taskId));
  }, []);

  const analyzeSkills = useCallback(async (forceRefresh = false) => {
    const current = stateRef.current;
    const target = current.profile?.targetCareer;
    if (!target) {
      throw new Error('Please select a target career first.');
    }
    const analysis = await fetchSkillGapAnalysis(current, target, forceRefresh);
    setState((prev) => ({
      ...prev,
      skillGap: analysis,
      activities: appendActivity(
        prev.activities,
        `Completed AI skill-gap analysis for ${analysis.targetCareer}`,
        'skill'
      ),
    }));
  }, []);

  const updateSkillGapLevel = useCallback((skillGapId: string, newLevel: number) => {
    clearAiResponseCache();
    setState((prev) => updateSkillGapLevelInState(prev, skillGapId, newLevel));
  }, []);

  const generateProjects = useCallback(
    async (difficulty: ProjectDifficulty, focusTopic: string, forceRefresh = false) => {
      const newProjects = await fetchProjectIdeas(
        stateRef.current,
        difficulty,
        focusTopic,
        forceRefresh
      );
      setState((prev) => applyGeneratedProjectsInState(prev, newProjects, difficulty));
    },
    []
  );

  const toggleSaveProject = useCallback((projectId: string) => {
    setState((prev) => toggleSaveProjectInState(prev, projectId));
  }, []);

  const toggleOpportunityBookmark = useCallback((oppId: string) => {
    setState((prev) => toggleOpportunityBookmarkInState(prev, oppId));
  }, []);

  const updateOpportunityStatus = useCallback((oppId: string, status: ApplicationStatus) => {
    setState((prev) => updateOpportunityStatusInState(prev, oppId, status));
  }, []);

  const updateOpportunityReminder = useCallback(
    (oppId: string, reminderDate: string, note: string) => {
      setState((prev) => updateOpportunityReminderInState(prev, oppId, reminderDate, note));
    },
    []
  );

  const addCustomOpportunity = useCallback((opportunity: Opportunity) => {
    setState((prev) => addCustomOpportunityInState(prev, opportunity));
  }, []);

  const removeCustomOpportunity = useCallback((oppId: string) => {
    setState((prev) => removeCustomOpportunityInState(prev, oppId));
  }, []);

  const generateWeeklyPlan = useCallback(async (forceRefresh = false) => {
    const tasks = await fetchWeeklyPlan(stateRef.current, forceRefresh);
    setState((prev) => ({
      ...prev,
      weeklyPlan: tasks,
      activities: appendActivity(
        prev.activities,
        `Generated personalized 7-day action plan (${tasks.length} tasks)`,
        'agent'
      ),
    }));
  }, []);

  const toggleWeeklyTask = useCallback((taskId: string) => {
    setState((prev) => toggleWeeklyTaskInState(prev, taskId));
  }, []);

  const scheduleFocusTask = useCallback((input: FocusTaskInput) => {
    setState((prev) => scheduleFocusTaskInWeeklyPlanInState(prev, input));
  }, []);

  const generateCareerPrep = useCallback(async (forceRefresh = false) => {
    const current = stateRef.current;
    const target =
      current.profile?.targetCareer || current.profile?.careerInterests[0] || 'Software & AI';
    const kit = await fetchCareerPrepKit(current, target, forceRefresh);
    setState((prev) => setCareerPrepInState(prev, kit));
  }, []);

  const sendAgentPrompt = useCallback(
    async (
      message: string
    ): Promise<{ createdWeeklyPlan: boolean; proposedWeeklyPlan: boolean }> => {
      const userMsg = {
        id: `msg-u-${Date.now()}`,
        role: 'user' as const,
        content: message,
        timestamp: new Date().toISOString(),
      };

      const res = await sendAgentMessage(stateRef.current, message);
      const assistantMsg = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant' as const,
        content: res.reply,
        whyUseful: res.whyUseful,
        suggestedNextAction: res.suggestedNextAction,
        groundedFactsUsed: res.groundedFactsUsed,
        recommendedAction: res.recommendedAction,
        suggestedMilestone: res.suggestedMilestone,
        timestamp: new Date().toISOString(),
      };

      const hasPlan = Array.isArray(res.weeklyPlanTasks) && res.weeklyPlanTasks.length > 0;
      const hadExistingPlan = stateRef.current.weeklyPlan.length > 0;

      setState((prev) =>
        applyAgentMessageInState(prev, userMsg, assistantMsg, res.weeklyPlanTasks, message)
      );

      return {
        createdWeeklyPlan: hasPlan && !hadExistingPlan,
        proposedWeeklyPlan: hasPlan && hadExistingPlan,
      };
    },
    []
  );

  const applyAgentWeeklyPlan = useCallback((messageId: string) => {
    setState((prev) => applyWeeklyPlanFromAgentInState(prev, messageId));
  }, []);

  const applyAgentMilestone = useCallback((messageId: string) => {
    clearAiResponseCache();
    setState((prev) => applyMilestoneFromAgentInState(prev, messageId));
  }, []);

  const clearChat = useCallback(() => {
    setState((prev) => ({ ...prev, chatMessages: [] }));
  }, []);

  const dataValue = useMemo<CareerOSDataContextValue>(
    () => ({
      state,
      loadDemo,
      resetAll,
      completeOnboarding,
      updateProfile,
      generateNextMove,
      generateCareers,
      selectTargetCareer,
      generateRoadmap,
      addRoadmapMilestone,
      toggleRoadmapTask,
      analyzeSkills,
      updateSkillGapLevel,
      generateProjects,
      toggleSaveProject,
      toggleOpportunityBookmark,
      updateOpportunityStatus,
      updateOpportunityReminder,
      addCustomOpportunity,
      removeCustomOpportunity,
      generateWeeklyPlan,
      toggleWeeklyTask,
      scheduleFocusTask,
      generateCareerPrep,
      sendAgentPrompt,
      applyAgentWeeklyPlan,
      applyAgentMilestone,
      clearChat,
    }),
    [
      state,
      loadDemo,
      resetAll,
      completeOnboarding,
      updateProfile,
      generateNextMove,
      generateCareers,
      selectTargetCareer,
      generateRoadmap,
      addRoadmapMilestone,
      toggleRoadmapTask,
      analyzeSkills,
      updateSkillGapLevel,
      generateProjects,
      toggleSaveProject,
      toggleOpportunityBookmark,
      updateOpportunityStatus,
      updateOpportunityReminder,
      addCustomOpportunity,
      removeCustomOpportunity,
      generateWeeklyPlan,
      toggleWeeklyTask,
      scheduleFocusTask,
      generateCareerPrep,
      sendAgentPrompt,
      applyAgentWeeklyPlan,
      applyAgentMilestone,
      clearChat,
    ]
  );

  const uiValue = useMemo<CareerOSUIContextValue>(
    () => ({
      activeTab,
      mobileMenuOpen,
      projectFocusDraft,
      storageWarning,
      dismissStorageWarning,
      setActiveTab,
      setMobileMenuOpen,
      practiceSkillInStudio,
    }),
    [
      activeTab,
      mobileMenuOpen,
      projectFocusDraft,
      storageWarning,
      dismissStorageWarning,
      practiceSkillInStudio,
    ]
  );

  return (
    <CareerOSDataContext.Provider value={dataValue}>
      <CareerOSUIContext.Provider value={uiValue}>{children}</CareerOSUIContext.Provider>
    </CareerOSDataContext.Provider>
  );
}

export function useCareerOSData(): CareerOSDataContextValue {
  const ctx = useContext(CareerOSDataContext);
  if (!ctx) {
    throw new Error('useCareerOSData must be used within a CareerOSProvider.');
  }
  return ctx;
}

export function useCareerOSUI(): CareerOSUIContextValue {
  const ctx = useContext(CareerOSUIContext);
  if (!ctx) {
    throw new Error('useCareerOSUI must be used within a CareerOSProvider.');
  }
  return ctx;
}

export function useCareerOS(): CareerOSContextValue {
  const data = useCareerOSData();
  const ui = useCareerOSUI();
  return useMemo(() => ({ ...data, ...ui }), [data, ui]);
}
