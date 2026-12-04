import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Linkedin,
  MessageSquareText,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { useAsyncAction } from '../hooks/useAsyncAction';
import type { InterviewPrepItem } from '../types';
import {
  calculateCareerReadinessBreakdown,
  calculateRoadmapProgress,
} from '../utils/careerMetrics';
import {
  EmptyStateCard,
  ErrorBanner,
  ModuleHeader,
  ProgressBar,
  SkeletonList,
  SurfaceCard,
} from './ui/Primitives';

type InterviewFilter = 'All' | InterviewPrepItem['category'];

const INTERVIEW_FILTERS: InterviewFilter[] = ['All', 'Technical', 'Project', 'Behavioral'];

export function CareerPrepView() {
  const { state, generateCareerPrep, setActiveTab } = useCareerOS();
  const [filter, setFilter] = useState<InterviewFilter>('All');
  const [expandedQuestions, setExpandedQuestions] = useState<Record<number, boolean>>({ 0: true });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const { loading, slowRequest, error, clearError, run } = useAsyncAction<[boolean], boolean>();

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const profile = state.profile;

  const readiness = useMemo(
    () =>
      calculateCareerReadinessBreakdown(
        state.profile,
        state.roadmap,
        state.skillGap,
        state.projects,
        state.weeklyPlan
      ),
    [state.profile, state.roadmap, state.skillGap, state.projects, state.weeklyPlan]
  );

  const roadmapProgress = useMemo(
    () => calculateRoadmapProgress(state.roadmap),
    [state.roadmap]
  );

  const savedProjects = useMemo(
    () => state.projects.filter((p) => p.saved),
    [state.projects]
  );

  if (!profile) return null;

  const kit = state.careerPrep ?? null;
  const targetLabel =
    profile.targetCareer.trim() || profile.careerInterests[0] || 'your career track';
  const kitOutdated =
    Boolean(kit && profile.targetCareer.trim()) &&
    kit!.targetCareer.trim().toLowerCase() !== profile.targetCareer.trim().toLowerCase();

  const handleGenerate = async (forceRefresh = false) => {
    await run(
      async (force) => {
        await generateCareerPrep(force);
        return true;
      },
      'Unable to generate Career Prep kit.',
      forceRefresh
    );
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      setCopiedKey(null);
    }
  };

  const toggleQuestion = (idx: number) => {
    setExpandedQuestions((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const filteredQuestions = kit
    ? kit.interviewQuestions
        .map((q, idx) => ({ item: q, idx }))
        .filter(({ item }) => filter === 'All' || item.category === filter)
    : [];

  return (
    <div className="space-y-6">
      <ModuleHeader
        eyebrow="Professional Identity & Interview Prep · Evidence-Grounded"
        title="Career Prep Studio"
        description={`Craft ATS-ready resume bullets, LinkedIn positioning, and practice interview answers strictly from ${profile.name}'s saved skills, coursework, completed roadmap tasks, and portfolio projects.`}
        actions={
          <>
            <button
              type="button"
              onClick={() => handleGenerate(Boolean(kit))}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {loading
                  ? 'Building Career Prep Kit...'
                  : kit
                    ? 'Refresh Career Prep Kit'
                    : 'Generate Career Prep Kit'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('projects')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              <span>Open Project Studio</span>
            </button>
          </>
        }
      >
        <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
          <span>
            Target: <strong className="text-slate-100">{targetLabel}</strong>
          </span>
          <span>
            Logged Skills:{' '}
            <strong className="font-mono tabular-nums text-cyan-300">{profile.skills.length}</strong>
          </span>
          <span>
            Saved Projects:{' '}
            <strong className="font-mono tabular-nums text-cyan-300">{savedProjects.length}</strong>
          </span>
          <span>
            Completed Roadmap Tasks:{' '}
            <strong className="font-mono tabular-nums text-cyan-300">
              {roadmapProgress.completedTasks}
            </strong>
          </span>
        </div>
        {error && <ErrorBanner message={error} onDismiss={clearError} className="mt-4" />}
      </ModuleHeader>

      {/* Transparent Career Readiness Breakdown */}
      <SurfaceCard className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-xs text-cyan-400 font-medium">
              Transparent Career Readiness Score
            </p>
            <h3 className="mt-0.5 font-display text-lg font-semibold text-slate-100">
              Exact Readiness Breakdown for {targetLabel}
            </h3>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-slate-100 font-mono tabular-nums">
              {readiness.total}
            </span>
            <span className="text-xs text-slate-400 font-mono">/ 100 · {readiness.stageLabel}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {readiness.components.map((comp) => {
            const pct = Math.round((comp.score / comp.maxScore) * 100);
            return (
              <div
                key={comp.id}
                className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-200">{comp.label}</span>
                  <span className="font-mono tabular-nums text-cyan-300">
                    {comp.score}/{comp.maxScore} pts
                  </span>
                </div>
                <ProgressBar
                  percentage={pct}
                  tone={pct >= 70 ? 'cyan' : 'violet'}
                  heightClass="h-1.5"
                  label={comp.label}
                  valueText={`${comp.score} out of ${comp.maxScore} points`}
                />
                <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
                  <span>{comp.detail}</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab(comp.actionTab)}
                    className="text-cyan-400 hover:text-cyan-300 font-medium whitespace-nowrap shrink-0"
                  >
                    Improve
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs text-slate-200">
            <span className="font-semibold text-violet-300">
              Fastest Readiness Gain ({readiness.topBoostRecommendation.pointsGainHint}):{' '}
            </span>
            {readiness.topBoostRecommendation.text}
          </div>
          <button
            type="button"
            onClick={() => setActiveTab(readiness.topBoostRecommendation.targetTab)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap shrink-0"
          >
            <span>{readiness.topBoostRecommendation.actionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </SurfaceCard>

      {kitOutdated && !loading && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-100"
        >
          <span>
            Your target career changed to <strong>{profile.targetCareer}</strong>, while the prep kit
            below targets <strong>{kit?.targetCareer}</strong>.
          </span>
          <button
            type="button"
            onClick={() => handleGenerate(true)}
            className="rounded-lg bg-amber-500/20 border border-amber-400/40 px-3 py-1.5 font-medium text-amber-100 hover:bg-amber-500/30"
          >
            Refresh Kit for {profile.targetCareer}
          </button>
        </div>
      )}

      {loading ? (
        <SkeletonList
          count={3}
          itemHeightClass="h-44"
          statusNote={
            slowRequest
              ? 'Still synthesizing your resume bullets, LinkedIn summary, and interview prep with Gemini...'
              : null
          }
        />
      ) : !kit ? (
        <EmptyStateCard
          title="Turn your real progress into recruiter-ready materials"
          description="Generate a Career Prep Kit to get resume headlines, proof-of-work project bullets, LinkedIn positioning, and practice interview questions grounded strictly in your saved PathPilot profile."
          action={
            <button
              type="button"
              onClick={() => handleGenerate(false)}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-5 py-2.5 text-sm font-medium text-white"
            >
              <Briefcase className="h-4 w-4" aria-hidden="true" />
              <span>Generate Career Prep Kit</span>
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Resume Identity Card */}
            <SurfaceCard className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2.5">
                  <FileText className="h-5 w-5 text-cyan-400 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-cyan-400 font-medium">Resume Foundation</p>
                    <h3 className="font-display text-lg font-semibold text-slate-100">
                      {kit.resumeHeadline}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'bullets',
                      `${kit.resumeHeadline}\n${kit.resumeSummary}\n\n${kit.resumeBullets
                        .map((b) => `- ${b}`)
                        .join('\n')}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 shrink-0"
                >
                  {copiedKey === 'bullets' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedKey === 'bullets' ? 'Copied Resume' : 'Copy Resume Draft'}</span>
                </button>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">{kit.resumeSummary}</p>

              <div>
                <p className="text-xs font-semibold text-slate-200 mb-2">
                  Evidence-Backed Resume Bullets
                </p>
                <ul className="space-y-2 text-xs text-slate-300">
                  {kit.resumeBullets.map((bullet, i) => (
                    <li
                      key={i}
                      className="rounded-lg border border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5 leading-relaxed"
                    >
                      {bullet}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-800/80 space-y-2">
                <p className="text-xs font-semibold text-violet-300">
                  High-Impact Improvements (No Fabricated Experience)
                </p>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-300">
                  {kit.resumeImprovements.map((imp, i) => (
                    <li key={i}>{imp}</li>
                  ))}
                </ul>
                <div className="pt-2 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('skills')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
                  >
                    <span>Close Missing Skills</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('projects')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200"
                  >
                    <span>Build Proof-of-Work Projects</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </SurfaceCard>

            {/* LinkedIn Identity Card */}
            <SurfaceCard className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-2.5">
                  <Linkedin className="h-5 w-5 text-cyan-400 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-cyan-400 font-medium">LinkedIn Optimization</p>
                    <h3 className="font-display text-lg font-semibold text-slate-100">
                      Recruiter Search Positioning
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy('linkedin', `${kit.linkedinHeadline}\n\n${kit.linkedinAbout}`)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 shrink-0"
                >
                  {copiedKey === 'linkedin' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedKey === 'linkedin' ? 'Copied LinkedIn' : 'Copy LinkedIn Bio'}</span>
                </button>
              </div>

              <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-4 space-y-1.5">
                <p className="text-[11px] font-medium text-slate-400">Suggested Headline</p>
                <p className="text-sm font-medium text-slate-100">{kit.linkedinHeadline}</p>
              </div>

              <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-4 space-y-1.5">
                <p className="text-[11px] font-medium text-slate-400">Suggested About Section</p>
                <p className="text-sm text-slate-300 whitespace-pre-line leading-relaxed">
                  {kit.linkedinAbout}
                </p>
              </div>

              <div className="rounded-lg border border-slate-800/70 bg-slate-900/50 p-3.5 text-xs text-slate-400 space-y-1">
                <p className="font-medium text-slate-200">Grounded Student Evidence Used</p>
                <p>
                  {profile.academicYear} · {profile.branch} · {profile.skills.length} logged
                  skills · {savedProjects.length} saved portfolio project
                  {savedProjects.length === 1 ? '' : 's'} · {roadmapProgress.completedTasks}{' '}
                  completed roadmap task{roadmapProgress.completedTasks === 1 ? '' : 's'}.
                </p>
              </div>
            </SurfaceCard>
          </div>

          {/* Interactive Interview Practice */}
          <SurfaceCard className="p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <MessageSquareText
                  className="h-5 w-5 text-violet-400 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs text-cyan-400 font-medium">Interactive Interview Prep</p>
                  <h3 className="font-display text-lg font-semibold text-slate-100">
                    Role-Specific Practice Questions for {kit.targetCareer}
                  </h3>
                </div>
              </div>

              <div
                role="group"
                aria-label="Filter interview questions by type"
                className="flex flex-wrap gap-1.5"
              >
                {INTERVIEW_FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={filter === f}
                    onClick={() => setFilter(f)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      filter === f
                        ? 'border-violet-500/50 bg-violet-500/20 text-slate-100'
                        : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filteredQuestions.map(({ item, idx }) => {
                const isExpanded = Boolean(expandedQuestions[idx]);
                const panelId = `interview-framework-${idx}`;
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-4 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="space-y-1">
                        <span className="inline-block rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-cyan-300">
                          {item.category}
                        </span>
                        <h4 className="text-sm font-semibold text-slate-100">{item.question}</h4>
                      </div>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={panelId}
                        onClick={() => toggleQuestion(idx)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0"
                      >
                        <span>
                          {isExpanded ? 'Hide Framework' : 'Show Answer Framework & Why Asked'}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    {isExpanded && (
                      <div
                        id={panelId}
                        className="pt-3 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-violet-300 mb-1">Why Interviewers Ask This</p>
                          <p className="text-slate-300 leading-relaxed">{item.whyAsked}</p>
                        </div>
                        <div>
                          <p className="font-semibold text-cyan-300 mb-1">
                            Grounded Answer Framework
                          </p>
                          <p className="text-slate-300 leading-relaxed">{item.answerFramework}</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </SurfaceCard>
        </div>
      )}
    </div>
  );
}
