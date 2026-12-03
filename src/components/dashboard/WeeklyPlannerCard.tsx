import React, { memo } from 'react';
import { CalendarCheck2, CheckSquare, Square } from 'lucide-react';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import type { NavTab, StudentProfile, WeeklyTask } from '../../types';
import type { WeeklyProgressResult } from '../../utils/careerMetrics';
import { ErrorBanner, SkeletonList, SurfaceCard } from '../ui/Primitives';

interface WeeklyPlannerCardProps {
  profile: StudentProfile;
  weeklyPlan: WeeklyTask[];
  weeklyProgress: WeeklyProgressResult;
  onGenerateWeeklyPlan: (forceRefresh?: boolean) => Promise<void>;
  onToggleWeeklyTask: (taskId: string) => void;
  onNavigate: (tab: NavTab) => void;
}

export const WeeklyPlannerCard = memo(function WeeklyPlannerCard({
  profile,
  weeklyPlan,
  weeklyProgress,
  onGenerateWeeklyPlan,
  onToggleWeeklyTask,
  onNavigate,
}: WeeklyPlannerCardProps) {
  const { loading, slowRequest, error, clearError, run } = useAsyncAction<[boolean?]>();

  const handleGenerate = () =>
    run(onGenerateWeeklyPlan, 'Unable to generate weekly plan.', weeklyPlan.length > 0);

  return (
    <SurfaceCard className="p-6 flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800/80">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-100">
            Weekly Action Planner
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Calibrated to {profile.hoursPerDay} hr(s)/day · {weeklyProgress.completed} of{' '}
            {weeklyProgress.total} completed
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <CalendarCheck2 className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <span>
            {loading
              ? 'Building 7-Day Plan...'
              : weeklyPlan.length > 0
                ? 'Regenerate 7-Day Plan'
                : 'Generate 7-Day Plan'}
          </span>
        </button>
      </div>

      {error && (
        <ErrorBanner
          message={error}
          onDismiss={clearError}
          compact
          className="mt-4"
        />
      )}

      {loading ? (
        <div className="mt-4">
          <SkeletonList
            count={4}
            itemHeightClass="h-14"
            statusNote={
              slowRequest
                ? 'Still tailoring your 7-day schedule to your daily study hours...'
                : null
            }
          />
        </div>
      ) : weeklyPlan.length === 0 ? (
        <div className="py-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-200">
            No 7-day plan generated yet
          </p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Generate a realistic 7-day learning plan tailored to your {profile.hoursPerDay}{' '}
            hr/day schedule and {profile.targetCareer || 'career goals'}, or ask the AI Career
            Agent to craft one.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleGenerate}
              className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-medium text-white transition-colors"
            >
              Generate Weekly Plan
            </button>
            <button
              type="button"
              onClick={() => onNavigate('agent')}
              className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 transition-colors"
            >
              Ask Career Agent
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-2 divide-y divide-slate-800/80">
          {weeklyPlan.map((task) => (
            <div key={task.id} className="flex items-start gap-3 py-3.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={task.completed}
                onClick={() => onToggleWeeklyTask(task.id)}
                aria-label={
                  task.completed
                    ? `Mark "${task.taskName}" incomplete`
                    : `Mark "${task.taskName}" complete`
                }
                className="p-1 -m-1 mt-0 text-slate-400 hover:text-cyan-400 shrink-0 rounded"
              >
                {task.completed ? (
                  <CheckSquare className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                ) : (
                  <Square className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    className={`text-sm font-medium ${
                      task.completed ? 'line-through text-slate-400' : 'text-slate-100'
                    }`}
                  >
                    <span className="sr-only">{task.completed ? 'Completed: ' : ''}</span>
                    {task.taskName}
                  </p>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    {task.day} · {task.estimatedMinutes}m · {task.priority} priority
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  {task.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </SurfaceCard>
  );
});
