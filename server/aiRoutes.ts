import { Router } from 'express';
import { ThinkingLevel, Type } from '@google/genai';
import type { ProjectDifficulty } from '../src/types.ts';
import {
  validateAgentResponse,
  validateCareerPrepResponse,
  validateCareerRecommendationsResponse,
  validateNextMoveResponse,
  validateProjectsResponse,
  validateRoadmapResponse,
  validateSkillGapResponse,
  validateWeeklyTasks,
} from '../src/utils/aiValidation.ts';
import {
  INPUT_LIMITS,
  sanitizeChatHistory,
  sanitizeStringList,
  sanitizeText,
  validateAgentMessageInput,
} from '../src/utils/inputSecurity.ts';
import {
  generateWithRetry,
  MODEL_NAME,
  parseJsonSafe,
  PROMPT_INJECTION_GUARD,
  withProfileContext,
  wrapUntrustedData,
} from './geminiService.ts';

export function createAiRouter(): Router {
  const router = Router();

  // 1. Your Next Best Move
  router.post(
    '/next-move',
    withProfileContext('A valid student profile is required.', async ({ ai, contextJson, res }) => {
      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: `Analyze this student's saved Career OS state and determine the single highest-impact next action they should take right now.
Explicitly cite at least two concrete facts from their saved state (for example: readinessBreakdown scores, current skill proficiencies, roadmap completion percentage, saved projects, hoursPerDay, or tracked opportunities/reminders) in your rationale so the advice feels unmistakably tailored to them.

${wrapUntrustedData('student_context', contextJson)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `You are PathPilot AI, an intelligent Career Operating System for students. Ground every word strictly in the provided student profile and progress. Never invent facts not present in the context. Choose targetTab strictly from: dashboard, discover, roadmap, skills, projects, opportunities, prep, agent, profile. ${PROMPT_INJECTION_GUARD}`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING, description: 'Clear 6-12 word action headline.' },
              rationale: {
                type: Type.STRING,
                description:
                  '2-3 sentences explaining specifically why this is the next best move given their profile, skill gaps, and progress.',
              },
              actionLabel: { type: Type.STRING, description: 'Concise 2-4 word CTA button label.' },
              targetTab: {
                type: Type.STRING,
                description:
                  'One of: discover, roadmap, skills, projects, opportunities, prep, agent, profile.',
              },
              estimatedTime: {
                type: Type.STRING,
                description: 'Realistic time estimate matching their daily hours.',
              },
            },
            required: ['headline', 'rationale', 'actionLabel', 'targetTab', 'estimatedTime'],
          },
        },
      });

      const parsed = parseJsonSafe(response.text, 'generating next best move');
      const validated = validateNextMoveResponse(parsed);

      res.json({
        ...validated,
        generatedAt: new Date().toISOString(),
      });
    })
  );

  // 2. Career Discovery (3 personalized recommendations with explicit reasoning & profile evidence)
  router.post(
    '/discover-careers',
    withProfileContext(
      'Student profile is required for career discovery.',
      async ({ ai, contextJson, res }) => {
        const response = await generateWithRetry(ai, {
          model: MODEL_NAME,
          contents: `Analyze this student's saved profile and progress, then recommend exactly 3 tailored career paths.
Requirements:
- Reference the student's actual academic year, branch/stream, favorite subjects, interests, strengths, existing skill proficiencies (e.g., Python 3/5), and daily hours.
- If they already listed careerInterests or a targetCareer, evaluate it rigorously alongside 2 strong complementary or adjacent alternatives.
- Explain the reasoning clearly in "whyItMatches" (why this specific student fits this role better than generic options) and provide concrete "profileEvidence" bullets linking their exact saved attributes to each role.

${wrapUntrustedData('student_context', contextJson)}`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction: `You are PathPilot AI, an expert academic and career strategist for intermediate and undergraduate students. Avoid generic career brochure descriptions. Every recommendation must explicitly trace back to the student's actual saved subjects, skills, strengths, and study budget. ${PROMPT_INJECTION_GUARD}`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                analysisOverview: {
                  type: Type.STRING,
                  description:
                    '2 concise sentences explaining how the student’s specific profile signals shaped these 3 career recommendations.',
                },
                recommendations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      matchScore: { type: Type.INTEGER, description: 'Fit score between 65 and 99.' },
                      whyItMatches: {
                        type: Type.STRING,
                        description:
                          '3-4 sentences explaining the specific reasoning connecting this student’s academic level, subjects, strengths, and skill levels to this career.',
                      },
                      profileEvidence: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                        description:
                          '2-4 short evidence statements citing exact profile attributes (e.g., "Python (3/5) + Mathematics favorite subject").',
                      },
                      requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                      educationalRequirements: { type: Type.STRING },
                      potentialProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
                      futureProgression: { type: Type.ARRAY, items: { type: Type.STRING } },
                      missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: [
                      'title',
                      'matchScore',
                      'whyItMatches',
                      'profileEvidence',
                      'requiredSkills',
                      'educationalRequirements',
                      'potentialProjects',
                      'futureProgression',
                      'missingSkills',
                    ],
                  },
                },
              },
              required: ['analysisOverview', 'recommendations'],
            },
          },
        });

        const parsed = parseJsonSafe(response.text, 'generating career recommendations');
        const validated = validateCareerRecommendationsResponse(parsed);
        res.json(validated);
      }
    )
  );

  // 3. Dynamic Career Roadmap (6 phases + rationale + revision awareness)
  router.post(
    '/roadmap',
    withProfileContext('Student profile is required.', async ({ body, profile, ai, contextJson, res }) => {
      const targetCareer = sanitizeText(
        body.targetCareer ?? profile.targetCareer,
        INPUT_LIMITS.CAREER_MAX
      );
      if (!targetCareer) {
        res.status(400).json({ error: 'Please select a valid target career first.' });
        return;
      }

      const isRevision = Boolean(body.isRevision);
      const completedTaskTitles = sanitizeStringList(body.completedTaskTitles, 40, 140);

      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: `${isRevision ? 'Revise and adapt' : 'Generate'} a personalized, student-paced career roadmap for the target career provided below.
Organize milestones cleanly across all 6 phases in order:
1. Foundation
2. Core skills
3. Advanced skills
4. Practical projects
5. Portfolio development
6. Career preparation

Personalization rules:
- Calibrate durations and task depth to the student's exact academic year, existing skill proficiencies, identified skill gaps, and hoursPerDay availability.
- Do not waste time re-teaching basics they already have at 3/5+ proficiency—build directly on their existing strengths while bridging missing skills.
- ${isRevision && completedTaskTitles.length > 0 ? 'Acknowledge and preserve continuity with the completed task titles provided below and adapt upcoming milestones accordingly.' : ''}
- Provide 1-2 rich milestones per phase (6 to 9 milestones total). Each milestone needs 3-4 concrete tasks, 2-3 accurate learning resources (no invented URLs), and a "whyThisStage" explanation of why this milestone is sequenced here for this student.

${wrapUntrustedData('student_target_career', targetCareer)}
${completedTaskTitles.length > 0 ? wrapUntrustedData('student_completed_tasks', JSON.stringify(completedTaskTitles)) : ''}
${wrapUntrustedData('student_context', contextJson)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `You are PathPilot AI. Create practical, student-paced milestones calibrated to the student's exact academic year, current skills, and daily hours. Phase must be strictly one of: "Foundation", "Core skills", "Advanced skills", "Practical projects", "Portfolio development", "Career preparation". ${PROMPT_INJECTION_GUARD}`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              roadmapRationale: {
                type: Type.STRING,
                description:
                  '2-3 sentences explaining why this roadmap is paced and sequenced this way for the student’s current year, existing skills, and daily hours.',
              },
              milestones: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phase: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    whyThisStage: {
                      type: Type.STRING,
                      description:
                        '1-2 sentences explaining why this milestone matters at this stage given the student’s existing skills and gaps.',
                    },
                    estimatedDuration: { type: Type.STRING },
                    tasks: {
                      type: Type.ARRAY,
                      description: 'Required list of 3 to 4 concrete non-empty checklist tasks.',
                      items: { type: Type.STRING },
                    },
                    resources: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          title: { type: Type.STRING },
                          type: { type: Type.STRING },
                          description: { type: Type.STRING },
                        },
                        required: ['title', 'type', 'description'],
                      },
                    },
                  },
                  required: [
                    'phase',
                    'title',
                    'description',
                    'whyThisStage',
                    'estimatedDuration',
                    'tasks',
                    'resources',
                  ],
                },
              },
            },
            required: ['roadmapRationale', 'milestones'],
          },
        },
      });

      const parsed = parseJsonSafe(response.text, 'generating career roadmap');
      const validated = validateRoadmapResponse(parsed, completedTaskTitles);
      res.json({ targetCareer, ...validated });
    })
  );

  // 4. Intelligent Skill Gap Analyzer (reconciled with profile skills + priority reasoning)
  router.post(
    '/skill-gap',
    withProfileContext('Student profile is required.', async ({ body, profile, ai, contextJson, res }) => {
      const targetCareer = sanitizeText(
        body.targetCareer ?? profile.targetCareer,
        INPUT_LIMITS.CAREER_MAX
      );
      if (!targetCareer) {
        res.status(400).json({ error: 'Please select a valid target career first.' });
        return;
      }

      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: `Compare this student's saved skills, proficiencies (scale 1-5), completed roadmap work, and saved projects against the technical and non-technical requirements for the target career below.
Include both skills they already possess ("existing" or "developing", matching their exact saved proficiency) and essential missing skills ("missing", currentLevel 0).
Produce 8 to 10 prioritized skill entries. For each skill, explain WHY it has that priority ("priorityReasoning") for a student at their exact academic year and daily study hours, plus concrete learning activities and a practice project.

${wrapUntrustedData('student_target_career', targetCareer)}
${wrapUntrustedData('student_context', contextJson)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `You are PathPilot AI. Perform a precise, personalized skill-gap analysis. Use status strictly from: "existing", "developing", "missing". Use priority strictly from: "High", "Medium", "Low". Match currentLevel to the student's actual saved proficiency (or 0 if missing). ${PROMPT_INJECTION_GUARD}`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description:
                  '2-3 sentences summarizing how the student’s current skills transfer to the target career and the highest-leverage gaps to close first.',
              },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    skill: { type: Type.STRING },
                    status: { type: Type.STRING },
                    currentLevel: { type: Type.INTEGER },
                    targetLevel: { type: Type.INTEGER },
                    priority: { type: Type.STRING },
                    priorityReasoning: {
                      type: Type.STRING,
                      description:
                        '1-2 sentences explaining why this skill is rated High/Medium/Low priority for this student right now.',
                    },
                    learningActivities: { type: Type.ARRAY, items: { type: Type.STRING } },
                    practiceProject: { type: Type.STRING },
                  },
                  required: [
                    'skill',
                    'status',
                    'currentLevel',
                    'targetLevel',
                    'priority',
                    'priorityReasoning',
                    'learningActivities',
                    'practiceProject',
                  ],
                },
              },
            },
            required: ['summary', 'items'],
          },
        },
      });

      const parsed = parseJsonSafe(response.text, 'analyzing skill gaps');
      const validated = validateSkillGapResponse(parsed, profile.skills);
      res.json({
        targetCareer,
        analyzedAt: new Date().toISOString(),
        ...validated,
      });
    })
  );

  // 5. AI Project Studio
  router.post(
    '/projects',
    withProfileContext('Student profile is required.', async ({ body, profile, ai, contextJson, res }) => {
      const rawDiff = typeof body.difficulty === 'string' ? body.difficulty.trim() : 'Beginner';
      const difficulty: ProjectDifficulty = ['Beginner', 'Intermediate', 'Advanced'].includes(
        rawDiff
      )
        ? (rawDiff as ProjectDifficulty)
        : 'Beginner';
      const focusTopic = sanitizeText(body.focusTopic, INPUT_LIMITS.FOCUS_TOPIC_MAX);
      const missingSkills = sanitizeStringList(body.missingSkills, 20, INPUT_LIMITS.SKILL_NAME_MAX);
      const targetLabel = sanitizeText(profile.targetCareer, INPUT_LIMITS.CAREER_MAX) || 'Software & AI';

      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: `Design 3 distinct, practical portfolio project ideas at the "${difficulty}" difficulty level for this student pursuing the target career below.
Scope each project realistically for their ${profile.hoursPerDay} hr/day schedule and academic year, avoid duplicating any project already in savedProjects, and include concrete GitHub repository & README showcase guidance in "githubGuide".

${wrapUntrustedData('student_target_career', targetLabel)}
${focusTopic ? wrapUntrustedData('student_focus_topic', focusTopic) : ''}
${missingSkills.length > 0 ? wrapUntrustedData('student_missing_skills', JSON.stringify(missingSkills)) : ''}
${wrapUntrustedData('student_context', contextJson)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `You are PathPilot AI Project Studio. Generate realistic, buildable student projects grounded in the student's current skills, roadmap stage, and target career, with clear problem statements, solutions, features, milestones, learning outcomes, portfolio value, and GitHub showcase guidance. ${PROMPT_INJECTION_GUARD}`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              projects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    problemSolved: { type: Type.STRING },
                    proposedSolution: { type: Type.STRING },
                    technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                    features: { type: Type.ARRAY, items: { type: Type.STRING } },
                    milestones: { type: Type.ARRAY, items: { type: Type.STRING } },
                    learningOutcomes: { type: Type.ARRAY, items: { type: Type.STRING } },
                    portfolioValue: { type: Type.STRING },
                    githubGuide: {
                      type: Type.OBJECT,
                      properties: {
                        repoName: {
                          type: Type.STRING,
                          description: 'Clean lowercase kebab-case repository slug.',
                        },
                        readmeSections: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                          description: '4 essential sections for a strong student GitHub README.',
                        },
                        showcaseTip: {
                          type: Type.STRING,
                          description: 'Practical tip for presenting this repo to recruiters/mentors.',
                        },
                      },
                      required: ['repoName', 'readmeSections', 'showcaseTip'],
                    },
                  },
                  required: [
                    'title',
                    'problemSolved',
                    'proposedSolution',
                    'technologies',
                    'features',
                    'milestones',
                    'learningOutcomes',
                    'portfolioValue',
                    'githubGuide',
                  ],
                },
              },
            },
            required: ['projects'],
          },
        },
      });

      const parsed = parseJsonSafe(response.text, 'generating project recommendations');
      const projects = validateProjectsResponse(parsed, difficulty);
      res.json({ projects });
    })
  );

  // 6. Weekly Action Planner
  router.post(
    '/weekly-plan',
    withProfileContext('Student profile is required.', async ({ profile, ai, contextJson, res }) => {
      const hoursPerDay = profile.hoursPerDay;

      const response = await generateWithRetry(ai, {
        model: MODEL_NAME,
        contents: `Generate a realistic 7-day weekly career action plan tailored strictly to this student's ${hoursPerDay} hour(s)/day availability (${Math.round(hoursPerDay * 60)} minutes max per day).
Connect tasks directly to their target career, uncompleted roadmap tasks, and priority skill gaps.

${wrapUntrustedData('student_context', contextJson)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `You are PathPilot AI. Create exactly 7 daily tasks (Day 1 (Mon) through Day 7 (Sun)). Keep estimatedMinutes realistic and <= daily available minutes. Use priority strictly from: "High", "Medium", "Low". ${PROMPT_INJECTION_GUARD}`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    day: { type: Type.STRING },
                    taskName: { type: Type.STRING },
                    description: { type: Type.STRING },
                    estimatedMinutes: { type: Type.INTEGER },
                    priority: { type: Type.STRING },
                  },
                  required: ['day', 'taskName', 'description', 'estimatedMinutes', 'priority'],
                },
              },
            },
            required: ['tasks'],
          },
        },
      });

      const parsed = parseJsonSafe(response.text, 'generating weekly plan') as { tasks?: unknown };
      const tasks = validateWeeklyTasks(parsed?.tasks, hoursPerDay, 'wk');
      if (tasks.length === 0) {
        throw new Error('AI returned an empty weekly plan.');
      }
      res.json({ tasks });
    })
  );

  // 7. Interactive AI Career Agent
  router.post(
    '/agent',
    withProfileContext(
      'Please complete or load a student profile first so the agent has your context.',
      async ({ body, profile, ai, contextJson, res }) => {
        const messageValidation = validateAgentMessageInput(body.message);
        if (!messageValidation.ok || !messageValidation.value) {
          res.status(400).json({
            error:
              messageValidation.error ||
              'Please enter a valid question for the AI Career Agent.',
          });
          return;
        }

        const hoursPerDay = profile.hoursPerDay;
        const recentHistory = sanitizeChatHistory(body.history);

        const response = await generateWithRetry(ai, {
          model: MODEL_NAME,
          contents: `Saved Application Context (GROUND TRUTH — cite ONLY facts present here or in Recent Conversation. If something has not been generated or saved yet, such as roadmap or skillGapAnalysis being null, state that transparently instead of guessing):
${wrapUntrustedData('student_context', contextJson)}

${wrapUntrustedData('student_chat_history', JSON.stringify(recentHistory, null, 2))}

Student's Current Question:
${wrapUntrustedData('student_message', messageValidation.value)}`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction: `You are the PathPilot AI Career Agent—a sharp, supportive, evidence-based personal Career Operating System strategist for students. Ground your answer in the student's actual saved profile (name, education year, branch, subjects, strengths, skill levels, hoursPerDay), readinessBreakdown, target career, completed and remaining roadmap tasks, skill gaps, saved projects, tracked opportunities/reminders, and Career Prep status. Never claim to remember anything not present in the saved context. Always explain WHY each recommendation is useful in "whyUseful", cite saved facts in "groundedFactsUsed", provide a concrete "recommendedAction" pointing to one Career OS module ("discover", "roadmap", "skills", "projects", "opportunities", "prep", "dashboard", or "profile"), populate "weeklyPlanTasks" with 7 realistic daily tasks fitted to hoursPerDay if asked for a weekly plan, and optionally include "suggestedMilestone" ONLY when recommending a concrete new learning milestone to add to their roadmap. ${PROMPT_INJECTION_GUARD}`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: {
                  type: Type.STRING,
                  description:
                    'Detailed, personalized, actionable answer referencing the student’s exact saved profile and progress.',
                },
                whyUseful: {
                  type: Type.STRING,
                  description:
                    'Clear explanation of why this recommendation is useful right now given their current stage, gaps, and goals.',
                },
                suggestedNextAction: {
                  type: Type.STRING,
                  description: 'One concrete next step they can execute today.',
                },
                groundedFactsUsed: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description:
                    '2-4 concise citations of the saved profile/progress facts used (e.g., "Target: AI/ML Engineer", "Python 3/5", "Readiness: 26%").',
                },
                recommendedAction: {
                  type: Type.OBJECT,
                  description: 'Direct navigation action into the best next module for this answer.',
                  properties: {
                    label: { type: Type.STRING, description: 'Short 2-4 word button label.' },
                    targetTab: {
                      type: Type.STRING,
                      description:
                        'One of: dashboard, discover, roadmap, skills, projects, opportunities, prep, profile.',
                    },
                    focusSkill: {
                      type: Type.STRING,
                      description: 'Optional skill name if targetTab is "projects".',
                    },
                  },
                  required: ['label', 'targetTab'],
                },
                weeklyPlanTasks: {
                  type: Type.ARRAY,
                  description:
                    'Populate ONLY if the user asked to create or update a weekly career plan; otherwise return an empty array.',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      day: { type: Type.STRING },
                      taskName: { type: Type.STRING },
                      description: { type: Type.STRING },
                      estimatedMinutes: { type: Type.INTEGER },
                      priority: { type: Type.STRING },
                    },
                    required: ['day', 'taskName', 'description', 'estimatedMinutes', 'priority'],
                  },
                },
                suggestedMilestone: {
                  type: Type.OBJECT,
                  description:
                    'Optional. Populate ONLY when recommending a concrete new milestone that the student can add to their Career Roadmap.',
                  properties: {
                    phase: {
                      type: Type.STRING,
                      description:
                        'One of: "Foundation", "Core skills", "Advanced skills", "Practical projects", "Portfolio development", "Career preparation".',
                    },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    estimatedDuration: { type: Type.STRING },
                    tasks: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: '2 to 4 concrete checklist tasks.',
                    },
                  },
                  required: ['phase', 'title', 'description', 'estimatedDuration', 'tasks'],
                },
              },
              required: [
                'reply',
                'whyUseful',
                'suggestedNextAction',
                'groundedFactsUsed',
                'recommendedAction',
                'weeklyPlanTasks',
              ],
            },
          },
        });

        const parsed = parseJsonSafe(response.text, 'responding as AI Career Agent');
        const validated = validateAgentResponse(parsed, hoursPerDay);
        res.json(validated);
      }
    )
  );

  // 8. Professional Identity & Interview Prep Kit
  router.post(
    '/career-prep',
    withProfileContext(
      'Student profile is required for Career Prep.',
      async ({ body, profile, ai, contextJson, res }) => {
        const targetCareer =
          sanitizeText(body.targetCareer ?? profile.targetCareer, INPUT_LIMITS.CAREER_MAX) ||
          profile.careerInterests[0] ||
          'Software & AI';

        const response = await generateWithRetry(ai, {
          model: MODEL_NAME,
          contents: `Create a grounded Professional Identity & Interview Prep Kit (Resume, LinkedIn, Interview Q&A) for this student pursuing the target career below.
STRICT HONESTY RULES:
- Base resume summary, bullets, and LinkedIn bio ONLY on the student's actual academic year, branch, saved skills, savedProjects, and completedRoadmapTasks.
- NEVER fabricate previous jobs, internships, companies, GPAs, awards, or metrics that are not present in saved context.
- If the student has few or no saved projects yet, draft honest academic/skill bullets from their current coursework/skills and clearly state in "resumeImprovements" what concrete project or GitHub evidence they should add next.
- Tailor the 4 interview questions ("Technical", "Project", or "Behavioral") strictly to their academic stage (${profile.academicYear}) and target career.

${wrapUntrustedData('student_target_career', targetCareer)}
${wrapUntrustedData('student_context', contextJson)}`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction: `You are PathPilot AI Career Prep Coach. Craft honest, high-clarity student resume bullets, LinkedIn positioning, and beginner/internship interview prep frameworks strictly from saved profile evidence. Interview question categories must be strictly one of: "Technical", "Behavioral", "Project". ${PROMPT_INJECTION_GUARD}`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                resumeHeadline: { type: Type.STRING },
                resumeSummary: { type: Type.STRING },
                resumeBullets: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '3 to 5 honest impact bullets grounded in saved skills, projects, and coursework.',
                },
                resumeImprovements: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '3 to 4 concrete recommendations to strengthen their resume next.',
                },
                linkedinHeadline: { type: Type.STRING },
                linkedinAbout: { type: Type.STRING },
                interviewQuestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING },
                      category: { type: Type.STRING },
                      whyAsked: { type: Type.STRING },
                      answerFramework: { type: Type.STRING },
                    },
                    required: ['question', 'category', 'whyAsked', 'answerFramework'],
                  },
                },
              },
              required: [
                'resumeHeadline',
                'resumeSummary',
                'resumeBullets',
                'resumeImprovements',
                'linkedinHeadline',
                'linkedinAbout',
                'interviewQuestions',
              ],
            },
          },
        });

        const parsed = parseJsonSafe(response.text, 'generating career prep kit');
        const validated = validateCareerPrepResponse(parsed, targetCareer);
        res.json(validated);
      }
    )
  );

  return router;
}
