import React, { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CalendarClock,
  Check,
  Info,
  MapPinPlus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useCareerOSData, useCareerOSUI } from '../context/CareerOSContext';
import { SAMPLE_OPPORTUNITIES } from '../data/demoData';
import type { ApplicationStatus, Opportunity, OpportunityCategory } from '../types';
import { APPLICATION_STATUSES, OPPORTUNITY_CATEGORIES } from '../utils/constants';
import {
  classifyOpportunityReadiness,
  getReminderUrgency,
  scoreOpportunityMatch,
  type OpportunityMatchResult,
  type OpportunityReadinessTier,
} from '../utils/careerMetrics';
import {
  INPUT_LIMITS,
  sanitizeIsoDate,
  sanitizeSafeExternalUrl,
  sanitizeText,
} from '../utils/inputSecurity';
import { EmptyStateCard, ErrorBanner, SurfaceCard } from './ui/Primitives';

const CATEGORIES: Array<'All' | OpportunityCategory> = ['All', ...OPPORTUNITY_CATEGORIES];
const READINESS_FILTERS: Array<'All' | OpportunityReadinessTier> = [
  'All',
  'Ready to Apply',
  'Almost Ready',
  'Skill Builder',
];

type OpportunitySortMode = 'match' | 'reminder';

interface OpportunityCardProps {
  opp: Opportunity;
  match: OpportunityMatchResult;
  isBookmarked: boolean;
  status: ApplicationStatus;
  savedReminder: string;
  savedNote: string;
  onToggleBookmark: (id: string) => void;
  onUpdateStatus: (id: string, status: ApplicationStatus) => void;
  onUpdateReminder: (id: string, reminderDate: string, note: string) => void;
  onPracticeSkill: (skillName: string) => void;
  onAddPrepMilestone: (opp: Opportunity, missingSkills: string[]) => void;
  onRemoveCustom?: (id: string) => void;
}

const OpportunityCard = memo(function OpportunityCard({
  opp,
  match,
  isBookmarked,
  status,
  savedReminder,
  savedNote,
  onToggleBookmark,
  onUpdateStatus,
  onUpdateReminder,
  onPracticeSkill,
  onAddPrepMilestone,
  onRemoveCustom,
}: OpportunityCardProps) {
  const safeApplicationUrl = sanitizeSafeExternalUrl(opp.applicationUrl);
  const [editingReminder, setEditingReminder] = useState(false);
  const [reminderDraft, setReminderDraft] = useState(savedReminder);
  const [noteDraft, setNoteDraft] = useState(savedNote);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [addedMilestone, setAddedMilestone] = useState(false);
  const feedbackTimerRef = useRef<number | null>(null);
  const milestoneTimerRef = useRef<number | null>(null);

  const readiness = classifyOpportunityReadiness(match);
  const urgency = getReminderUrgency(savedReminder);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      if (milestoneTimerRef.current !== null) {
        window.clearTimeout(milestoneTimerRef.current);
      }
    };
  }, []);

  const handleSaveReminder = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateReminder(opp.id, reminderDraft, noteDraft);
    setEditingReminder(false);
    setSavedFeedback(true);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleAddPrep = () => {
    onAddPrepMilestone(opp, match.missingSkills);
    setAddedMilestone(true);
    if (milestoneTimerRef.current !== null) {
      window.clearTimeout(milestoneTimerRef.current);
    }
    milestoneTimerRef.current = window.setTimeout(() => setAddedMilestone(false), 2600);
  };

  const readinessColor =
    readiness.tier === 'Ready to Apply'
      ? 'text-emerald-300'
      : readiness.tier === 'Almost Ready'
        ? 'text-cyan-300'
        : 'text-amber-300';

  return (
    <SurfaceCard as="article" className="p-6 flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="text-cyan-400 font-medium">{opp.category}</span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span>{opp.isSampleData ? 'Sample Data' : 'Student-Verified'}</span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-slate-200 tabular-nums">
                {match.matchScore}% match
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className={`font-medium ${readinessColor}`}>{readiness.tier}</span>
            </p>
            <h3 className="mt-1 font-display text-lg font-semibold text-slate-100">{opp.name}</h3>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!opp.isSampleData && onRemoveCustom && (
              <button
                type="button"
                onClick={() => onRemoveCustom(opp.id)}
                aria-label={`Remove ${opp.name}`}
                className="p-2 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-rose-400 transition-colors"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              aria-pressed={isBookmarked}
              onClick={() => onToggleBookmark(opp.id)}
              aria-label={
                isBookmarked ? `Remove bookmark for ${opp.name}` : `Bookmark ${opp.name}`
              }
              className={`p-2 rounded-lg border transition-colors ${
                isBookmarked
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-800 bg-slate-900 text-slate-300 hover:text-slate-100'
              }`}
            >
              {isBookmarked ? (
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">{opp.description}</p>

        <div className="pt-3 border-t border-slate-800/80 space-y-2 text-xs">
          <p className="text-slate-400">
            <span className="font-medium text-slate-200">Eligibility: </span>
            {opp.eligibility}
          </p>
          <p className="text-slate-400">
            <span className="font-medium text-slate-200">Required skills: </span>
            {opp.requiredSkills.join(' · ')}
          </p>
          <p className="text-slate-400">
            <span className="font-medium text-slate-200">Skill overlap: </span>
            {match.matchedSkills.length > 0
              ? `Matched (${match.matchedSkills.join(', ')})`
              : 'New skills to learn'}
            {match.missingSkills.length > 0 && ` · Gap (${match.missingSkills.join(', ')})`}
          </p>
          {match.missingSkills.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onPracticeSkill(match.missingSkills[0])}
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
              >
                <span>Practice {match.missingSkills[0]} in Project Studio</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleAddPrep}
                className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200"
              >
                {addedMilestone ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-300">Added Prep Milestone</span>
                  </>
                ) : (
                  <>
                    <MapPinPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Prep Milestone to Roadmap</span>
                  </>
                )}
              </button>
            </div>
          )}
          <p className="text-slate-400">
            <span className="font-medium text-slate-200">Deadline: </span>
            {opp.deadline ?? (opp.isSampleData ? 'Not verified (sample record)' : 'No deadline logged')}
          </p>
          {(savedReminder || savedNote) && (
            <div className="rounded-lg border border-cyan-500/25 bg-cyan-500/5 px-3 py-2 text-slate-300 space-y-0.5">
              {savedReminder && (
                <p className="font-mono text-cyan-300 flex flex-wrap items-center gap-2">
                  <span>Prep reminder: {savedReminder}</span>
                  {urgency.label && (
                    <span
                      className={
                        urgency.status === 'overdue'
                          ? 'text-rose-300'
                          : urgency.status === 'due-soon'
                            ? 'text-amber-300'
                            : 'text-slate-300'
                      }
                    >
                      · {urgency.label}
                    </span>
                  )}
                </p>
              )}
              {savedNote && <p className="text-slate-400">Note: {savedNote}</p>}
            </div>
          )}
          <p className="text-slate-400 italic">{opp.sourceNote}</p>
        </div>

        {editingReminder && (
          <form
            onSubmit={handleSaveReminder}
            className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-2.5 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor={`rem-date-${opp.id}`}
                  className="block text-slate-300 font-medium mb-1"
                >
                  Target Prep / Reminder Date
                </label>
                <input
                  id={`rem-date-${opp.id}`}
                  type="date"
                  value={reminderDraft}
                  onChange={(e) => setReminderDraft(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor={`rem-note-${opp.id}`}
                  className="block text-slate-300 font-medium mb-1"
                >
                  Application / Prep Note
                </label>
                <input
                  id={`rem-note-${opp.id}`}
                  type="text"
                  maxLength={INPUT_LIMITS.OPPORTUNITY_NOTE_MAX}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="e.g., Polish Python project README first"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-400"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setReminderDraft(savedReminder);
                  setNoteDraft(savedNote);
                  setEditingReminder(false);
                }}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-violet-600 hover:bg-violet-500 px-3 py-1 font-medium text-white"
              >
                Save Reminder
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label htmlFor={`opp-status-${opp.id}`} className="text-xs text-slate-400">
              Status
            </label>
            <select
              id={`opp-status-${opp.id}`}
              value={status}
              onChange={(e) => onUpdateStatus(opp.id, e.target.value as ApplicationStatus)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
            >
              {APPLICATION_STATUSES.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            aria-expanded={editingReminder}
            onClick={() => {
              setReminderDraft(savedReminder);
              setNoteDraft(savedNote);
              setEditingReminder((v) => !v);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 transition-colors"
          >
            {savedFeedback ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <CalendarClock className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            )}
            <span>
              {savedFeedback ? 'Reminder Saved' : savedReminder ? 'Edit Reminder' : 'Set Reminder'}
            </span>
          </button>
        </div>

        {safeApplicationUrl ? (
          <a
            href={safeApplicationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            Verified Application Link
          </a>
        ) : (
          <span className="text-xs text-slate-400">
            {opp.isSampleData ? 'Sample entry · No external URL' : 'No external URL added'}
          </span>
        )}
      </div>
    </SurfaceCard>
  );
});

export function OpportunitiesView() {
  const {
    state,
    toggleOpportunityBookmark,
    updateOpportunityStatus,
    updateOpportunityReminder,
    addCustomOpportunity,
    removeCustomOpportunity,
    addRoadmapMilestone,
  } = useCareerOSData();
  const { practiceSkillInStudio } = useCareerOSUI();

  const [selectedCategory, setSelectedCategory] = useState<'All' | OpportunityCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>('All');
  const [readinessFilter, setReadinessFilter] = useState<'All' | OpportunityReadinessTier>('All');
  const [sortBy, setSortBy] = useState<OpportunitySortMode>('match');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState<OpportunityCategory>('Internship');
  const [customEligibility, setCustomEligibility] = useState('');
  const [customSkills, setCustomSkills] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customDeadline, setCustomDeadline] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const profile = state.profile;
  const bookmarkedSet = useMemo(
    () => new Set(state.opportunityTracking.bookmarkedIds),
    [state.opportunityTracking.bookmarkedIds]
  );

  const allOpportunities = useMemo(
    () => [...(state.opportunityTracking.customOpportunities ?? []), ...SAMPLE_OPPORTUNITIES],
    [state.opportunityTracking.customOpportunities]
  );

  const scoredAll = useMemo(() => {
    if (!profile) return [];
    return allOpportunities.map((opp) => {
      const match = scoreOpportunityMatch(opp, profile);
      const readiness = classifyOpportunityReadiness(match);
      const status = state.opportunityTracking.statusById[opp.id] || 'Not Applied';
      const reminderDate = state.opportunityTracking.reminderById?.[opp.id] || '';
      return {
        opp,
        searchText: `${opp.name} ${opp.description} ${opp.requiredSkills.join(' ')} ${opp.category}`.toLowerCase(),
        match,
        readiness,
        status,
        reminderDate,
      };
    });
  }, [
    allOpportunities,
    profile,
    state.opportunityTracking.statusById,
    state.opportunityTracking.reminderById,
  ]);

  const pipelineCounts = useMemo(() => {
    const counts = {
      Interested: 0,
      Preparing: 0,
      Applied: 0,
      DueSoon: 0,
    };
    for (const item of scoredAll) {
      if (item.status === 'Interested') counts.Interested += 1;
      else if (item.status === 'Preparing') counts.Preparing += 1;
      else if (item.status === 'Applied') counts.Applied += 1;

      const urgency = getReminderUrgency(item.reminderDate);
      if (urgency.status === 'due-soon' || urgency.status === 'overdue') {
        counts.DueSoon += 1;
      }
    }
    return counts;
  }, [scoredAll]);

  const ranked = useMemo(() => {
    const query = deferredSearchQuery.trim().toLowerCase();
    const filtered = scoredAll.filter(({ opp, searchText, readiness, status }) => {
      if (selectedCategory !== 'All' && opp.category !== selectedCategory) {
        return false;
      }
      if (statusFilter !== 'All' && status !== statusFilter) {
        return false;
      }
      if (readinessFilter !== 'All' && readiness.tier !== readinessFilter) {
        return false;
      }
      if (onlyBookmarked && !bookmarkedSet.has(opp.id)) {
        return false;
      }
      if (query) {
        return searchText.includes(query);
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'reminder') {
        if (a.reminderDate && b.reminderDate) {
          return a.reminderDate.localeCompare(b.reminderDate);
        }
        if (a.reminderDate) return -1;
        if (b.reminderDate) return 1;
      }
      return b.match.matchScore - a.match.matchScore;
    });
  }, [
    scoredAll,
    selectedCategory,
    statusFilter,
    readinessFilter,
    onlyBookmarked,
    bookmarkedSet,
    deferredSearchQuery,
    sortBy,
  ]);

  if (!profile) return null;

  const handleAddPrepMilestone = (opp: Opportunity, missingSkills: string[]) => {
    const skillsList = missingSkills.slice(0, 3);
    addRoadmapMilestone({
      phase: 'Career preparation',
      title: `Prepare for ${opp.name}`,
      description: `Close missing skill requirements (${skillsList.join(', ')}) and ready application materials.`,
      estimatedDuration: '1–2 weeks',
      tasks: [
        ...skillsList.map((skill) => `Practice ${skill} fundamentals for ${opp.name}`),
        `Review eligibility & build checklist for ${opp.name}`,
      ],
    });
  };

  const handleAddVerifiedOpportunity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(customName, 140);
    if (!cleanName) {
      setFormError('Please enter the verified opportunity name.');
      return;
    }

    const trimmedUrl = customUrl.trim();
    const safeUrl = trimmedUrl ? sanitizeSafeExternalUrl(trimmedUrl) : null;
    if (trimmedUrl && !safeUrl) {
      setFormError('Please enter a valid http:// or https:// URL (or leave blank).');
      return;
    }

    const parsedDeadline = customDeadline.trim() ? sanitizeIsoDate(customDeadline) : null;
    if (customDeadline.trim() && !parsedDeadline) {
      setFormError('Please enter a valid deadline date (YYYY-MM-DD).');
      return;
    }

    const reqSkills = customSkills
      .split(',')
      .map((s) => sanitizeText(s, 60))
      .filter(Boolean)
      .slice(0, 8);

    const newOpp: Opportunity = {
      id: `opp-user-${Date.now()}`,
      name: cleanName,
      category: customCategory,
      description:
        sanitizeText(customDesc, 400) ||
        `Student-tracked ${customCategory.toLowerCase()} opportunity.`,
      eligibility: sanitizeText(customEligibility, 180) || `${profile.academicYear} applicants`,
      requiredSkills: reqSkills.length > 0 ? reqSkills : ['Python', 'Problem Solving'],
      deadline: parsedDeadline,
      applicationUrl: safeUrl,
      isSampleData: false,
      sourceNote: 'Added and verified by student.',
    };

    addCustomOpportunity(newOpp);
    setCustomName('');
    setCustomEligibility('');
    setCustomSkills('');
    setCustomUrl('');
    setCustomDeadline('');
    setCustomDesc('');
    setFormError(null);
    setShowAddForm(false);
  };

  const reminderCount = Object.keys(state.opportunityTracking.reminderById ?? {}).length;

  return (
    <div className="space-y-6">
      <SurfaceCard className="p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs text-cyan-400 font-medium">
              Opportunity Radar · Hackathons, Internships &amp; Tracking
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-slate-100">
              Explore hackathons, internships, scholarships, and buildathons
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Ranked dynamically against your {profile.skills.length} skills,{' '}
              {profile.academicYear} standing, and {profile.targetCareer || 'career interests'}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {state.opportunityTracking.bookmarkedIds.length} bookmarked · {reminderCount} reminders
            </span>
            <button
              type="button"
              aria-expanded={showAddForm}
              aria-controls="add-verified-opp-form"
              onClick={() => {
                setShowAddForm((v) => !v);
                setFormError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-600/15 hover:bg-violet-600/25 px-3.5 py-2 text-xs font-medium text-violet-200 transition-colors whitespace-nowrap"
            >
              {showAddForm ? (
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Plus className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              )}
              <span>{showAddForm ? 'Close Form' : 'Track Verified Listing'}</span>
            </button>
          </div>
        </div>

        {/* Application Pipeline Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80 text-xs">
          <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 px-3.5 py-2.5">
            <p className="text-slate-400">Interested</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-slate-100 tabular-nums">
              {pipelineCounts.Interested}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 px-3.5 py-2.5">
            <p className="text-slate-400">Preparing</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-cyan-300 tabular-nums">
              {pipelineCounts.Preparing}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 px-3.5 py-2.5">
            <p className="text-slate-400">Applied</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-emerald-300 tabular-nums">
              {pipelineCounts.Applied}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800/80 bg-slate-950/50 px-3.5 py-2.5">
            <p className="text-slate-400">Due Soon / Active Reminders</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-amber-300 tabular-nums">
              {pipelineCounts.DueSoon} / {reminderCount}
            </p>
          </div>
        </div>

        {/* Explicit Sample Data Integrity Disclosure */}
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex items-start gap-3 text-xs text-amber-100">
          <Info className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Sample Demonstration Data Notice:</strong> Built-in entries are sample records
            illustrating role-skill matching, status tracking, and personal prep reminders without
            fabricating external deadlines or company URLs. Use{' '}
            <strong>Track Verified Listing</strong> to save real internships or hackathons you find.
          </p>
        </div>

        {showAddForm && (
          <form
            id="add-verified-opp-form"
            onSubmit={handleAddVerifiedOpportunity}
            noValidate
            className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-4"
          >
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Log a Verified Opportunity or Internship
              </h3>
              <p className="text-xs text-slate-400">
                Save a real opportunity link, deadline, and required skills to track role readiness
                and application reminders.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label htmlFor="custom-opp-name" className="block font-medium text-slate-300 mb-1">
                  Title{' '}
                  <span className="text-rose-400" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only">(required)</span>
                </label>
                <input
                  id="custom-opp-name"
                  type="text"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(formError && !customName.trim())}
                  maxLength={140}
                  value={customName}
                  onChange={(e) => {
                    setCustomName(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="e.g., Summer SWE Intern"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 placeholder:text-slate-400"
                />
              </div>
              <div>
                <label htmlFor="custom-opp-cat" className="block font-medium text-slate-300 mb-1">
                  Category
                </label>
                <select
                  id="custom-opp-cat"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value as OpportunityCategory)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
                >
                  {OPPORTUNITY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="custom-opp-deadline" className="block font-medium text-slate-300 mb-1">
                  Official Deadline (optional)
                </label>
                <input
                  id="custom-opp-deadline"
                  type="date"
                  value={customDeadline}
                  onChange={(e) => {
                    setCustomDeadline(e.target.value);
                    setFormError(null);
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label htmlFor="custom-opp-skills" className="block font-medium text-slate-300 mb-1">
                  Required Skills (comma separated)
                </label>
                <input
                  id="custom-opp-skills"
                  type="text"
                  maxLength={200}
                  value={customSkills}
                  onChange={(e) => setCustomSkills(e.target.value)}
                  placeholder="e.g., Python, Git, SQL"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 placeholder:text-slate-400"
                />
              </div>
              <div>
                <label htmlFor="custom-opp-url" className="block font-medium text-slate-300 mb-1">
                  Verified Official URL (https://)
                </label>
                <input
                  id="custom-opp-url"
                  type="url"
                  maxLength={300}
                  value={customUrl}
                  onChange={(e) => {
                    setCustomUrl(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="https://example.org/apply"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label htmlFor="custom-opp-elig" className="block font-medium text-slate-300 mb-1">
                  Eligibility
                </label>
                <input
                  id="custom-opp-elig"
                  type="text"
                  maxLength={180}
                  value={customEligibility}
                  onChange={(e) => setCustomEligibility(e.target.value)}
                  placeholder="e.g., First-year B.Tech students"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 placeholder:text-slate-400"
                />
              </div>
              <div>
                <label htmlFor="custom-opp-desc" className="block font-medium text-slate-300 mb-1">
                  Short Summary
                </label>
                <input
                  id="custom-opp-desc"
                  type="text"
                  maxLength={400}
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder="Role focus or hackathon theme..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 placeholder:text-slate-400"
                />
              </div>
            </div>

            {formError && <ErrorBanner message={formError} compact />}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-medium text-white"
              >
                Save Verified Listing
              </button>
            </div>
          </form>
        )}

        <div className="pt-2 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                maxLength={100}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, skill, or description..."
                aria-label="Search opportunities"
                className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 pl-10 pr-4 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
              />
            </div>

            <button
              type="button"
              aria-pressed={onlyBookmarked}
              onClick={() => setOnlyBookmarked((b) => !b)}
              className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                onlyBookmarked
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bookmarked Only</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <label htmlFor="opp-readiness-filter" className="text-slate-400">
                Readiness
              </label>
              <select
                id="opp-readiness-filter"
                value={readinessFilter}
                onChange={(e) =>
                  setReadinessFilter(e.target.value as 'All' | OpportunityReadinessTier)
                }
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
              >
                {READINESS_FILTERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {tier}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="opp-status-filter" className="text-slate-400">
                Status
              </label>
              <select
                id="opp-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | ApplicationStatus)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
              >
                <option value="All">All Statuses</option>
                {APPLICATION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="opp-sort" className="text-slate-400">
                Sort
              </label>
              <select
                id="opp-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as OpportunitySortMode)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
              >
                <option value="match">Best Skill Match</option>
                <option value="reminder">Upcoming Reminder First</option>
              </select>
            </div>
          </div>

          <div
            role="group"
            aria-label="Filter opportunities by category"
            className="flex flex-wrap items-center gap-1.5"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-900 text-slate-300 hover:text-slate-100 border border-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <p className="sr-only" aria-live="polite">
            Showing {ranked.length} {ranked.length === 1 ? 'opportunity' : 'opportunities'}
          </p>
        </div>
      </SurfaceCard>

      {ranked.length === 0 ? (
        <EmptyStateCard
          title="No matching opportunities found"
          description='Try clearing your search filter, resetting readiness/status filters, or switching back to "All" categories.'
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {ranked.map(({ opp, match }) => (
            <OpportunityCard
              key={opp.id}
              opp={opp}
              match={match}
              isBookmarked={bookmarkedSet.has(opp.id)}
              status={state.opportunityTracking.statusById[opp.id] || 'Not Applied'}
              savedReminder={state.opportunityTracking.reminderById?.[opp.id] || ''}
              savedNote={state.opportunityTracking.notesById?.[opp.id] || ''}
              onToggleBookmark={toggleOpportunityBookmark}
              onUpdateStatus={updateOpportunityStatus}
              onUpdateReminder={updateOpportunityReminder}
              onPracticeSkill={practiceSkillInStudio}
              onAddPrepMilestone={handleAddPrepMilestone}
              onRemoveCustom={opp.isSampleData ? undefined : removeCustomOpportunity}
            />
          ))}
        </div>
      )}
    </div>
  );
}
