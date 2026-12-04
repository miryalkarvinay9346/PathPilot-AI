import test from 'node:test';
import assert from 'node:assert/strict';
import { parseStoredStateJson } from './storage';

test('parseStoredStateJson returns demo profile cleanly when storage is missing (null)', () => {
  const result = parseStoredStateJson(null);
  assert.equal(result.warning, undefined);
  assert.equal(result.state.profile?.name, 'Alex');
  assert.equal(result.state.isDemoProfile, true);
});

test('parseStoredStateJson recovers safely from invalid JSON and primitive/array payloads', () => {
  for (const corrupt of ['{bad json', 'null', '[]', '"hello"', '123', '{}']) {
    const result = parseStoredStateJson(corrupt);
    assert.ok(result.warning, `Expected warning for payload: ${corrupt}`);
    assert.equal(result.state.profile?.name, 'Alex');
  }
});

test('parseStoredStateJson sanitizes partially corrupted nested arrays without crashing', () => {
  const partialCorrupt = JSON.stringify({
    profile: {
      name: 'Priya',
      educationLevel: 'Undergraduate',
      academicYear: 'Second Year',
      branch: 'B.Tech CSE',
      favoriteSubjects: ['Algorithms'],
      interests: ['AI'],
      skills: [{ id: 'sk-1', name: 'Python', category: 'technical', proficiency: 4 }],
      strengths: ['Analytical Thinking'],
      careerInterests: ['AI/ML Engineer'],
      targetCareer: 'AI/ML Engineer',
      hoursPerDay: 3,
    },
    roadmap: [
      { id: 'broken-no-tasks', title: 'Missing tasks field' },
      {
        id: 'ms-valid',
        phase: 'Foundation',
        title: 'Valid Milestone',
        description: 'Desc',
        estimatedDuration: '1 week',
        tasks: [{ id: 't1', title: 'Task 1', completed: true }],
      },
    ],
    skillGap: { items: 'not-an-array' },
    projects: ['not-an-object'],
    weeklyPlan: [null, { taskName: 'Read docs', estimatedMinutes: 45, priority: 'High' }],
    nextBestMove: { headline: '' },
  });

  const result = parseStoredStateJson(partialCorrupt);
  assert.ok(result.warning);
  assert.equal(result.state.profile?.name, 'Priya');
  assert.equal(result.state.roadmap.length, 1);
  assert.equal(result.state.roadmap[0].title, 'Valid Milestone');
  assert.equal(result.state.skillGap, null);
  assert.equal(result.state.projects.length, 0);
  assert.equal(result.state.weeklyPlan.length, 1);
  assert.equal(result.state.nextBestMove, null);
});

test('parseStoredStateJson preserves valid CareerPrep, reminders, custom opportunities, githubGuide, and agent proposals', () => {
  const validExtended = JSON.stringify({
    profile: {
      name: 'Riya',
      educationLevel: 'Class 10 Graduate (Starting High School / Stream Selection)',
      academicYear: 'Completed Class 10',
      branch: 'Science & Computing',
      favoriteSubjects: ['Mathematics'],
      interests: ['Programming'],
      skills: [{ id: 's1', name: 'Scratch', category: 'technical', proficiency: 3 }],
      strengths: ['Curiosity'],
      careerInterests: [],
      targetCareer: '',
      hoursPerDay: 1.5,
    },
    roadmapSkillSnapshot: 'scratch:3',
    projects: [
      {
        id: 'proj-1',
        title: 'Study Tracker',
        difficulty: 'Beginner',
        problemSolved: 'Track homework',
        proposedSolution: 'Build Python script',
        technologies: ['Python'],
        features: ['Timer'],
        milestones: ['CLI MVP'],
        learningOutcomes: ['File I/O'],
        portfolioValue: 'Clean beginner repo',
        saved: true,
        githubGuide: {
          repoName: 'study-tracker',
          readmeSections: ['Overview', 'Usage'],
          showcaseTip: 'Add sample terminal screenshot.',
        },
      },
    ],
    opportunityTracking: {
      bookmarkedIds: ['opp-custom-1'],
      statusById: { 'opp-custom-1': 'Preparing' },
      reminderById: { 'opp-custom-1': '2026-07-01', bad: 'not-a-date' },
      notesById: { 'opp-custom-1': 'Draft essay first' },
      customOpportunities: [
        {
          id: 'opp-custom-1',
          name: 'National Coding Olympiad',
          category: 'Coding Competition',
          description: 'Annual student algorithmic contest.',
          eligibility: 'High school & college students',
          requiredSkills: ['Problem Solving'],
          deadline: '2026-07-10',
          applicationUrl: 'https://olympiad.example.org',
          isSampleData: false,
          sourceNote: 'Student added',
        },
      ],
    },
    careerPrep: {
      targetCareer: 'Software Developer',
      generatedAt: '2026-01-01T00:00:00Z',
      resumeHeadline: 'Aspiring Developer',
      resumeSummary: 'Enthusiastic student learner.',
      resumeBullets: ['Built study tracker script in Python.'],
      resumeImprovements: ['Publish code with README.'],
      linkedinHeadline: 'Student Developer',
      linkedinAbout: 'Learning foundational programming.',
      interviewQuestions: [
        {
          question: 'Explain your study tracker logic.',
          category: 'Project',
          whyAsked: 'Checks clarity.',
          answerFramework: 'Walk through inputs and outputs.',
        },
      ],
    },
    chatMessages: [
      {
        id: 'm1',
        role: 'assistant',
        content: 'Start with Discover Careers.',
        timestamp: '2026-01-01T00:00:00Z',
        recommendedAction: { label: 'Open Discover', targetTab: 'discover' },
        weeklyPlanApplied: false,
        suggestedWeeklyPlan: [
          {
            id: 'wk-s-1',
            day: 'Day 1',
            taskName: 'Explore careers',
            description: 'Compare paths',
            estimatedMinutes: 30,
            priority: 'High',
            completed: false,
          },
        ],
      },
    ],
  });

  const parsed = parseStoredStateJson(validExtended);
  assert.equal(parsed.warning, undefined);
  assert.equal(parsed.state.roadmapSkillSnapshot, 'scratch:3');
  assert.equal(parsed.state.projects[0].githubGuide?.repoName, 'study-tracker');
  assert.equal(parsed.state.opportunityTracking.reminderById?.['opp-custom-1'], '2026-07-01');
  assert.equal(parsed.state.opportunityTracking.reminderById?.bad, undefined);
  assert.equal(parsed.state.opportunityTracking.customOpportunities?.length, 1);
  assert.equal(parsed.state.careerPrep?.targetCareer, 'Software Developer');
  assert.equal(parsed.state.chatMessages[0].recommendedAction?.targetTab, 'discover');
  assert.equal(parsed.state.chatMessages[0].suggestedWeeklyPlan?.length, 1);
});

test('parseStoredStateJson drops prototype-pollution dictionary keys and preserves agent milestone proposals', () => {
  const rawJson = `{
    "profile": {
      "name": "Alex",
      "educationLevel": "Undergraduate",
      "academicYear": "First Year",
      "branch": "CSE",
      "hoursPerDay": 2
    },
    "opportunityTracking": {
      "bookmarkedIds": [],
      "statusById": { "__proto__": "Applied", "opp-sample-1": "Interested" },
      "notesById": { "constructor": "bad", "opp-sample-1": "Good match" },
      "reminderById": { "prototype": "2026-07-01", "opp-sample-1": "2026-07-02" }
    },
    "chatMessages": [
      {
        "id": "m-ms",
        "role": "assistant",
        "content": "Try this milestone.",
        "timestamp": "2026-01-01T00:00:00Z",
        "milestoneApplied": false,
        "suggestedMilestone": {
          "phase": "Core skills",
          "title": "FastAPI Basics",
          "description": "Learn REST APIs.",
          "estimatedDuration": "1 week",
          "tasks": ["Build /health route"]
        }
      }
    ]
  }`;

  const parsed = parseStoredStateJson(rawJson);
  assert.equal(parsed.warning, undefined);
  assert.equal(Object.hasOwn(parsed.state.opportunityTracking.statusById, '__proto__'), false);
  assert.equal(parsed.state.opportunityTracking.statusById['opp-sample-1'], 'Interested');
  assert.equal(Object.hasOwn(parsed.state.opportunityTracking.notesById ?? {}, 'constructor'), false);
  assert.equal(Object.hasOwn(parsed.state.opportunityTracking.reminderById ?? {}, 'prototype'), false);
  assert.equal(parsed.state.chatMessages[0].suggestedMilestone?.title, 'FastAPI Basics');
  assert.equal(parsed.state.chatMessages[0].milestoneApplied, false);
});

