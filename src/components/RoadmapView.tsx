import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarPlus,
  Check,
  CheckSquare,
  Map,
  Plus,
  RefreshCw,
  Square,
  X,
} from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { useAsyncAction } from '../hooks/useAsyncAction';
import type { RoadmapPhase } from '../types';
import {
  calculateRoadmapProgress,
  computeSkillSnapshotSignature,
  ROADMAP_PHASES,
} from '../utils/careerMetrics';
import { sanitizeText } from '../utils/inputSecurity';
import {
  EmptyStateCard,
  ErrorBanner,
  ModuleHeader,
  ProgressBar,
  SkeletonList,
  SurfaceCard,
} from './ui/Primitives';

export function RoadmapView() {
  const {
    state,
    generateRoadmap,
    addRoadmapMilestone,
    toggleRoadmapTask,
    scheduleFocusTask,
    setActiveTab,
  } = useCareerOS();
  const [selectedPhase, setSelectedPhase] = useState<'All' | RoadmapPhase>('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPhase, setNewPhase] = useState<RoadmapPhase>('Foundation');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newDuration, setNewDuration] = useState('1–2 weeks');
  const [newTasksText, setNewTasksText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const { loading, slowRequest, error, clearError, run } = useAsyncAction<[boolean?, boolean?]>();

  const profile = state.profile;
  const progress = useMemo(() => calculateRoadmapProgress(state.roadmap), [state.roadmap]);

  const filteredMilestones = useMemo(
    () =>
      selectedPhase === 'All'
        ? state.roadmap
        : state.roadmap.filter((m) => m.phase === selectedPhase),
    [state.roadmap, selectedPhase]
  );

  if (!profile) return null;

  const careerMismatch =
    state.roadmapCareer &&
    profile.targetCareer &&
    state.roadmapCareer.toLowerCase() !== profile.targetCareer.toLowerCase();

  const currentSkillSignature = computeSkillSnapshotSignature(profile.skills);
  const skillsEvolved =
    !careerMismatch &&
    state.roadmap.length > 0 &&
    Boolean(state.roadmapSkillSnapshot) &&
    state.roadmapSkillSnapshot !== currentSkillSignature;

  const handleGenerate = (isRevision = false) =>
    run(
      generateRoadmap,
      'Unable to generate roadmap.',
      isRevision,
      isRevision || state.roadmap.length > 0
    );

  const handleCreateMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = sanitizeText(newTitle, 140);
    const cleanDesc = sanitizeText(newDescription, 400);
    const cleanDur = sanitizeText(newDuration, 40);
    const parsedTasks = newTasksText
      .split(/\n|,/)
      .map((t) => sanitizeText(t, 160))
      .filter(Boolean);

    if (!cleanTitle) {
      setFormError('Please enter a milestone title.');
      return;
    }
    if (parsedTasks.length === 0) {
      setFormError('Add at least one actionable task (comma or newline separated).');
      return;
    }

    addRoadmapMilestone({
      phase: newPhase,
      title: cleanTitle,
      description: cleanDesc,
      estimatedDuration: cleanDur || '1–2 weeks',
      tasks: parsedTasks,
    });
    setNewTitle('');
    setNewDescription('');
    setNewDuration('1–2 weeks');
    setNewTasksText('');
    setFormError(null);
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow={`Dynamic Career Roadmap · ${profile.targetCareer || 'Select a target career'}`}
        title={`Six-phase path from ${profile.academicYear} to career readiness`}
        description="Structured across Foundation, Core skills, Advanced skills, Practical projects, Portfolio development, and Career preparation."
        actions={
          <>
            <button
              type="button"
              aria-expanded={showAddForm}
              aria-controls="custom-milestone-form"
              onClick={() => {
                setShowAddForm((prev) => !prev);
                setFormError(null);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              {showAddForm ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              )}
              <span>{showAddForm ? 'Close Form' : 'Add Milestone'}</span>
            </button>
            {state.roadmap.length > 0 && (
              <button
                type="button"
                onClick={() => handleGenerate(true)}
                disabled={loading || !profile.targetCareer}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Revise Roadmap with AI</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleGenerate(false)}
              disabled={loading || !profile.targetCareer}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Map className="h-4 w-4" aria-hidden="true" />
              <span>
                {loading
                  ? 'Building Roadmap...'
                  : state.roadmap.length > 0
                    ? 'Regenerate Roadmap'
                    : 'Generate Personalized Roadmap'}
              </span>
            </button>
          </>
        }
      >
        {careerMismatch && (
          <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-3">
            <span>
              Your target career changed to <strong>{profile.targetCareer}</strong>, while this
              roadmap is for <strong>{state.roadmapCareer}</strong>.
            </span>
            <button
              type="button"
              onClick={() => handleGenerate(true)}
              className="rounded-md bg-amber-500/20 border border-amber-500/40 px-3 py-1.5 font-medium text-amber-100 hover:bg-amber-500/30"
            >
              Adapt Roadmap Now
            </button>
          </div>
        )}

        {skillsEvolved && (
          <div className="mt-4 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-100 flex flex-wrap items-center justify-between gap-3">
            <span>
              Your skill proficiencies changed since this roadmap was generated. Adapt your
              remaining milestones so PathPilot builds on your new level while preserving{' '}
              {progress.completedTasks} completed task(s).
            </span>
            <button
              type="button"
              onClick={() => handleGenerate(true)}
              disabled={loading}
              className="rounded-md bg-cyan-500/20 border border-cyan-400/40 px-3 py-1.5 font-medium text-cyan-100 hover:bg-cyan-500/30 whitespace-nowrap"
            >
              Adapt Roadmap to New Skills
            </button>
          </div>
        )}

        {error && <ErrorBanner message={error} onDismiss={clearError} className="mt-4" />}

        {state.roadmap.length > 0 && (
          <div className="mt-6 pt-5 border-t border-slate-800/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-slate-300">Overall Completion</span>
              <div className="flex flex-wrap items-center gap-4">
                <span className="font-mono text-cyan-400 tabular-nums">
                  {progress.completedTasks}/{progress.totalTasks} tasks ({progress.percentage}%)
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('skills')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                >
                  <span>Next: Analyze Skill Gaps</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <ProgressBar
              percentage={progress.percentage}
              tone="violet"
              heightClass="h-2"
              label="Overall roadmap completion"
              valueText={`${progress.completedTasks} of ${progress.totalTasks} tasks (${progress.percentage}%)`}
            />
            {state.roadmapRationale && (
              <p className="text-xs text-slate-300 leading-relaxed pt-1">
                <span className="font-medium text-cyan-400">Personalization rationale: </span>
                {state.roadmapRationale}
              </p>
            )}

            <div
              role="group"
              aria-label="Filter milestones by roadmap phase"
              className="flex flex-wrap items-center gap-1.5 pt-2"
            >
              <button
                type="button"
                aria-pressed={selectedPhase === 'All'}
                onClick={() => setSelectedPhase('All')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedPhase === 'All'
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-900 text-slate-300 hover:text-slate-100 border border-slate-800'
                }`}
              >
                All Phases
              </button>
              {ROADMAP_PHASES.map((phase) => {
                const stat = progress.phaseStats.find((s) => s.phase === phase);
                return (
                  <button
                    key={phase}
                    type="button"
                    aria-pressed={selectedPhase === phase}
                    onClick={() => setSelectedPhase(phase)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      selectedPhase === phase
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-900 text-slate-300 hover:text-slate-100 border border-slate-800'
                    }`}
                  >
                    {phase}
                    {stat && stat.total > 0 ? ` (${stat.completed}/${stat.total})` : ''}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </ModuleHeader>

      {showAddForm && (
        <SurfaceCard className="p-6">
          <form id="custom-milestone-form" onSubmit={handleCreateMilestone} noValidate className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-100">
                  Create Custom Milestone
                </h3>
                <p className="text-xs text-slate-400">
                  Add a custom goal and checklist tasks directly to your roadmap.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="ms-phase"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Roadmap Phase
                </label>
                <select
                  id="ms-phase"
                  value={newPhase}
                  onChange={(e) => setNewPhase(e.target.value as RoadmapPhase)}
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 focus:border-violet-500"
                >
                  {ROADMAP_PHASES.map((phase) => (
                    <option key={phase} value={phase}>
                      {phase}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="ms-title"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Milestone Title
                  <span className="text-rose-400 ml-1" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only"> (required)</span>
                </label>
                <input
                  id="ms-title"
                  type="text"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(formError && !newTitle.trim())}
                  aria-describedby={formError ? 'ms-form-error' : undefined}
                  maxLength={140}
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="e.g., Linear Algebra Essentials"
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
                />
              </div>

              <div>
                <label
                  htmlFor="ms-duration"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Estimated Duration
                </label>
                <input
                  id="ms-duration"
                  type="text"
                  maxLength={40}
                  value={newDuration}
                  onChange={(e) => setNewDuration(e.target.value)}
                  placeholder="e.g., 2 weeks"
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="ms-description"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Description (optional)
                </label>
                <input
                  id="ms-description"
                  type="text"
                  maxLength={400}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Why this milestone matters for your goal..."
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
                />
              </div>

              <div>
                <label
                  htmlFor="ms-tasks"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Tasks (comma or line separated)
                  <span className="text-rose-400 ml-1" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only"> (required)</span>
                </label>
                <input
                  id="ms-tasks"
                  type="text"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(formError && !newTasksText.trim())}
                  aria-describedby={formError ? 'ms-form-error' : undefined}
                  maxLength={500}
                  value={newTasksText}
                  onChange={(e) => {
                    setNewTasksText(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="e.g., Practice matrix multiplication, Build vector script"
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
                />
              </div>
            </div>

            {formError && <ErrorBanner id="ms-form-error" message={formError} compact />}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-medium text-white transition-colors"
              >
                Save Milestone
              </button>
            </div>
          </form>
        </SurfaceCard>
      )}

      {loading ? (
        <SkeletonList
          count={3}
          itemHeightClass="h-44"
          statusNote={
            slowRequest
              ? 'Still building your 6-phase personalized roadmap with Gemini...'
              : null
          }
        />
      ) : state.roadmap.length === 0 ? (
        <EmptyStateCard
          title="No personalized roadmap generated yet"
          description={
            profile.targetCareer
              ? `Generate your 6-phase roadmap for ${profile.targetCareer}, paced for ${profile.hoursPerDay} hour(s) per day.`
              : 'Select a target career in Discover Careers or My Profile before generating a roadmap.'
          }
          action={
            profile.targetCareer ? (
              <button
                type="button"
                onClick={() => handleGenerate(false)}
                className="rounded-lg bg-violet-600 hover:bg-violet-500 px-5 py-2.5 text-sm font-medium text-white transition-colors"
              >
                Generate Personalized Roadmap
              </button>
            ) : undefined
          }
        />
      ) : filteredMilestones.length === 0 ? (
        <EmptyStateCard
          title={`No milestones in "${selectedPhase}" yet`}
          description="Try selecting All Phases above, or add a custom milestone to this phase."
          action={
            <button
              type="button"
              onClick={() => setSelectedPhase('All')}
              className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 transition-colors"
            >
              Show All Phases
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredMilestones.map((ms, index) => {
            const doneCount = ms.tasks.filter((t) => t.completed).length;
            const totalCount = ms.tasks.length;
            const isComplete = totalCount > 0 && doneCount === totalCount;

            return (
              <SurfaceCard key={ms.id} className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-slate-800/80">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-slate-400 tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="text-slate-500" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-medium text-cyan-400">{ms.phase}</span>
                      <span className="text-slate-500" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        Est. {ms.estimatedDuration}
                      </span>
                      <span className="text-slate-500" aria-hidden="true">
                        ·
                      </span>
                      <span className={isComplete ? 'text-emerald-400' : 'text-slate-400'}>
                        {isComplete ? 'Completed' : `${doneCount}/${totalCount} tasks done`}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-semibold text-slate-100">
                      {ms.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                      {ms.description}
                    </p>
                    {ms.whyThisStage && (
                      <p className="mt-2 text-xs text-cyan-300 leading-relaxed">
                        <span className="font-medium text-cyan-400">
                          Why this fits your stage:{' '}
                        </span>
                        {ms.whyThisStage}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-2">
                    <p className="text-xs font-medium text-slate-300">Actionable Milestones</p>
                    <div className="divide-y divide-slate-800/70">
                      {ms.tasks.map((task) => {
                        const scheduledInWeek =
                          !task.completed &&
                          state.weeklyPlan.some(
                            (w) =>
                              !w.completed &&
                              w.taskName.trim().toLowerCase() === task.title.trim().toLowerCase()
                          );

                        return (
                          <div key={task.id} className="py-2.5 flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={task.completed}
                                onClick={() => toggleRoadmapTask(ms.id, task.id)}
                                aria-label={
                                  task.completed
                                    ? `Mark "${task.title}" incomplete`
                                    : `Mark "${task.title}" complete`
                                }
                                className="p-1 -m-1 mt-0 text-slate-400 hover:text-cyan-400 shrink-0 rounded"
                              >
                                {task.completed ? (
                                  <CheckSquare className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                                ) : (
                                  <Square className="h-4 w-4" aria-hidden="true" />
                                )}
                              </button>
                              <span
                                className={`text-sm ${
                                  task.completed
                                    ? 'line-through text-slate-400'
                                    : 'text-slate-200'
                                }`}
                              >
                                <span className="sr-only">
                                  {task.completed ? 'Completed: ' : ''}
                                </span>
                                {task.title}
                              </span>
                            </div>
                            {!task.completed && (
                              scheduledInWeek ? (
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('dashboard')}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300 hover:text-emerald-200 whitespace-nowrap shrink-0 mt-0.5"
                                >
                                  <Check className="h-3 w-3" aria-hidden="true" />
                                  <span>In Weekly Plan</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    scheduleFocusTask({
                                      taskName: task.title,
                                      description: `${ms.phase}: ${ms.title}`,
                                      estimatedMinutes: Math.min(
                                        60,
                                        Math.round(profile.hoursPerDay * 60)
                                      ),
                                      priority: 'High',
                                    })
                                  }
                                  aria-label={`Schedule "${task.title}" in Weekly Plan`}
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap shrink-0 mt-0.5"
                                >
                                  <CalendarPlus className="h-3 w-3" aria-hidden="true" />
                                  <span>Focus This Week</span>
                                </button>
                              )
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-5 lg:border-l lg:border-slate-800/80 lg:pl-6 space-y-2.5">
                    <p className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
                      <span>Recommended Resources</span>
                    </p>
                    <div className="space-y-3">
                      {ms.resources.map((res, rIdx) => (
                        <div key={rIdx} className="text-xs">
                          <p className="font-medium text-slate-200">
                            {res.title}{' '}
                            <span className="text-slate-400 font-normal">· {res.type}</span>
                          </p>
                          <p className="mt-0.5 text-slate-400 leading-relaxed">
                            {res.description}
                          </p>
                        </div>
                      ))}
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
