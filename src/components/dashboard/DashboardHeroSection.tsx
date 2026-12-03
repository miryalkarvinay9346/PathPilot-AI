import React, { memo, useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, ChevronUp, Compass } from 'lucide-react';
import type { NavTab, StudentProfile } from '../../types';
import type {
  CareerReadinessBreakdown,
  RoadmapProgressResult,
  SkillMetricsResult,
  WeeklyProgressResult,
} from '../../utils/careerMetrics';
import { ProgressBar, SurfaceCard } from '../ui/Primitives';

interface JourneyStage {
  num: string;
  label: string;
  detail: string;
  done: boolean;
  tab: NavTab;
}

interface DashboardHeroSectionProps {
  profile: StudentProfile;
  readinessBreakdown: CareerReadinessBreakdown;
  roadmapProgress: RoadmapProgressResult;
  skillMetrics: SkillMetricsResult;
  weeklyProgress: WeeklyProgressResult;
  hasSkillGap: boolean;
  journeyStages: JourneyStage[];
  onNavigate: (tab: NavTab) => void;
}

export const DashboardHeroSection = memo(function DashboardHeroSection({
  profile,
  readinessBreakdown,
  roadmapProgress,
  skillMetrics,
  weeklyProgress,
  hasSkillGap,
  journeyStages,
  onNavigate,
}: DashboardHeroSectionProps) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const readiness = readinessBreakdown.total;

  return (
    <SurfaceCard className="p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              width={56}
              height={56}
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-xl object-cover border border-slate-700/80 shrink-0"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-600/20 border border-violet-500/30 text-violet-200 font-display text-xl font-semibold shrink-0"
            >
              {profile.name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs text-slate-400">
              {profile.academicYear} · {profile.branch} · {profile.hoursPerDay} hrs/day available
            </p>
            <h2 className="mt-0.5 font-display text-xl sm:text-2xl lg:text-3xl font-semibold text-slate-100 leading-tight">
              Welcome back, {profile.name}
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Target Career:{' '}
              <span className="font-semibold text-cyan-300">
                {profile.targetCareer || 'Not selected yet — explore AI recommendations'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/90 hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition-colors whitespace-nowrap"
          >
            <Compass className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            Discover Careers
          </button>
          <button
            type="button"
            onClick={() => onNavigate('roadmap')}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap"
          >
            View Roadmap
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-400">Career Readiness</p>
            <button
              type="button"
              aria-expanded={showBreakdown}
              aria-controls="readiness-breakdown-panel"
              onClick={() => setShowBreakdown((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300"
            >
              <span>{showBreakdown ? 'Hide math' : 'How calculated'}</span>
              {showBreakdown ? (
                <ChevronUp className="h-3 w-3" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3 w-3" aria-hidden="true" />
              )}
            </button>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-100 tabular-nums">
              {readiness}%
            </span>
            <span className="text-xs text-cyan-400">{readinessBreakdown.stageLabel}</span>
          </div>
          <div className="mt-2">
            <ProgressBar
              percentage={readiness}
              tone="cyan"
              label="Career Readiness"
              valueText={`${readiness}% (${readinessBreakdown.stageLabel})`}
            />
          </div>
        </div>

        <div>
          <p className="text-xs text-slate-400">Skills Progress</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-100 tabular-nums">
              {skillMetrics.completedSkillsCount}
            </span>
            <span className="text-xs text-slate-400 tabular-nums">
              ready · {skillMetrics.remainingSkillsCount} remaining
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {hasSkillGap
              ? `Avg ${skillMetrics.averageProficiency}/5 · Gap analyzed`
              : `Avg ${skillMetrics.averageProficiency}/5 · Profile skills`}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-400">Roadmap Progress</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-100 tabular-nums">
              {roadmapProgress.percentage}%
            </span>
            <span className="text-xs text-slate-400 tabular-nums">
              {roadmapProgress.completedTasks}/{roadmapProgress.totalTasks} tasks
            </span>
          </div>
          <div className="mt-2">
            <ProgressBar
              percentage={roadmapProgress.percentage}
              tone="violet"
              label="Roadmap Progress"
              valueText={`${roadmapProgress.completedTasks} of ${roadmapProgress.totalTasks} tasks (${roadmapProgress.percentage}%)`}
            />
          </div>
        </div>

        <div>
          <p className="text-xs text-slate-400">Weekly Learning Goals</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-100 tabular-nums">
              {weeklyProgress.completed}/{weeklyProgress.total}
            </span>
            <span className="text-xs text-slate-400 tabular-nums">
              {weeklyProgress.completedMinutes}m done
            </span>
          </div>
          <div className="mt-2">
            <ProgressBar
              percentage={weeklyProgress.percentage}
              tone="cyan"
              label="Weekly Learning Goals"
              valueText={`${weeklyProgress.completed} of ${weeklyProgress.total} tasks completed (${weeklyProgress.percentage}%)`}
            />
          </div>
        </div>
      </div>

      {/* Transparent Readiness Breakdown Drawer */}
      {showBreakdown && (
        <div
          id="readiness-breakdown-panel"
          className="mt-5 rounded-xl border border-cyan-500/25 bg-slate-950/60 p-4 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-100">
                Transparent Career Readiness Formula (100 Points Total)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Every point comes strictly from your saved profile clarity, skill benchmarks,
                roadmap completion, and portfolio output.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('prep')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 self-start sm:self-auto"
            >
              Open Career Prep →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {readinessBreakdown.components.map((comp) => (
              <div
                key={comp.id}
                className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-200">{comp.label}</span>
                  <span className="font-mono text-cyan-300 tabular-nums shrink-0">
                    {comp.score}/{comp.maxScore}
                  </span>
                </div>
                <ProgressBar
                  percentage={Math.round((comp.score / comp.maxScore) * 100)}
                  tone="cyan"
                  heightClass="h-1"
                  label={comp.label}
                  valueText={`${comp.score} out of ${comp.maxScore} points`}
                />
                <p className="text-[11px] text-slate-400 leading-relaxed">{comp.detail}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80 text-xs">
            <p className="text-slate-300">
              <span className="font-medium text-cyan-400">
                Fastest Readiness Boost ({readinessBreakdown.topBoostRecommendation.pointsGainHint}):{' '}
              </span>
              {readinessBreakdown.topBoostRecommendation.text}
            </p>
            <button
              type="button"
              onClick={() => onNavigate(readinessBreakdown.topBoostRecommendation.targetTab)}
              className="rounded-lg border border-violet-500/40 bg-violet-600/20 hover:bg-violet-600/30 px-3 py-1.5 font-medium text-violet-200 whitespace-nowrap"
            >
              {readinessBreakdown.topBoostRecommendation.actionLabel}
            </button>
          </div>
        </div>
      )}

      {/* Interactive 6-Stage Career OS Pipeline */}
      <div className="mt-6 pt-5 border-t border-slate-800/80">
        <div className="flex items-center justify-between gap-2 mb-3">
          <p className="text-xs font-medium text-slate-300">Career Operating System Journey</p>
          <p className="text-[11px] text-slate-400 hidden sm:block">Click any stage to continue</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {journeyStages.map((stage) => (
            <button
              key={stage.label}
              type="button"
              onClick={() => onNavigate(stage.tab)}
              className={`text-left rounded-lg border px-3 py-2.5 transition-colors ${
                stage.done
                  ? 'border-cyan-500/35 bg-cyan-500/5 hover:border-cyan-400/60'
                  : 'border-slate-800/90 bg-slate-900/50 hover:border-violet-500/50 hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                <span className={stage.done ? 'text-cyan-400' : 'text-slate-400'}>
                  {stage.num}
                </span>
                {stage.done && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
                )}
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-100">
                {stage.label}
                <span className="sr-only"> ({stage.done ? 'Completed' : 'In progress'})</span>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400 truncate tabular-nums">
                {stage.detail}
              </p>
            </button>
          ))}
        </div>
      </div>
    </SurfaceCard>
  );
});
