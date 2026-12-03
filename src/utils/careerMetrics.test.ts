import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoInitialState } from '../data/demoData';
import {
  buildContextSummaryPayload,
  calculateCareerReadiness,
  calculateCareerReadinessBreakdown,
  calculateRoadmapProgress,
  calculateSkillMetrics,
  calculateWeeklyProgress,
  computeLocalNextBestMove,
  computeSkillSnapshotSignature,
  scoreOpportunityMatch,
  validateOnboardingStep,
} from './careerMetrics';
import type {
  Opportunity,
  ProjectIdea,
  RoadmapMilestone,
  SkillGapAnalysis,
  StudentProfile,
  WeeklyTask,
} from '../types';

const sampleProfile: StudentProfile = {
  name: 'Alex',
  educationLevel: 'Undergraduate',
  academicYear: 'First Year',
  branch: 'B.Tech Computer Science & Engineering',
  favoriteSubjects: ['Mathematics', 'Programming'],
  interests: ['AI', 'Programming', 'Problem Solving'],
  skills: [
    { id: 's1', name: 'Python', category: 'technical', proficiency: 3 },
    { id: 's2', name: 'C Basics', category: 'technical', proficiency: 2 },
    { id: 's3', name: 'HTML', category: 'technical', proficiency: 3 },
  ],
  strengths: ['Analytical Thinking'],
  careerInterests: ['AI/ML Engineer'],
  targetCareer: 'AI/ML Engineer',
  hoursPerDay: 2,
};

test('calculateRoadmapProgress computes completed counts and phase breakdown', () => {
  const milestones: RoadmapMilestone[] = [
    {
      id: 'm1',
      phase: 'Foundation',
      title: 'Python & Linear Algebra',
      description: 'Core foundation',
      estimatedDuration: '3 weeks',
      tasks: [
        { id: 't1', title: 'Learn NumPy', completed: true },
        { id: 't2', title: 'Matrix operations', completed: false },
      ],
      resources: [],
    },
    {
      id: 'm2',
      phase: 'Core skills',
      title: 'Supervised ML',
      description: 'Regression and classification',
      estimatedDuration: '4 weeks',
      tasks: [
        { id: 't3', title: 'Build linear regression', completed: true },
        { id: 't4', title: 'Evaluate models', completed: true },
      ],
      resources: [],
    },
  ];

  const result = calculateRoadmapProgress(milestones);
  assert.equal(result.completedTasks, 3);
  assert.equal(result.totalTasks, 4);
  assert.equal(result.percentage, 75);
  assert.equal(result.phaseStats[0].phase, 'Foundation');
  assert.equal(result.phaseStats[0].percentage, 50);
  assert.equal(result.phaseStats[1].percentage, 100);
});

test('calculateSkillMetrics handles both profile-only and analyzed skill gaps', () => {
  const initial = calculateSkillMetrics(sampleProfile, null);
  assert.equal(initial.completedSkillsCount, 2); // Python (3) and HTML (3)
  assert.equal(initial.remainingSkillsCount, 1); // C Basics (2)

  const gap: SkillGapAnalysis = {
    targetCareer: 'AI/ML Engineer',
    analyzedAt: '2026-01-01T00:00:00.000Z',
    summary: 'Summary',
    items: [
      {
        id: '1',
        skill: 'Python',
        status: 'existing',
        currentLevel: 4,
        targetLevel: 4,
        priority: 'High',
        learningActivities: [],
        practiceProject: 'CLI',
      },
      {
        id: '2',
        skill: 'PyTorch',
        status: 'missing',
        currentLevel: 1,
        targetLevel: 4,
        priority: 'High',
        learningActivities: [],
        practiceProject: 'Classifier',
      },
    ],
  };

  const analyzed = calculateSkillMetrics(sampleProfile, gap);
  assert.equal(analyzed.completedSkillsCount, 1);
  assert.equal(analyzed.remainingSkillsCount, 1);
  assert.equal(analyzed.averageProficiency, 2.5);
});

test('calculateCareerReadiness reflects completed tasks, saved projects, and weekly tasks', () => {
  const baseReadiness = calculateCareerReadiness(sampleProfile, [], null, [], []);
  assert.ok(baseReadiness > 0 && baseReadiness < 50);

  const savedProj: ProjectIdea = {
    id: 'p1',
    title: 'Classifier',
    difficulty: 'Beginner',
    problemSolved: 'Classify data',
    proposedSolution: 'Train model',
    technologies: ['Python'],
    features: ['API'],
    milestones: ['Step 1'],
    learningOutcomes: ['ML'],
    portfolioValue: 'High',
    saved: true,
  };

  const weekly: WeeklyTask[] = [
    {
      id: 'w1',
      day: 'Day 1',
      taskName: 'Study NumPy',
      description: 'Arrays',
      estimatedMinutes: 60,
      priority: 'High',
      completed: true,
    },
  ];

  const boostedReadiness = calculateCareerReadiness(sampleProfile, [], null, [savedProj], weekly);
  assert.ok(boostedReadiness > baseReadiness);
});

test('calculateCareerReadinessBreakdown exposes 4 exact weighted factors and boost CTA', () => {
  const breakdown = calculateCareerReadinessBreakdown(sampleProfile, [], null, [], []);
  assert.equal(breakdown.components.length, 4);
  const sum = breakdown.components.reduce((acc, c) => acc + c.score, 0);
  const maxSum = breakdown.components.reduce((acc, c) => acc + c.maxScore, 0);
  assert.equal(maxSum, 100);
  assert.equal(breakdown.total, sum);
  assert.equal(breakdown.topBoostRecommendation.targetTab, 'skills');

  const noTarget = calculateCareerReadinessBreakdown(
    { ...sampleProfile, targetCareer: '' },
    [],
    null,
    [],
    []
  );
  assert.equal(noTarget.topBoostRecommendation.targetTab, 'discover');
});

test('computeSkillSnapshotSignature normalizes skill names and order deterministically', () => {
  const sigA = computeSkillSnapshotSignature([
    { id: '1', name: 'Python', category: 'technical', proficiency: 3 },
    { id: '2', name: 'SQL', category: 'technical', proficiency: 2 },
  ]);
  const sigB = computeSkillSnapshotSignature([
    { id: 'x', name: ' sql ', category: 'technical', proficiency: 2 },
    { id: 'y', name: 'PYTHON', category: 'technical', proficiency: 3 },
  ]);
  assert.equal(sigA, sigB);
});

test('computeLocalNextBestMove guides undecided students to Discover Careers and progressing students forward', () => {
  const state = createDemoInitialState();
  state.profile = { ...state.profile!, targetCareer: '' };
  state.careerRecommendations = [];
  const undecidedMove = computeLocalNextBestMove(state);
  assert.equal(undecidedMove.targetTab, 'discover');

  const withProgress = createDemoInitialState();
  withProgress.careerRecommendations = [
    {
      id: 'c1',
      title: 'AI/ML Engineer',
      matchScore: 90,
      whyItMatches: 'Great match',
      requiredSkills: ['Python', 'PyTorch'],
      educationalRequirements: 'B.Tech CSE',
      potentialProjects: ['Study Tagger'],
      futureProgression: ['ML Intern'],
      missingSkills: ['PyTorch'],
    },
  ];
  withProgress.roadmap = [
    {
      id: 'ms1',
      phase: 'Foundation',
      title: 'Python Core',
      description: 'Core skills',
      estimatedDuration: '2 weeks',
      tasks: [{ id: 't1', title: 'Task 1', completed: false }],
      resources: [],
    },
  ];
  withProgress.skillGap = {
    targetCareer: 'AI/ML Engineer',
    analyzedAt: '2026-01-01T00:00:00Z',
    summary: 'Gap summary',
    items: [
      {
        id: 'sg1',
        skill: 'PyTorch',
        status: 'missing',
        currentLevel: 0,
        targetLevel: 4,
        priority: 'High',
        learningActivities: [],
        practiceProject: 'Image Classifier',
      },
    ],
  };

  const nextAfterGap = computeLocalNextBestMove(withProgress);
  assert.equal(nextAfterGap.targetTab, 'projects');

  const enrichedContext = buildContextSummaryPayload(withProgress);
  assert.equal(enrichedContext.readinessBreakdown.total > 0, true);
  assert.equal(enrichedContext.hasCareerPrep, false);
});

test('scoreOpportunityMatch ranks matched skills accurately', () => {
  const opp: Opportunity = {
    id: 'o1',
    name: 'AI Campus Buildathon',
    category: 'Buildathon',
    description: 'Student AI and Python buildathon for beginners',
    eligibility: 'Undergraduates',
    requiredSkills: ['Python', 'TensorFlow'],
    deadline: null,
    applicationUrl: null,
    isSampleData: true,
    sourceNote: 'Sample',
  };

  const result = scoreOpportunityMatch(opp, sampleProfile);
  assert.deepEqual(result.matchedSkills, ['Python']);
  assert.deepEqual(result.missingSkills, ['TensorFlow']);
  assert.ok(result.matchScore >= 60);
});

test('calculateWeeklyProgress totals completed tasks and minutes', () => {
  const tasks: WeeklyTask[] = [
    { id: '1', day: 'Day 1', taskName: 'A', description: 'd', estimatedMinutes: 60, priority: 'High', completed: true },
    { id: '2', day: 'Day 2', taskName: 'B', description: 'd', estimatedMinutes: 45, priority: 'Medium', completed: false },
  ];
  const res = calculateWeeklyProgress(tasks);
  assert.equal(res.completed, 1);
  assert.equal(res.total, 2);
  assert.equal(res.percentage, 50);
  assert.equal(res.totalMinutes, 105);
  assert.equal(res.completedMinutes, 60);
});

test('validateOnboardingStep enforces required fields on each step', () => {
  const emptyDraft = {
    name: '',
    educationLevel: '',
    academicYear: '',
    branch: '',
    favoriteSubjects: [],
    interests: [],
    skills: [],
    strengths: [],
    careerInterests: [],
    targetCareer: '',
    hoursPerDay: 2,
  };

  const step1Errs = validateOnboardingStep(1, emptyDraft);
  assert.ok(step1Errs.name);
  assert.ok(step1Errs.branch);

  const step2Errs = validateOnboardingStep(2, emptyDraft);
  assert.ok(step2Errs.favoriteSubjects);
  assert.ok(step2Errs.interests);

  const step3Errs = validateOnboardingStep(3, { ...emptyDraft, hoursPerDay: 20 });
  assert.ok(step3Errs.skills);
  assert.ok(step3Errs.careerInterests);
  assert.ok(step3Errs.hoursPerDay);
});
