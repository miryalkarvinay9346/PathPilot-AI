import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoInitialState } from '../data/demoData';
import {
  addCustomOpportunityInState,
  addRoadmapMilestoneInState,
  appendActivity,
  applyAgentMessageInState,
  applyGeneratedProjectsInState,
  applyMilestoneFromAgentInState,
  applyWeeklyPlanFromAgentInState,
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
} from './stateTransitions';

test('appendActivity prepends entries and caps log length at 20', () => {
  let log = appendActivity([], 'First', 'profile');
  for (let i = 0; i < 25; i++) {
    log = appendActivity(log, `Entry ${i}`, 'roadmap');
  }
  assert.equal(log.length, 20);
  assert.equal(log[0].text, 'Entry 24');
});

test('selectTargetCareerInState updates target career and clears stale nextBestMove', () => {
  const state = createDemoInitialState();
  state.nextBestMove = {
    headline: 'Old headline',
    rationale: 'Old rationale',
    actionLabel: 'Go',
    targetTab: 'discover',
    estimatedTime: '30m',
    generatedAt: '2026-01-01T00:00:00Z',
  };

  const next = selectTargetCareerInState(state, 'Data Scientist');
  assert.equal(next.profile?.targetCareer, 'Data Scientist');
  assert.equal(next.nextBestMove, null);
  assert.match(next.activities[0].text, /Data Scientist/);
});

test('updateProfileInState resets nextBestMove only when targetCareer changes and syncs skillGap', () => {
  const state = createDemoInitialState();
  state.nextBestMove = {
    headline: 'Keep me',
    rationale: 'Same target',
    actionLabel: 'Open',
    targetTab: 'roadmap',
    estimatedTime: '20m',
    generatedAt: '2026-01-01T00:00:00Z',
  };
  state.skillGap = {
    targetCareer: 'AI/ML Engineer',
    analyzedAt: '2026-01-01T00:00:00Z',
    summary: 'Summary',
    items: [
      {
        id: 'sg-py',
        skill: 'Python',
        status: 'developing',
        currentLevel: 3,
        targetLevel: 4,
        priority: 'High',
        learningActivities: [],
        practiceProject: 'CLI',
      },
    ],
  };

  const sameTarget = updateProfileInState(state, {
    ...state.profile!,
    hoursPerDay: 3,
    skills: state.profile!.skills.map((s) =>
      s.name === 'Python' ? { ...s, proficiency: 5 } : s
    ),
  });
  assert.equal(sameTarget.nextBestMove?.headline, 'Keep me');
  assert.equal(sameTarget.skillGap?.items[0].currentLevel, 5);
  assert.equal(sameTarget.skillGap?.items[0].status, 'existing');

  const changedTarget = updateProfileInState(sameTarget, {
    ...sameTarget.profile!,
    targetCareer: 'Cloud & DevOps Engineer',
  });
  assert.equal(changedTarget.nextBestMove, null);
});

test('updateSkillGapLevelInState syncs skillGap status and profile skills cleanly', () => {
  const state = createDemoInitialState();
  state.skillGap = {
    targetCareer: 'AI/ML Engineer',
    analyzedAt: '2026-01-01T00:00:00Z',
    summary: 'Summary',
    items: [
      {
        id: 'sg-1',
        skill: 'PyTorch',
        status: 'missing',
        currentLevel: 0,
        targetLevel: 4,
        priority: 'High',
        learningActivities: [],
        practiceProject: 'Train classifier',
      },
      {
        id: 'sg-2',
        skill: 'Python',
        status: 'developing',
        currentLevel: 3,
        targetLevel: 4,
        priority: 'High',
        learningActivities: [],
        practiceProject: 'Build CLI',
      },
    ],
  };

  // Raise missing skill PyTorch to 4/5 -> becomes existing & added to profile
  const afterAdd = updateSkillGapLevelInState(state, 'sg-1', 4);
  assert.equal(afterAdd.skillGap?.items[0].status, 'existing');
  assert.equal(afterAdd.skillGap?.items[0].currentLevel, 4);
  assert.equal(
    afterAdd.profile?.skills.find((s) => s.name === 'PyTorch')?.proficiency,
    4
  );

  // Drop Python to 0 -> becomes missing & removed from profile
  const afterZero = updateSkillGapLevelInState(afterAdd, 'sg-2', 0);
  assert.equal(afterZero.skillGap?.items[1].status, 'missing');
  assert.equal(
    afterZero.profile?.skills.find((s) => s.name === 'Python'),
    undefined
  );
});

test('addRoadmapMilestoneInState creates custom milestone with tasks and logs activity', () => {
  const state = createDemoInitialState();
  const next = addRoadmapMilestoneInState(state, {
    phase: 'Core skills',
    title: 'Master NumPy Vectorization',
    description: 'Build array manipulation fluency',
    estimatedDuration: '1 week',
    tasks: ['Complete broadcasting drills', 'Build matrix solver'],
  });
  assert.equal(next.roadmap.length, 1);
  assert.equal(next.roadmap[0].phase, 'Core skills');
  assert.equal(next.roadmap[0].tasks.length, 2);
  assert.equal(next.roadmap[0].tasks[0].completed, false);
  assert.match(next.activities[0].text, /Master NumPy Vectorization/);
});

test('roadmap, project, weekly, and opportunity toggles update state immutably', () => {
  const state = createDemoInitialState();
  state.roadmap = [
    {
      id: 'ms-1',
      phase: 'Foundation',
      title: 'Core Math',
      description: 'Desc',
      estimatedDuration: '2 weeks',
      tasks: [{ id: 't-1', title: 'Review matrices', completed: false }],
      resources: [],
    },
  ];
  state.weeklyPlan = [
    {
      id: 'wk-1',
      day: 'Day 1',
      taskName: 'Practice Python',
      description: 'Solve 3 problems',
      estimatedMinutes: 45,
      priority: 'High',
      completed: false,
    },
  ];

  const s1 = toggleRoadmapTaskInState(state, 'ms-1', 't-1');
  assert.equal(s1.roadmap[0].tasks[0].completed, true);

  const s2 = toggleWeeklyTaskInState(s1, 'wk-1');
  assert.equal(s2.weeklyPlan[0].completed, true);

  const s3 = applyGeneratedProjectsInState(
    s2,
    [
      {
        id: 'p-new',
        title: 'AI Study Buddy',
        difficulty: 'Beginner',
        problemSolved: 'Notes',
        proposedSolution: 'Quiz app',
        technologies: ['Python'],
        features: ['Quizzes'],
        milestones: ['MVP'],
        learningOutcomes: ['APIs'],
        portfolioValue: 'Strong',
        saved: false,
      },
    ],
    'Beginner'
  );
  const s4 = toggleSaveProjectInState(s3, 'p-new');
  assert.equal(s4.projects[0].saved, true);

  const s5 = toggleOpportunityBookmarkInState(s4, 'opp-sample-2');
  assert.equal(s5.opportunityTracking.bookmarkedIds.includes('opp-sample-2'), true);

  const s6 = updateOpportunityStatusInState(s5, 'opp-sample-2', 'Preparing');
  assert.equal(s6.opportunityTracking.statusById['opp-sample-2'], 'Preparing');
});

test('opportunity reminders and custom verified opportunities update and clean up cleanly', () => {
  const base = createDemoInitialState();
  const withCustom = addCustomOpportunityInState(base, {
    id: 'opp-custom-1',
    name: 'Summer ML Fellowship',
    category: 'Internship',
    description: 'Verified university summer research internship.',
    eligibility: 'Undergraduates',
    requiredSkills: ['Python', 'NumPy'],
    deadline: '2026-06-30',
    applicationUrl: 'https://example.edu/fellowship',
    isSampleData: false,
    sourceNote: 'Added manually by student',
  });

  assert.equal(withCustom.opportunityTracking.customOpportunities?.length, 1);
  assert.equal(withCustom.opportunityTracking.bookmarkedIds.includes('opp-custom-1'), true);

  const withReminder = updateOpportunityReminderInState(
    withCustom,
    'opp-custom-1',
    '2026-06-15',
    'Submit updated GitHub portfolio link'
  );
  assert.equal(withReminder.opportunityTracking.reminderById?.['opp-custom-1'], '2026-06-15');
  assert.equal(
    withReminder.opportunityTracking.notesById?.['opp-custom-1'],
    'Submit updated GitHub portfolio link'
  );

  const removed = removeCustomOpportunityInState(withReminder, 'opp-custom-1');
  assert.equal(removed.opportunityTracking.customOpportunities?.length, 0);
  assert.equal(removed.opportunityTracking.reminderById?.['opp-custom-1'], undefined);
  assert.equal(removed.opportunityTracking.notesById?.['opp-custom-1'], undefined);
});

test('applyAgentMessageInState protects active weekly plan until student explicitly confirms', () => {
  const emptyState = createDemoInitialState();
  const proposedTasks = [
    {
      id: 'wk-prop-1',
      day: 'Day 1',
      taskName: 'New Proposed Task',
      description: 'Drafted by agent',
      estimatedMinutes: 45,
      priority: 'High' as const,
      completed: false,
    },
  ];

  // When student has no weeklyPlan yet, agent auto-applies initial draft
  const autoApplied = applyAgentMessageInState(
    emptyState,
    { id: 'u0', role: 'user', content: 'Create weekly plan', timestamp: '2026-01-01T00:00:00Z' },
    { id: 'a0', role: 'assistant', content: 'Created plan.', timestamp: '2026-01-01T00:00:01Z' },
    proposedTasks,
    'Create weekly plan'
  );
  assert.equal(autoApplied.weeklyPlan.length, 1);
  assert.equal(autoApplied.chatMessages[autoApplied.chatMessages.length - 1].weeklyPlanApplied, true);

  // When an active weeklyPlan already exists -> proposal must NOT overwrite automatically
  const stateWithActive = {
    ...emptyState,
    weeklyPlan: [
      {
        id: 'wk-existing-1',
        day: 'Day 1',
        taskName: 'Existing Task',
        description: 'Already active',
        estimatedMinutes: 30,
        priority: 'Medium' as const,
        completed: true,
      },
    ],
  };

  const afterProposal = applyAgentMessageInState(
    stateWithActive,
    { id: 'u1', role: 'user', content: 'Plan my week', timestamp: '2026-01-01T00:00:00Z' },
    {
      id: 'a1',
      role: 'assistant',
      content: 'Here is a draft.',
      timestamp: '2026-01-01T00:00:01Z',
      recommendedAction: { label: 'View Roadmap', targetTab: 'roadmap' },
    },
    proposedTasks,
    'Plan my week'
  );

  assert.equal(afterProposal.weeklyPlan[0].id, 'wk-existing-1');
  const assistantMsg = afterProposal.chatMessages[afterProposal.chatMessages.length - 1];
  assert.equal(assistantMsg.weeklyPlanApplied, false);
  assert.equal(assistantMsg.suggestedWeeklyPlan?.length, 1);

  // Explicit student confirmation applies the drafted plan
  const afterApply = applyWeeklyPlanFromAgentInState(afterProposal, 'a1');
  assert.equal(afterApply.weeklyPlan[0].taskName, 'New Proposed Task');
  assert.equal(afterApply.chatMessages[afterApply.chatMessages.length - 1].weeklyPlanApplied, true);
});

test('setCareerPrepInState stores career prep kit and records prep activity', () => {
  const state = createDemoInitialState();
  const next = setCareerPrepInState(state, {
    targetCareer: 'AI/ML Engineer',
    generatedAt: '2026-01-01T00:00:00Z',
    resumeHeadline: 'CSE Freshman | Python',
    resumeSummary: 'Summary',
    resumeBullets: ['Bullet 1'],
    resumeImprovements: ['Improvement 1'],
    linkedinHeadline: 'CSE Student',
    linkedinAbout: 'About',
    interviewQuestions: [],
  });
  assert.equal(next.careerPrep?.targetCareer, 'AI/ML Engineer');
  assert.equal(next.activities[0].category, 'prep');
});

test('applyMilestoneFromAgentInState adds agent-proposed milestone once and marks applied', () => {
  const base = createDemoInitialState();
  const withMsg = applyAgentMessageInState(
    base,
    { id: 'u1', role: 'user', content: 'Add a milestone', timestamp: '2026-01-01T00:00:00Z' },
    {
      id: 'a1',
      role: 'assistant',
      content: 'Here is a milestone.',
      timestamp: '2026-01-01T00:00:01Z',
      suggestedMilestone: {
        phase: 'Core skills',
        title: 'Build PyTorch DataLoaders',
        description: 'Batching and transforms.',
        estimatedDuration: '1 week',
        tasks: ['Write custom Dataset class', 'Inspect batch shapes'],
      },
    },
    [],
    'Add a milestone'
  );

  const afterApply = applyMilestoneFromAgentInState(withMsg, 'a1');
  assert.equal(afterApply.roadmap.length, 1);
  assert.equal(afterApply.roadmap[0].title, 'Build PyTorch DataLoaders');
  const updatedMsg = afterApply.chatMessages.find((m) => m.id === 'a1');
  assert.equal(updatedMsg?.milestoneApplied, true);

  // Idempotent on second click
  const secondApply = applyMilestoneFromAgentInState(afterApply, 'a1');
  assert.equal(secondApply.roadmap.length, 1);
});

test('scheduleFocusTaskInWeeklyPlanInState appends, deduplicates, and caps weekly plan at 7 days', () => {
  let state = createDemoInitialState();
  state = scheduleFocusTaskInWeeklyPlanInState(state, {
    taskName: 'Close skill gap: PyTorch',
    description: 'Practice tensor ops',
    estimatedMinutes: 300, // clamped to hoursPerDay (2h -> 120m)
    priority: 'High',
  });
  assert.equal(state.weeklyPlan.length, 1);
  assert.equal(state.weeklyPlan[0].estimatedMinutes, 120);

  // Deduplicates identical active focus task
  const dup = scheduleFocusTaskInWeeklyPlanInState(state, {
    taskName: 'close skill gap: pytorch',
    description: 'Duplicate',
  });
  assert.equal(dup.weeklyPlan.length, 1);

  // Fill to 7 tasks including a Low priority slot, then schedule an 8th focus task
  for (let i = 2; i <= 7; i++) {
    state = scheduleFocusTaskInWeeklyPlanInState(state, {
      taskName: `Task ${i}`,
      description: 'Desc',
      priority: i === 4 ? 'Low' : 'High',
    });
  }
  assert.equal(state.weeklyPlan.length, 7);

  const replaced = scheduleFocusTaskInWeeklyPlanInState(state, {
    taskName: 'Priority Focus Task',
    description: 'Replaces lowest priority slot',
    priority: 'High',
  });
  assert.equal(replaced.weeklyPlan.length, 7);
  assert.equal(replaced.weeklyPlan[3].taskName, 'Priority Focus Task');
});

