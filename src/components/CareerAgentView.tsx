import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  MapPinPlus,
  Send,
  Trash2,
} from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { useAsyncAction } from '../hooks/useAsyncAction';
import {
  buildDynamicAgentPrompts,
  calculateCareerReadiness,
  calculateRoadmapProgress,
  calculateWeeklyProgress,
} from '../utils/careerMetrics';
import { INPUT_LIMITS, validateAgentMessageInput } from '../utils/inputSecurity';
import { ErrorBanner, SurfaceCard } from './ui/Primitives';

export function CareerAgentView() {
  const {
    state,
    sendAgentPrompt,
    applyAgentWeeklyPlan,
    applyAgentMilestone,
    clearChat,
    setActiveTab,
    practiceSkillInStudio,
  } = useCareerOS();
  const [input, setInput] = useState('');
  const [planNotice, setPlanNotice] = useState<'created' | 'proposed' | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showContextSnapshot, setShowContextSnapshot] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const { loading: sending, slowRequest, error, clearError, run } = useAsyncAction<
    [string],
    { createdWeeklyPlan: boolean; proposedWeeklyPlan: boolean }
  >();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const profile = state.profile;
  const roadmapProgress = useMemo(
    () => calculateRoadmapProgress(state.roadmap),
    [state.roadmap]
  );
  const weeklyProgress = useMemo(
    () => calculateWeeklyProgress(state.weeklyPlan),
    [state.weeklyPlan]
  );
  const readiness = useMemo(
    () =>
      calculateCareerReadiness(
        state.profile,
        state.roadmap,
        state.skillGap,
        state.projects,
        state.weeklyPlan
      ),
    [state.profile, state.roadmap, state.skillGap, state.projects, state.weeklyPlan]
  );

  const suggestedQuestions = useMemo(() => buildDynamicAgentPrompts(state), [state]);

  const savedProjectCount = useMemo(
    () => state.projects.filter((p) => p.saved).length,
    [state.projects]
  );
  const topSkillGaps = useMemo(
    () =>
      (state.skillGap?.items ?? [])
        .filter((i) => i.currentLevel < i.targetLevel)
        .slice(0, 4)
        .map((i) => `${i.skill} (${i.currentLevel}/${i.targetLevel})`),
    [state.skillGap]
  );

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!profile) return null;

  const handleCopyAdvice = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(msgId);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedMsgId((prev) => (prev === msgId ? null : prev));
      }, 2200);
    } catch {
      setCopiedMsgId(null);
    }
  };

  const submitQuestion = async (text: string) => {
    if (sending) return;
    const checked = validateAgentMessageInput(text);
    if (!checked.ok || !checked.value) {
      setValidationError(checked.error || 'Please enter a valid question.');
      return;
    }

    setValidationError(null);
    const cleaned = checked.value;
    const fromInput = text === input;
    setPlanNotice(null);
    if (fromInput) setInput('');

    const result = await run(
      sendAgentPrompt,
      'Unable to reach AI Career Agent.',
      cleaned
    );

    if (!result) {
      if (fromInput) setInput(cleaned);
      return;
    }

    if (result.createdWeeklyPlan) {
      setPlanNotice('created');
    } else if (result.proposedWeeklyPlan) {
      setPlanNotice('proposed');
    }

    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = window.setTimeout(() => {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      messagesEndRef.current?.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }, 60);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuestion(input);
  };

  return (
    <div className="space-y-6">
      <SurfaceCard className="p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <p className="text-xs text-cyan-400 font-medium">
              AI Career Agent · Central Career OS Intelligence
            </p>
            <h2 className="mt-0.5 font-display text-xl font-semibold text-slate-100">
              Connected guidance across discovery, roadmap, skills, projects, and career prep
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Active Context: {profile.name} ({profile.academicYear} · {profile.branch}) · Target:{' '}
              {profile.targetCareer || 'Undecided'} · Readiness:{' '}
              <span className="font-mono tabular-nums text-cyan-300">{readiness}%</span> · Roadmap:{' '}
              <span className="font-mono tabular-nums">{roadmapProgress.percentage}%</span> ·
              Weekly:{' '}
              <span className="font-mono tabular-nums">
                {weeklyProgress.completed}/{weeklyProgress.total}
              </span>{' '}
              · {profile.hoursPerDay} hrs/day
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              aria-expanded={showContextSnapshot}
              aria-controls="agent-live-context"
              onClick={() => setShowContextSnapshot((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 whitespace-nowrap"
            >
              <span>{showContextSnapshot ? 'Hide Live Context' : 'View Live Context'}</span>
              {showContextSnapshot ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            {state.chatMessages.length > 0 && (
              <button
                type="button"
                onClick={clearChat}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Conversation</span>
              </button>
            )}
          </div>
        </div>

        {showContextSnapshot && (
          <div
            id="agent-live-context"
            className="mt-4 rounded-lg border border-slate-800/90 bg-slate-950/70 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
          >
            <div>
              <p className="text-slate-400">Skills &amp; Top Gaps</p>
              <p className="mt-0.5 text-slate-200">
                {profile.skills.length} logged ·{' '}
                {topSkillGaps.length > 0
                  ? topSkillGaps.join(', ')
                  : state.skillGap
                    ? 'All target skills met'
                    : 'Gap analysis not run yet'}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Roadmap &amp; Weekly Plan</p>
              <p className="mt-0.5 text-slate-200">
                {roadmapProgress.completedTasks}/{roadmapProgress.totalTasks} milestone tasks ·{' '}
                {weeklyProgress.completed}/{weeklyProgress.total} weekly tasks
              </p>
            </div>
            <div>
              <p className="text-slate-400">Portfolio &amp; Career Prep</p>
              <p className="mt-0.5 text-slate-200">
                {savedProjectCount} saved project{savedProjectCount === 1 ? '' : 's'} ·{' '}
                {state.careerPrep ? 'Prep kit ready' : 'Prep kit not generated'}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Tracked Opportunities</p>
              <p className="mt-0.5 text-slate-200">
                {state.opportunityTracking.bookmarkedIds.length} bookmarked ·{' '}
                {Object.keys(state.opportunityTracking.reminderById ?? {}).length} reminders
              </p>
            </div>
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-slate-800/80">
          <p id="suggested-prompts-label" className="text-xs text-slate-400 mb-2">
            Suggested prompts (adapted to your current progress)
          </p>
          <div
            role="group"
            aria-labelledby="suggested-prompts-label"
            className="flex flex-wrap gap-2"
          >
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => submitQuestion(q)}
                className="rounded-lg border border-slate-700/80 bg-slate-900/80 hover:border-violet-500/50 hover:bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-slate-200 disabled:opacity-50 transition-colors text-left"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </SurfaceCard>

      {planNotice === 'created' && (
        <div
          role="status"
          className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-cyan-100"
        >
          <span>
            Your 7-day Weekly Action Plan has been updated and saved to your Dashboard.
          </span>
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="rounded-lg bg-cyan-500/20 border border-cyan-400/40 px-3 py-1.5 font-medium text-cyan-100 hover:bg-cyan-500/30"
          >
            View Weekly Planner on Dashboard
          </button>
        </div>
      )}

      {planNotice === 'proposed' && (
        <div
          role="status"
          className="rounded-xl border border-violet-500/40 bg-violet-500/10 px-5 py-3.5 text-xs text-violet-100"
        >
          A new 7-day Weekly Plan draft is ready in the conversation below. Review it and click{' '}
          <strong>Apply This 7-Day Plan to Dashboard</strong> when you want to replace your current
          weekly tasks.
        </div>
      )}

      <SurfaceCard className="flex flex-col min-h-[420px]">
        <div
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          aria-label="Conversation with AI Career Agent"
          className="flex-1 p-6 space-y-5 max-h-[560px] overflow-y-auto"
        >
          {state.chatMessages.length === 0 ? (
            <div className="py-12 text-center space-y-3 max-w-lg mx-auto">
              <div
                aria-hidden="true"
                className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-violet-600/20 border border-violet-500/30 text-violet-300"
              >
                <Bot className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-slate-100">
                Start a session with your AI Career Agent
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Select one of the suggested prompts above or ask any question. Responses adapt
                directly to your readiness score, roadmap milestones, skill gaps, saved projects,
                and tracked opportunities—and keep you in control before changing your plan.
              </p>
            </div>
          ) : (
            state.chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-3xl rounded-xl px-4 py-3.5 text-sm ${
                    msg.role === 'user'
                      ? 'bg-violet-600 text-white'
                      : 'border border-slate-800 bg-slate-900/80 text-slate-200 space-y-3'
                  }`}
                >
                  <span className="sr-only">
                    {msg.role === 'user' ? 'You asked: ' : 'AI Career Agent replied: '}
                  </span>
                  <p className="whitespace-pre-line leading-relaxed">{msg.content}</p>

                  {msg.role === 'assistant' && msg.whyUseful && (
                    <div className="pt-2.5 border-t border-slate-800/90 text-xs text-slate-300">
                      <span className="font-medium text-cyan-400">
                        Why this recommendation matters:{' '}
                      </span>
                      {msg.whyUseful}
                    </div>
                  )}

                  {msg.role === 'assistant' && msg.suggestedNextAction && (
                    <div className="text-xs text-slate-300">
                      <span className="font-medium text-violet-300">Next action: </span>
                      {msg.suggestedNextAction}
                    </div>
                  )}

                  {msg.role === 'assistant' && (
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      {msg.recommendedAction && (
                        <button
                          type="button"
                          onClick={() => {
                            const action = msg.recommendedAction!;
                            if (action.targetTab === 'projects' && action.focusSkill) {
                              practiceSkillInStudio(action.focusSkill);
                            } else {
                              setActiveTab(action.targetTab);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-colors"
                        >
                          <span>{msg.recommendedAction.label}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyAdvice(
                            msg.id,
                            [
                              msg.content,
                              msg.whyUseful ? `Why this matters: ${msg.whyUseful}` : '',
                              msg.suggestedNextAction
                                ? `Next action: ${msg.suggestedNextAction}`
                                : '',
                            ]
                              .filter(Boolean)
                              .join('\n\n')
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors"
                      >
                        {copiedMsgId === msg.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{copiedMsgId === msg.id ? 'Copied Advice' : 'Copy Advice'}</span>
                      </button>
                    </div>
                  )}

                  {msg.role === 'assistant' && msg.suggestedMilestone && (
                    <div className="rounded-lg border border-cyan-500/30 bg-slate-950/70 p-3.5 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-200">
                          <MapPinPlus className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                          <span>
                            Suggested Roadmap Milestone ({msg.suggestedMilestone.phase} ·{' '}
                            {msg.suggestedMilestone.estimatedDuration})
                          </span>
                        </span>
                        {msg.milestoneApplied && (
                          <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Added to Roadmap</span>
                          </span>
                        )}
                      </div>
                      <p className="font-medium text-slate-100">{msg.suggestedMilestone.title}</p>
                      <p className="text-slate-400">{msg.suggestedMilestone.description}</p>
                      <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-300">
                        {msg.suggestedMilestone.tasks.map((t, idx) => (
                          <li key={idx}>{t}</li>
                        ))}
                      </ul>
                      <div className="pt-1">
                        {msg.milestoneApplied ? (
                          <button
                            type="button"
                            onClick={() => setActiveTab('roadmap')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 px-3 py-1.5 font-medium text-cyan-100"
                          >
                            <span>View Roadmap</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => applyAgentMilestone(msg.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 px-3 py-1.5 font-medium text-white"
                          >
                            <span>Add Milestone to Roadmap</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {msg.role === 'assistant' &&
                    msg.suggestedWeeklyPlan &&
                    msg.suggestedWeeklyPlan.length > 0 && (
                      <div className="rounded-lg border border-violet-500/30 bg-slate-950/70 p-3.5 space-y-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-violet-200">
                            <CalendarCheck2 className="h-4 w-4 text-violet-400" aria-hidden="true" />
                            <span>
                              Drafted 7-Day Weekly Plan ({msg.suggestedWeeklyPlan.length} tasks)
                            </span>
                          </span>
                          {msg.weeklyPlanApplied ? (
                            <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Applied to Dashboard</span>
                            </span>
                          ) : null}
                        </div>

                        <ul className="space-y-1 text-[11px] text-slate-300">
                          {msg.suggestedWeeklyPlan.slice(0, 7).map((task) => (
                            <li key={task.id} className="flex items-center justify-between gap-2">
                              <span className="truncate">
                                <strong className="text-cyan-300">{task.day}:</strong>{' '}
                                {task.taskName}
                              </span>
                              <span className="font-mono text-slate-400 shrink-0">
                                {task.estimatedMinutes}m
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="pt-1 flex flex-wrap gap-2">
                          {msg.weeklyPlanApplied ? (
                            <button
                              type="button"
                              onClick={() => setActiveTab('dashboard')}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 px-3 py-1.5 font-medium text-cyan-100"
                            >
                              <span>View Weekly Planner</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => applyAgentWeeklyPlan(msg.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1.5 font-medium text-white"
                            >
                              <span>Apply This 7-Day Plan to Dashboard</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                  {msg.role === 'assistant' &&
                    msg.groundedFactsUsed &&
                    msg.groundedFactsUsed.length > 0 && (
                      <div className="pt-2 border-t border-slate-800/70 text-[11px] text-slate-400">
                        <span className="font-medium text-slate-300">
                          Grounded in saved context:{' '}
                        </span>
                        {msg.groundedFactsUsed.join(' · ')}
                      </div>
                    )}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex justify-start" role="status" aria-busy="true">
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-xs text-slate-300">
                {slowRequest
                  ? 'Still working — synthesizing your roadmap, gaps, and weekly schedule...'
                  : 'Analyzing your profile, roadmap, and skill gaps...'}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {(validationError || error) && (
          <ErrorBanner
            id="agent-error-banner"
            message={validationError || error || ''}
            onDismiss={() => {
              setValidationError(null);
              clearError();
            }}
            compact
            className="mx-6 mb-3"
          />
        )}

        <form
          onSubmit={handleFormSubmit}
          className="p-4 border-t border-slate-800/80 space-y-1.5"
        >
          <div className="flex items-center gap-3">
            <label htmlFor="agent-input" className="sr-only">
              Ask AI Career Agent
            </label>
            <input
              id="agent-input"
              type="text"
              maxLength={2500}
              value={input}
              aria-invalid={Boolean(validationError || error)}
              aria-describedby={
                validationError || error
                  ? 'agent-error-banner agent-input-hint'
                  : 'agent-input-hint'
              }
              onChange={(e) => {
                setInput(e.target.value);
                if (validationError) setValidationError(null);
              }}
              disabled={sending}
              placeholder="Ask about your next skill, readiness, project ideas, or weekly schedule..."
              className="flex-1 rounded-lg border border-slate-700/80 bg-slate-950/70 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:border-violet-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50 transition-colors shrink-0"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Send</span>
            </button>
          </div>
          <div className="flex justify-end">
            <span
              id="agent-input-hint"
              className={`text-[11px] font-mono tabular-nums ${
                input.length > INPUT_LIMITS.AGENT_MESSAGE_MAX ? 'text-rose-400' : 'text-slate-400'
              }`}
            >
              {input.length}/{INPUT_LIMITS.AGENT_MESSAGE_MAX} characters
            </span>
          </div>
        </form>
      </SurfaceCard>
    </div>
  );
}
