import React, { useMemo, useState } from 'react';
import { ArrowRight, CalendarPlus, Check, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { calculateSkillMetrics } from '../utils/careerMetrics';
import {
  ErrorBanner,
  ModuleHeader,
  ProficiencySelect,
  ProgressBar,
  SkeletonList,
  SurfaceCard,
} from './ui/Primitives';

export function SkillAnalyzerView() {
  const {
    state,
    analyzeSkills,
    updateSkillGapLevel,
    practiceSkillInStudio,
    scheduleFocusTask,
    setActiveTab,
  } = useCareerOS();
  const [filter, setFilter] = useState<'all' | 'missing' | 'developing' | 'existing'>('all');
  const { loading, slowRequest, error, clearError, run } = useAsyncAction<[boolean?]>();

  const profile = state.profile;
  const metrics = useMemo(
    () => calculateSkillMetrics(profile, state.skillGap),
    [profile, state.skillGap]
  );

  const filteredItems = useMemo(() => {
    const items = state.skillGap?.items ?? [];
    return filter === 'all' ? items : items.filter((item) => item.status === filter);
  }, [state.skillGap, filter]);

  if (!profile) return null;

  const careerMismatch =
    state.skillGap &&
    profile.targetCareer &&
    state.skillGap.targetCareer.toLowerCase() !== profile.targetCareer.toLowerCase();

  const handleAnalyze = () =>
    run(analyzeSkills, 'Unable to analyze skill gaps.', Boolean(state.skillGap));

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow={`Intelligent Skill Gap Analyzer · ${profile.targetCareer || 'Target role'}`}
        title={`Benchmark your skills against ${profile.targetCareer || 'your target career'}`}
        description={`Compare your ${profile.skills.length} current skills with industry expectations, prioritize missing competencies, and adjust proficiency as you grow.`}
        actions={
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading || !profile.targetCareer}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? (
              <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {loading
                ? 'Analyzing Skill Gaps...'
                : state.skillGap
                  ? 'Re-run Skill Analysis'
                  : 'Analyze Skill Gaps with AI'}
            </span>
          </button>
        }
      >
        {careerMismatch && state.skillGap && (
          <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-3">
            <span>
              Your target career changed to <strong>{profile.targetCareer}</strong>, while this
              analysis is for <strong>{state.skillGap.targetCareer}</strong>.
            </span>
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={loading}
              className="rounded-md bg-amber-500/20 border border-amber-500/40 px-3 py-1.5 font-medium text-amber-100 hover:bg-amber-500/30"
            >
              Analyze for {profile.targetCareer}
            </button>
          </div>
        )}

        {error && <ErrorBanner message={error} onDismiss={clearError} className="mt-4" />}

        <div className="mt-6 pt-5 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <p className="text-xs text-slate-400">Skills Ready / Met Target</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
              {metrics.completedSkillsCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Skills to Develop / Missing</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
              {metrics.remainingSkillsCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Average Proficiency</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-cyan-400 tabular-nums">
              {metrics.averageProficiency} / 5.0
            </p>
          </div>
        </div>
      </ModuleHeader>

      {loading ? (
        <SkeletonList
          count={4}
          itemHeightClass="h-28"
          statusNote={
            slowRequest
              ? 'Still benchmarking your skills against industry expectations...'
              : null
          }
        />
      ) : !state.skillGap ? (
        <SurfaceCard className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800/80">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-100">
                Your Current Profile Skills
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Run the AI Skill Gap Analysis above to identify missing skills and prioritized
                practice projects for {profile.targetCareer}.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={!profile.targetCareer}
              className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-medium text-white disabled:opacity-50 whitespace-nowrap"
            >
              Run AI Skill Gap Analysis
            </button>
          </div>

          <div className="divide-y divide-slate-800/80">
            {profile.skills.map((skill) => (
              <div key={skill.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-100">{skill.name}</p>
                  <p className="text-xs text-slate-400 capitalize">{skill.category}</p>
                </div>
                <div className="w-40 flex items-center gap-3">
                  <ProgressBar
                    percentage={(skill.proficiency / 5) * 100}
                    tone="cyan"
                    label={`${skill.name} proficiency`}
                    valueText={`${skill.proficiency} out of 5`}
                  />
                  <span className="font-mono text-xs text-slate-300 tabular-nums">
                    {skill.proficiency}/5
                  </span>
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>
      ) : (
        <SurfaceCard className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800/80">
            <p className="text-sm text-slate-300 max-w-2xl">{state.skillGap.summary}</p>
            <div
              role="group"
              aria-label="Filter skills by readiness status"
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800 shrink-0"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'missing', label: 'Missing' },
                  { id: 'developing', label: 'Developing' },
                  { id: 'existing', label: 'Ready' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={filter === tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    filter === tab.id
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-300 hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-800/80">
            {filteredItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No skills match this filter category right now.
              </p>
            ) : (
              filteredItems.map((item) => {
                const progressPct = Math.min(
                  100,
                  Math.round((item.currentLevel / Math.max(1, item.targetLevel)) * 100)
                );
                const priorityColor =
                  item.priority === 'High'
                    ? 'text-rose-400'
                    : item.priority === 'Medium'
                      ? 'text-amber-300'
                      : 'text-slate-400';

                return (
                  <div key={item.id} className="py-5 first:pt-1 last:pb-1 space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className={`font-medium ${priorityColor}`}>
                            {item.priority} Priority
                          </span>
                          <span className="text-slate-500" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-400 capitalize">
                            Status: {item.status}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-base font-semibold text-slate-100">
                          {item.skill}
                        </h3>
                        {item.priorityReasoning && (
                          <p className="mt-1 text-xs text-slate-300 leading-relaxed max-w-2xl">
                            {item.priorityReasoning}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="w-36">
                          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums mb-1">
                            <span>Now {item.currentLevel}/5</span>
                            <span>Goal {item.targetLevel}/5</span>
                          </div>
                          <ProgressBar
                            percentage={progressPct}
                            tone={item.currentLevel >= item.targetLevel ? 'cyan' : 'violet'}
                            label={`${item.skill} gap progress`}
                            valueText={`Level ${item.currentLevel} of target ${item.targetLevel} (${progressPct}%)`}
                          />
                        </div>

                        <div className="flex items-center gap-1.5">
                          <label htmlFor={`skill-level-${item.id}`} className="sr-only">
                            Update proficiency for {item.skill}
                          </label>
                          <ProficiencySelect
                            id={`skill-level-${item.id}`}
                            value={item.currentLevel}
                            includeZero
                            onChange={(lvl) => updateSkillGapLevel(item.id, lvl)}
                            className="py-1.5"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-400">
                      <div>
                        <p className="font-medium text-slate-300 mb-1">
                          Recommended Learning Activities
                        </p>
                        <ul className="list-disc list-inside space-y-1">
                          {item.learningActivities.map((act, idx) => (
                            <li key={idx}>{act}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-medium text-slate-300 mb-1">
                          Suggested Practice Project
                        </p>
                        <p className="leading-relaxed text-slate-400">{item.practiceProject}</p>
                        {item.currentLevel < item.targetLevel && (() => {
                          const focusTaskName = `Close skill gap: ${item.skill}`;
                          const alreadyScheduled = state.weeklyPlan.some(
                            (t) =>
                              !t.completed &&
                              t.taskName.trim().toLowerCase() === focusTaskName.toLowerCase()
                          );
                          return (
                            <div className="mt-2.5 flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={() => practiceSkillInStudio(item.skill)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
                              >
                                <span>Practice {item.skill} in Project Studio</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              {alreadyScheduled ? (
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('dashboard')}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300 hover:text-emerald-200"
                                >
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>In Weekly Plan</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    scheduleFocusTask({
                                      taskName: focusTaskName,
                                      description:
                                        item.learningActivities[0] ||
                                        item.practiceProject ||
                                        `Build foundational proficiency in ${item.skill} toward level ${item.targetLevel}/5.`,
                                      estimatedMinutes: Math.min(
                                        60,
                                        Math.round(profile.hoursPerDay * 60)
                                      ),
                                      priority: item.priority,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200"
                                >
                                  <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Schedule This Week</span>
                                </button>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </SurfaceCard>
      )}
    </div>
  );
}
