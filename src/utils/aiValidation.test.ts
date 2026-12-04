import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateAgentResponse,
  validateCareerPrepResponse,
  validateCareerRecommendationsResponse,
  validateNextMoveResponse,
  validateProjectsResponse,
  validateRoadmapResponse,
  validateSkillGapResponse,
  validateWeeklyTasks,
} from './aiValidation';

test('validateCareerRecommendationsResponse validates structure and clamps match scores', () => {
  const result = validateCareerRecommendationsResponse({
    analysisOverview: 'Tailored to your CSE freshman profile and Python foundation.',
    recommendations: [
      {
        title: 'AI/ML Engineer',
        matchScore: 120,
        whyItMatches: 'Matches your Mathematics interest and Python skills.',
        profileEvidence: ['Python 3/5', 'Mathematics'],
        requiredSkills: ['Python', 'Linear Algebra', 'PyTorch'],
        educationalRequirements: 'B.Tech CSE',
        potentialProjects: ['Study Planner Classifier'],
        futureProgression: ['ML Intern', 'ML Engineer'],
        missingSkills: ['PyTorch'],
      },
    ],
  });

  assert.equal(result.recommendations.length, 1);
  assert.equal(result.recommendations[0].matchScore, 99);
  assert.deepEqual(result.recommendations[0].profileEvidence, ['Python 3/5', 'Mathematics']);
});

test('validateRoadmapResponse preserves completed tasks and falls back invalid phases safely', () => {
  const result = validateRoadmapResponse(
    {
      roadmapRationale: 'Starts with Python data stack before PyTorch.',
      milestones: [
        {
          phase: 'Foundation',
          title: 'Scientific Python',
          description: 'Master NumPy and Pandas',
          whyThisStage: 'Bridges basic Python to ML.',
          estimatedDuration: '2 weeks',
          tasks: ['Learn NumPy arrays', 'Build CSV analyzer'],
          resources: [{ title: 'NumPy Docs', type: 'Documentation', description: 'Official guide' }],
        },
      ],
    },
    ['Learn NumPy arrays']
  );

  assert.equal(result.milestones[0].tasks[0].completed, true);
  assert.equal(result.milestones[0].tasks[1].completed, false);
  assert.equal(result.milestones[0].whyThisStage, 'Bridges basic Python to ML.');

  const withEmptyTasks = validateRoadmapResponse({
    milestones: [
      {
        phase: 'Core skills',
        title: 'Mastering JavaScript ES6+ Fundamentals',
        description: 'Learn closures, promises, and modules.',
        tasks: [],
      },
    ],
  });
  assert.equal(withEmptyTasks.milestones.length, 1);
  assert.equal(withEmptyTasks.milestones[0].tasks.length, 1);
});

test('validateSkillGapResponse reconciles currentLevel against saved profile skills', () => {
  const result = validateSkillGapResponse(
    {
      summary: 'Strong scripting base; need ML libraries.',
      items: [
        {
          skill: 'Python',
          status: 'missing', // AI mistakenly marked missing even though profile has 3/5
          currentLevel: 0,
          targetLevel: 4,
          priority: 'High',
          priorityReasoning: 'Core language for AI/ML pipelines.',
          learningActivities: ['Write OOP modules'],
          practiceProject: 'CLI Task Tracker',
        },
      ],
    },
    [{ id: 'sk-1', name: 'Python', category: 'technical', proficiency: 3 }]
  );

  assert.equal(result.items[0].currentLevel, 3);
  assert.equal(result.items[0].status, 'developing');
  assert.equal(result.items[0].priorityReasoning, 'Core language for AI/ML pipelines.');
});

test('validateWeeklyTasks caps daily minutes to student availability', () => {
  const tasks = validateWeeklyTasks(
    [
      {
        day: 'Day 1 (Mon)',
        taskName: 'Study Linear Algebra',
        description: 'Vectors and matrices',
        estimatedMinutes: 300, // exceeds 2 hrs/day (120m)
        priority: 'High',
      },
    ],
    2
  );

  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].estimatedMinutes, 120);
});

test('validateAgentResponse enforces required reply and reasoning fields', () => {
  assert.throws(() => validateAgentResponse({ reply: 'Hi' }, 2), /missing answer or reasoning/i);

  const valid = validateAgentResponse(
    {
      reply: 'Focus on NumPy next.',
      whyUseful: 'Closes your primary data manipulation gap.',
      suggestedNextAction: 'Complete task 1 in Foundation.',
      groundedFactsUsed: ['Target: AI/ML Engineer', 'Python 3/5'],
      weeklyPlanTasks: [],
    },
    2
  );
  assert.deepEqual(valid.groundedFactsUsed, ['Target: AI/ML Engineer', 'Python 3/5']);
});

test('validateNextMoveResponse rejects empty payloads and normalizes unknown tab', () => {
  assert.throws(() => validateNextMoveResponse({}), /missing headline/i);
  const res = validateNextMoveResponse({
    headline: 'Analyze skill gaps now',
    rationale: 'You have not run a gap check yet.',
    actionLabel: 'Open Skills',
    targetTab: 'invalid_tab',
    estimatedTime: '20 mins',
  });
  assert.equal(res.targetTab, 'discover');
});

test('validateProjectsResponse generates deterministic githubGuide fallback and validates provided fields', () => {
  const projects = validateProjectsResponse(
    {
      projects: [
        {
          title: 'Campus Study Classifier',
          problemSolved: 'Organizes messy notes automatically.',
          proposedSolution: 'Builds a Python + scikit-learn CLI tagger.',
          technologies: ['Python', 'scikit-learn'],
          features: ['Auto tagging'],
          milestones: ['Data prep', 'Model eval'],
          learningOutcomes: ['Text classification'],
          portfolioValue: 'Shows applied NLP workflow.',
        },
        {
          title: 'ML Drift Monitor',
          problemSolved: 'Detects model accuracy drops.',
          proposedSolution: 'Tracks validation distributions over time.',
          githubGuide: {
            repoName: 'ml-drift-monitor',
            readmeSections: ['Overview', 'Setup', 'Evaluation Metrics'],
            showcaseTip: 'Pin live benchmark table at top of README.',
          },
        },
      ],
    },
    'Beginner'
  );

  assert.equal(projects.length, 2);
  assert.equal(projects[0].githubGuide?.repoName, 'campus-study-classifier');
  assert.ok((projects[0].githubGuide?.readmeSections.length ?? 0) >= 3);
  assert.equal(projects[1].githubGuide?.repoName, 'ml-drift-monitor');
  assert.equal(projects[1].githubGuide?.showcaseTip, 'Pin live benchmark table at top of README.');
});

test('validateAgentResponse validates optional recommendedAction deep-link safely', () => {
  const res = validateAgentResponse(
    {
      reply: 'Practice PyTorch via a small project.',
      whyUseful: 'Closes your highest priority skill gap.',
      suggestedNextAction: 'Build an image classifier.',
      recommendedAction: {
        label: 'Practice PyTorch in Studio',
        targetTab: 'projects',
        focusSkill: 'PyTorch',
      },
    },
    2
  );
  assert.deepEqual(res.recommendedAction, {
    label: 'Practice PyTorch in Studio',
    targetTab: 'projects',
    focusSkill: 'PyTorch',
  });

  const invalidTabRes = validateAgentResponse(
    {
      reply: 'Review prep.',
      whyUseful: 'Improves readiness.',
      recommendedAction: { label: 'Bad', targetTab: 'nonexistent' },
    },
    2
  );
  assert.equal(invalidTabRes.recommendedAction, undefined);
});

test('validateCareerPrepResponse enforces resume/linkedin completeness and sanitizes interview prep', () => {
  assert.throws(
    () => validateCareerPrepResponse({ resumeSummary: 'Only summary' }, 'AI/ML Engineer'),
    /incomplete/i
  );

  const kit = validateCareerPrepResponse(
    {
      resumeHeadline: 'First-Year CSE Student | Python & ML Foundations',
      resumeSummary: 'Computer science freshman building foundational Python and ML projects.',
      resumeBullets: ['Built Python CLI study planner automating weekly task tracking.'],
      resumeImprovements: ['Save and document one scikit-learn evaluation repository on GitHub.'],
      linkedinHeadline: 'B.Tech CSE Student · Python & Applied ML Learner',
      linkedinAbout: 'First-year B.Tech CSE student focused on foundational math and Python projects.',
      interviewQuestions: [
        {
          question: 'How would you evaluate a classification model beyond accuracy?',
          category: 'Technical',
          whyAsked: 'Tests core ML evaluation reasoning.',
          answerFramework: 'Discuss precision, recall, F1, and class imbalance trade-offs.',
        },
        {
          question: 'Walk through your study planner design.',
          category: 'Project',
          whyAsked: 'Evaluates ownership of student work.',
          answerFramework: 'Explain structure, edge cases handled, and next iteration.',
        },
      ],
    },
    'AI/ML Engineer'
  );

  assert.equal(kit.targetCareer, 'AI/ML Engineer');
  assert.equal(kit.interviewQuestions.length, 2);
  assert.equal(kit.interviewQuestions[1].category, 'Project');
});

test('validateAgentResponse validates optional suggestedMilestone and preserves backward compatibility', () => {
  const withMilestone = validateAgentResponse(
    {
      reply: 'Build a linear algebra refresher milestone.',
      whyUseful: 'Supports PyTorch tensor operations.',
      suggestedNextAction: 'Review matrix multiplication.',
      suggestedMilestone: {
        phase: 'Core skills',
        title: 'Matrix & Vector Foundations',
        description: 'Essential linear algebra for ML.',
        estimatedDuration: '1 week',
        tasks: ['Review dot products', 'Implement matrix ops in NumPy'],
      },
    },
    2
  );

  assert.equal(withMilestone.suggestedMilestone?.phase, 'Core skills');
  assert.equal(withMilestone.suggestedMilestone?.title, 'Matrix & Vector Foundations');
  assert.equal(withMilestone.suggestedMilestone?.tasks.length, 2);

  const withIncompleteMilestone = validateAgentResponse(
    {
      reply: 'Keep learning.',
      whyUseful: 'Builds momentum.',
      suggestedMilestone: { title: 'No tasks milestone', tasks: [] },
    },
    2
  );
  assert.equal(withIncompleteMilestone.suggestedMilestone, undefined);
});

test('validateRoadmapResponse issues unique milestone and task IDs across rapid consecutive calls', () => {
  const first = validateRoadmapResponse({
    milestones: [
      {
        phase: 'Foundation',
        title: 'Milestone A',
        description: 'Desc A',
        tasks: ['Task A1'],
      },
    ],
  });
  const second = validateRoadmapResponse({
    milestones: [
      {
        phase: 'Foundation',
        title: 'Milestone B',
        description: 'Desc B',
        tasks: ['Task B1'],
      },
    ],
  });
  assert.notEqual(first.milestones[0].id, second.milestones[0].id);
  assert.notEqual(first.milestones[0].tasks[0].id, second.milestones[0].tasks[0].id);
});

