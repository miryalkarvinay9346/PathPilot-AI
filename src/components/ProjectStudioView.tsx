import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  FolderGit2,
  GitBranch,
  RefreshCw,
} from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { useAsyncAction } from '../hooks/useAsyncAction';
import type { ProjectDifficulty, ProjectIdea } from '../types';
import { INPUT_LIMITS, sanitizeText } from '../utils/inputSecurity';
import {
  EmptyStateCard,
  ErrorBanner,
  SkeletonList,
  SurfaceCard,
} from './ui/Primitives';

const DIFFICULTIES: ProjectDifficulty[] = ['Beginner', 'Intermediate', 'Advanced'];
const QUICK_TOPICS = [
  'Applied AI Study Assistant',
  'Data Visualization Dashboard',
  'Developer CLI Productivity Tool',
];

function buildStarterReadme(project: ProjectIdea): string {
  const repoSlug =
    project.githubGuide?.repoName ||
    project.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  const sections = project.githubGuide?.readmeSections ?? [
    'Problem Statement & Motivation',
    'Architecture & Tech Stack',
    'Local Setup & Run Instructions',
    'Demo Output & Key Learnings',
  ];

  return [
    `# ${project.title}`,
    '',
    `> Repository: \`${repoSlug}\` · Difficulty: ${project.difficulty}`,
    '',
    `## ${sections[0] || 'Problem Statement'}`,
    project.problemSolved,
    '',
    '## Proposed Solution',
    project.proposedSolution,
    '',
    `## ${sections[1] || 'Tech Stack'}`,
    ...project.technologies.map((tech) => `- ${tech}`),
    '',
    '## Core Features',
    ...project.features.map((feat) => `- ${feat}`),
    '',
    '## Development Milestones',
    ...project.milestones.map((ms, idx) => `${idx + 1}. ${ms}`),
    '',
    `## ${sections[2] || 'Local Setup'}`,
    '```bash',
    `git clone https://github.com/<your-username>/${repoSlug}.git`,
    `cd ${repoSlug}`,
    '# Follow environment setup & run instructions here',
    '```',
    '',
    `## ${sections[3] || 'Learning Outcomes & Portfolio Impact'}`,
    ...project.learningOutcomes.map((out) => `- ${out}`),
    '',
    `Portfolio note: ${project.portfolioValue}`,
  ].join('\n');
}

export function ProjectStudioView() {
  const {
    state,
    projectFocusDraft,
    generateProjects,
    toggleSaveProject,
    setActiveTab,
  } = useCareerOS();

  const [difficulty, setDifficulty] = useState<ProjectDifficulty>('Beginner');
  const [focusTopic, setFocusTopic] = useState(projectFocusDraft);
  const [viewMode, setViewMode] = useState<'all' | 'saved'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { loading, slowRequest, error, clearError, run } = useAsyncAction<
    [ProjectDifficulty, string],
    boolean
  >();

  useEffect(() => {
    if (projectFocusDraft) {
      setFocusTopic(projectFocusDraft);
    }
  }, [projectFocusDraft]);

  const profile = state.profile;
  if (!profile) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTopic = sanitizeText(focusTopic, INPUT_LIMITS.FOCUS_TOPIC_MAX);
    const res = await run(
      async (lvl, topic) => {
        await generateProjects(lvl, topic);
        return true;
      },
      'Unable to generate project ideas.',
      difficulty,
      cleanedTopic
    );
    if (res) {
      setViewMode('all');
    }
  };

  const handleCopyReadme = async (project: ProjectIdea) => {
    const markdown = buildStarterReadme(project);
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedId(project.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === project.id ? null : prev));
      }, 2200);
    } catch {
      setCopiedId(null);
    }
  };

  const displayedProjects =
    viewMode === 'saved' ? state.projects.filter((p) => p.saved) : state.projects;
  const savedCount = state.projects.filter((p) => p.saved).length;

  return (
    <div className="space-y-6">
      <SurfaceCard className="p-6 space-y-5">
        <div>
          <p className="text-xs text-cyan-400 font-medium">
            AI Project Studio · Portfolio &amp; GitHub Builder
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-slate-100">
            Build projects that close your skill gaps
          </h2>
          <p className="mt-1.5 text-sm text-slate-400 max-w-2xl">
            Generates practical portfolio projects calibrated to{' '}
            {profile.targetCareer || 'your career path'}, complete with milestones and GitHub README
            showcase blueprints.
          </p>
        </div>

        <form
          onSubmit={handleGenerate}
          className="pt-4 border-t border-slate-800/80 flex flex-col lg:flex-row lg:items-end gap-4"
        >
          <div>
            <span id="difficulty-label" className="block text-xs font-medium text-slate-300 mb-1.5">
              Difficulty Level
            </span>
            <div
              role="group"
              aria-labelledby="difficulty-label"
              className="inline-flex p-1 bg-slate-900 rounded-lg border border-slate-800"
            >
              {DIFFICULTIES.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={difficulty === lvl}
                  onClick={() => setDifficulty(lvl)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    difficulty === lvl
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-300 hover:text-slate-100'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1">
            <label
              htmlFor="project-focus"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Optional Topic or Domain Focus
            </label>
            <input
              id="project-focus"
              type="text"
              maxLength={INPUT_LIMITS.FOCUS_TOPIC_MAX}
              value={focusTopic}
              onChange={(e) => setFocusTopic(e.target.value)}
              placeholder="e.g., Campus study assistant, climate dataset, Python CLI..."
              className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? (
              <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <FolderGit2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{loading ? 'Designing Projects...' : 'Generate Project Ideas'}</span>
          </button>
        </form>

        <div
          role="group"
          aria-label="Quick focus topics"
          className="flex flex-wrap items-center gap-2 text-xs"
        >
          <span className="text-slate-400">Quick focus:</span>
          {QUICK_TOPICS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={focusTopic === preset}
              onClick={() => setFocusTopic(preset)}
              className={`rounded-lg border px-2.5 py-1 transition-colors ${
                focusTopic === preset
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>

        {error && <ErrorBanner message={error} onDismiss={clearError} />}

        {state.projects.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
            <div className="flex items-center gap-2" role="group" aria-label="Filter projects view">
              <button
                type="button"
                aria-pressed={viewMode === 'all'}
                onClick={() => setViewMode('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  viewMode === 'all'
                    ? 'bg-slate-800 text-slate-100 border border-slate-700'
                    : 'text-slate-300 hover:text-slate-100'
                }`}
              >
                All Generated ({state.projects.length})
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'saved'}
                onClick={() => setViewMode('saved')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  viewMode === 'saved'
                    ? 'bg-slate-800 text-slate-100 border border-slate-700'
                    : 'text-slate-300 hover:text-slate-100'
                }`}
              >
                Saved Projects ({savedCount})
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {savedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('prep')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200"
                >
                  <span>Turn Saved Projects into Resume Bullets</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('opportunities')}
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
              >
                <span>Explore Matched Opportunities</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </SurfaceCard>

      {loading ? (
        <SkeletonList
          count={2}
          itemHeightClass="h-64"
          statusNote={
            slowRequest
              ? 'Still designing custom portfolio project blueprints with Gemini...'
              : null
          }
        />
      ) : displayedProjects.length === 0 ? (
        <EmptyStateCard
          title={
            viewMode === 'saved'
              ? 'No saved projects yet'
              : 'Generate your first personalized project ideas'
          }
          description={
            viewMode === 'saved'
              ? 'Bookmark generated project ideas to keep them in your portfolio shortlist.'
              : 'Choose a difficulty tier above and click "Generate Project Ideas" to receive complete blueprints with milestones, portfolio value, and GitHub showcase checklists.'
          }
        />
      ) : (
        <div className="space-y-5">
          {displayedProjects.map((project) => {
            const repoName =
              project.githubGuide?.repoName ||
              project.title
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '');
            const readmeSections = project.githubGuide?.readmeSections ?? [
              'Problem Statement & Motivation',
              'Architecture & Tech Stack',
              'Local Setup & Run Instructions',
              'Demo Output & Learnings',
            ];
            const showcaseTip =
              project.githubGuide?.showcaseTip ||
              'Include clean setup steps, sample output screenshots, and a brief note on challenges solved.';
            const isCopied = copiedId === project.id;

            return (
              <SurfaceCard key={project.id} as="article" className="p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-slate-800/80">
                  <div>
                    <p className="text-xs text-cyan-400 font-medium">
                      {project.difficulty} Level · {project.technologies.join(' · ')}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-slate-100">
                      {project.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    aria-pressed={project.saved}
                    onClick={() => toggleSaveProject(project.id)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      project.saved
                        ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200'
                    }`}
                  >
                    {project.saved ? (
                      <BookmarkCheck className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                    ) : (
                      <Bookmark className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{project.saved ? 'Saved to Portfolio' : 'Save Project'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                  <div>
                    <p className="text-xs font-medium text-slate-300 mb-1">Problem Being Solved</p>
                    <p className="text-slate-400 leading-relaxed">{project.problemSolved}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-300 mb-1">Proposed Solution</p>
                    <p className="text-slate-400 leading-relaxed">{project.proposedSolution}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
                  <div>
                    <p className="font-medium text-slate-300 mb-2">Core Features</p>
                    <ul className="list-disc list-inside space-y-1 text-slate-400">
                      {project.features.map((feat, i) => (
                        <li key={i}>{feat}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="font-medium text-slate-300 mb-2">Development Milestones</p>
                    <ol className="list-decimal list-inside space-y-1 text-slate-400">
                      {project.milestones.map((ms, i) => (
                        <li key={i}>{ms}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="font-medium text-slate-300 mb-1.5">Learning Outcomes</p>
                      <ul className="list-disc list-inside space-y-1 text-slate-400">
                        {project.learningOutcomes.map((out, i) => (
                          <li key={i}>{out}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="pt-2 border-t border-slate-800/70">
                      <p className="font-medium text-slate-300 mb-1">Portfolio Value</p>
                      <p className="text-cyan-300/90 leading-relaxed">{project.portfolioValue}</p>
                    </div>
                  </div>
                </div>

                {/* GitHub Showcase & README Blueprint */}
                <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs">
                      <GitBranch className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                      <span className="font-semibold text-slate-200">
                        GitHub Portfolio Showcase
                      </span>
                      <span className="text-slate-500" aria-hidden="true">
                        ·
                      </span>
                      <code className="font-mono text-cyan-300">{repoName}</code>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyReadme(project)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors"
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{isCopied ? 'Copied README.md' : 'Copy Starter README.md'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="font-medium text-slate-300 mb-1">Recommended README Sections</p>
                      <ul className="list-disc list-inside space-y-0.5 text-slate-400">
                        {readmeSections.map((sec, idx) => (
                          <li key={idx}>{sec}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-medium text-slate-300 mb-1">Recruiter Showcase Tip</p>
                      <p className="text-slate-400 leading-relaxed">{showcaseTip}</p>
                    </div>
                  </div>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
