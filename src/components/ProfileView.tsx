import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, Plus, RotateCcw, Shield, Sparkles, Trash2 } from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import { ACADEMIC_YEARS, EDUCATION_LEVELS } from '../data/demoData';
import type { SkillCategory, StudentProfile } from '../types';
import {
  INPUT_LIMITS,
  sanitizeStudentProfile,
  sanitizeText,
} from '../utils/inputSecurity';
import { ErrorBanner, ProficiencySelect, SurfaceCard } from './ui/Primitives';

interface EditableListColumnProps {
  label: string;
  items: string[];
  placeholder: string;
  onAdd: (value: string) => void;
  onRemove: (value: string) => void;
}

function EditableListColumn({
  label,
  items,
  placeholder,
  onAdd,
  onRemove,
}: EditableListColumnProps) {
  const [inputVal, setInputVal] = useState('');
  const inputId = useId();

  const handleSubmit = () => {
    const cleaned = sanitizeText(inputVal, INPUT_LIMITS.TAG_ITEM_MAX);
    if (!cleaned) return;
    onAdd(cleaned);
    setInputVal('');
  };

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="block font-medium text-slate-300">
        {label}
      </label>
      <div className="flex gap-1.5">
        <input
          id={inputId}
          type="text"
          maxLength={INPUT_LIMITS.TAG_ITEM_MAX}
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder={placeholder}
          className="flex-1 min-w-0 rounded-lg border border-slate-700/80 bg-slate-950/70 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
        />
        <button
          type="button"
          onClick={handleSubmit}
          aria-label={`Add to ${label}`}
          className="rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-slate-200"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      <div className="space-y-1">
        {items.map((item) => (
          <div key={item} className="flex items-center justify-between gap-2 text-slate-300">
            <span className="truncate">{item}</span>
            <button
              type="button"
              onClick={() => onRemove(item)}
              aria-label={`Remove ${item} from ${label}`}
              className="p-1.5 -m-1 rounded text-slate-400 hover:text-rose-400 shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProfileView() {
  const { state, updateProfile, loadDemo, resetAll } = useCareerOS();

  const [form, setForm] = useState<StudentProfile | null>(state.profile);
  const [hoursInput, setHoursInput] = useState(
    state.profile ? String(state.profile.hoursPerDay) : '2'
  );
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState<SkillCategory>('technical');
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const bannerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setForm(state.profile);
    setHoursInput(state.profile ? String(state.profile.hoursPerDay) : '2');
    setError(null);
    setConfirmClear(false);
  }, [state.profile]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, []);

  if (!form) return null;

  const educationOptions = EDUCATION_LEVELS.includes(form.educationLevel)
    ? EDUCATION_LEVELS
    : [form.educationLevel, ...EDUCATION_LEVELS];
  const academicYearOptions = ACADEMIC_YEARS.includes(form.academicYear)
    ? ACADEMIC_YEARS
    : [form.academicYear, ...ACADEMIC_YEARS];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(form.name, INPUT_LIMITS.NAME_MAX);
    const cleanBranch = sanitizeText(form.branch, INPUT_LIMITS.BRANCH_MAX);
    const cleanYear = sanitizeText(form.academicYear, INPUT_LIMITS.YEAR_MAX);
    if (!cleanName || !cleanBranch || !cleanYear) {
      setError('Student name, academic year, and branch/stream cannot be empty.');
      return;
    }
    if (form.name.trim().length > INPUT_LIMITS.NAME_MAX) {
      setError(`Student name must be ${INPUT_LIMITS.NAME_MAX} characters or fewer.`);
      return;
    }
    if (form.branch.trim().length > INPUT_LIMITS.BRANCH_MAX) {
      setError(`Branch/stream must be ${INPUT_LIMITS.BRANCH_MAX} characters or fewer.`);
      return;
    }
    if (form.targetCareer.trim().length > INPUT_LIMITS.CAREER_MAX) {
      setError(`Target career must be ${INPUT_LIMITS.CAREER_MAX} characters or fewer.`);
      return;
    }
    const parsedHours = hoursInput.trim() === '' ? Number.NaN : Number(hoursInput);
    if (!Number.isFinite(parsedHours) || parsedHours < 0.5 || parsedHours > 12) {
      setError('Learning availability must be between 0.5 and 12 hours per day.');
      return;
    }
    if (form.skills.length === 0) {
      setError('Keep at least one technical or non-technical skill in your profile.');
      return;
    }
    const sanitized = sanitizeStudentProfile({ ...form, hoursPerDay: parsedHours });
    if (!sanitized) {
      setError('Please enter valid student profile details.');
      return;
    }
    setError(null);
    updateProfile(sanitized);
    setSavedBanner(true);
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => setSavedBanner(false), 3000);
  };

  const handleAddArrayItem = (
    field: 'favoriteSubjects' | 'interests' | 'strengths',
    value: string
  ) => {
    const cleaned = sanitizeText(value, INPUT_LIMITS.TAG_ITEM_MAX);
    if (!cleaned) return;
    setForm((prev) =>
      prev
        ? {
            ...prev,
            [field]:
              prev[field].some((item) => item.toLowerCase() === cleaned.toLowerCase()) ||
              prev[field].length >= INPUT_LIMITS.MAX_TAGS_PER_FIELD
                ? prev[field]
                : [...prev[field], cleaned],
          }
        : null
    );
  };

  const handleRemoveArrayItem = (
    field: 'favoriteSubjects' | 'interests' | 'strengths',
    value: string
  ) => {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            [field]: prev[field].filter((item) => item !== value),
          }
        : null
    );
  };

  const handleAddSkill = () => {
    const trimmed = sanitizeText(newSkillName, INPUT_LIMITS.SKILL_NAME_MAX);
    if (!trimmed) return;
    if (
      form.skills.length >= INPUT_LIMITS.MAX_SKILLS ||
      form.skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())
    ) {
      setNewSkillName('');
      return;
    }
    setForm((prev) =>
      prev
        ? {
            ...prev,
            skills: [
              ...prev.skills,
              {
                id: `sk-${Date.now()}`,
                name: trimmed,
                category: newSkillCategory,
                proficiency: 2,
              },
            ],
          }
        : null
    );
    setNewSkillName('');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header Card */}
      <SurfaceCard className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          {form.avatarUrl ? (
            <img
              src={form.avatarUrl}
              alt={form.name}
              width={64}
              height={64}
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-xl object-cover border border-slate-700/80 shrink-0"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-16 w-16 items-center justify-center rounded-xl bg-violet-600/20 border border-violet-500/30 text-violet-200 font-display text-2xl font-semibold shrink-0"
            >
              {form.name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <p className="text-xs text-cyan-400 font-medium">
              Student Profile · {state.isDemoProfile ? 'Demo Student (Alex)' : 'Custom Profile'}
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-semibold text-slate-100">
              {form.name}
            </h2>
            <p className="text-xs text-slate-400">
              {form.educationLevel} · {form.academicYear} · {form.branch}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-600/15 hover:bg-violet-600/25 px-3.5 py-2 text-xs font-medium text-violet-200 transition-colors whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            <span>Reset Demo Data (Alex)</span>
          </button>
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start Fresh</span>
            </button>
          ) : (
            <div className="flex items-center gap-2" role="group" aria-label="Confirm profile reset">
              <button
                type="button"
                onClick={() => {
                  setConfirmClear(false);
                  resetAll();
                }}
                className="rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-2 text-xs font-medium text-white whitespace-nowrap"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </SurfaceCard>

      {/* Edit Form */}
      <form
        onSubmit={handleSave}
        noValidate
        className="rounded-xl border border-slate-800/90 bg-[#0D1528] p-6 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Student Name
              <span className="text-rose-400 ml-1" aria-hidden="true">
                *
              </span>
              <span className="sr-only"> (required)</span>
            </label>
            <input
              id="prof-name"
              type="text"
              required
              aria-required="true"
              aria-invalid={Boolean(error && !form.name.trim())}
              aria-describedby={error ? 'prof-form-error' : undefined}
              maxLength={INPUT_LIMITS.NAME_MAX}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-slate-100 focus:border-violet-500"
            />
          </div>

          <div>
            <label
              htmlFor="prof-target"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Target Career
            </label>
            <input
              id="prof-target"
              type="text"
              maxLength={INPUT_LIMITS.CAREER_MAX}
              value={form.targetCareer}
              onChange={(e) => setForm({ ...form, targetCareer: e.target.value })}
              placeholder="e.g., AI/ML Engineer"
              className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
            />
          </div>

          <div>
            <label htmlFor="prof-edu" className="block text-xs font-medium text-slate-300 mb-1.5">
              Education Level
            </label>
            <select
              id="prof-edu"
              value={form.educationLevel}
              onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
              className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-slate-100 focus:border-violet-500"
            >
              {educationOptions.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prof-year" className="block text-xs font-medium text-slate-300 mb-1.5">
              Academic Year
              <span className="text-rose-400 ml-1" aria-hidden="true">
                *
              </span>
              <span className="sr-only"> (required)</span>
            </label>
            <select
              id="prof-year"
              required
              aria-required="true"
              value={form.academicYear}
              onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
              className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-slate-100 focus:border-violet-500"
            >
              {academicYearOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-branch"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Branch / Stream
              <span className="text-rose-400 ml-1" aria-hidden="true">
                *
              </span>
              <span className="sr-only"> (required)</span>
            </label>
            <input
              id="prof-branch"
              type="text"
              required
              aria-required="true"
              aria-invalid={Boolean(error && !form.branch.trim())}
              aria-describedby={error ? 'prof-form-error' : undefined}
              maxLength={INPUT_LIMITS.BRANCH_MAX}
              value={form.branch}
              onChange={(e) => setForm({ ...form, branch: e.target.value })}
              className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-slate-100 focus:border-violet-500"
            />
          </div>

          <div>
            <label
              htmlFor="prof-hours"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Learning Hours / Day
              <span className="text-rose-400 ml-1" aria-hidden="true">
                *
              </span>
              <span className="sr-only"> (required, 0.5 to 12 hours)</span>
            </label>
            <input
              id="prof-hours"
              type="number"
              required
              aria-required="true"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'prof-form-error' : undefined}
              min={0.5}
              max={12}
              step={0.5}
              value={hoursInput}
              onChange={(e) => {
                const raw = e.target.value;
                setHoursInput(raw);
                setForm({
                  ...form,
                  hoursPerDay: raw.trim() === '' ? Number.NaN : Number(raw),
                });
              }}
              className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-violet-500"
            />
          </div>
        </div>

        {/* Editable Subjects, Interests, and Strengths */}
        <div className="pt-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          <EditableListColumn
            label="Favorite Subjects"
            items={form.favoriteSubjects}
            placeholder="Add subject..."
            onAdd={(val) => handleAddArrayItem('favoriteSubjects', val)}
            onRemove={(val) => handleRemoveArrayItem('favoriteSubjects', val)}
          />
          <EditableListColumn
            label="Interests"
            items={form.interests}
            placeholder="Add interest..."
            onAdd={(val) => handleAddArrayItem('interests', val)}
            onRemove={(val) => handleRemoveArrayItem('interests', val)}
          />
          <EditableListColumn
            label="Strengths"
            items={form.strengths}
            placeholder="Add strength..."
            onAdd={(val) => handleAddArrayItem('strengths', val)}
            onRemove={(val) => handleRemoveArrayItem('strengths', val)}
          />
        </div>

        {/* Skills List */}
        <div className="pt-4 border-t border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">Skills &amp; Proficiency</h3>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {form.skills.length} skills
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              maxLength={INPUT_LIMITS.SKILL_NAME_MAX}
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              placeholder="Add skill (e.g., NumPy, Git)..."
              aria-label="Add skill to profile"
              className="flex-1 min-w-[180px] rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
            />
            <select
              value={newSkillCategory}
              onChange={(e) => setNewSkillCategory(e.target.value as SkillCategory)}
              aria-label="New skill category"
              className="rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs text-slate-100"
            >
              <option value="technical">Technical</option>
              <option value="non-technical">Non-Technical</option>
            </select>
            <button
              type="button"
              onClick={handleAddSkill}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3.5 py-2 text-xs font-medium text-slate-100"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </button>
          </div>

          <div className="divide-y divide-slate-800/80 border border-slate-800/80 rounded-lg bg-slate-950/40">
            {form.skills.map((skill) => (
              <div
                key={skill.id}
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
              >
                <div>
                  <span className="font-medium text-slate-100">{skill.name}</span>
                  <span className="mx-1.5 text-slate-400" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-400 capitalize">{skill.category}</span>
                </div>
                <div className="flex items-center gap-2">
                  <ProficiencySelect
                    ariaLabel={`Proficiency for ${skill.name}`}
                    value={skill.proficiency}
                    onChange={(lvl) =>
                      setForm({
                        ...form,
                        skills: form.skills.map((s) =>
                          s.id === skill.id ? { ...s, proficiency: lvl } : s
                        ),
                      })
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        skills: form.skills.filter((s) => s.id !== skill.id),
                      })
                    }
                    aria-label={`Delete skill ${skill.name}`}
                    className="p-1.5 -m-0.5 rounded text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <ErrorBanner id="prof-form-error" message={error} onDismiss={() => setError(null)} compact />
        )}

        <div className="flex items-center justify-between pt-2">
          <div>
            {savedBanner && (
              <span role="status" className="inline-flex items-center gap-1.5 text-xs text-cyan-400">
                <Check className="h-4 w-4" aria-hidden="true" />
                Profile saved to local storage
              </span>
            )}
          </div>
          <button
            type="submit"
            className="rounded-lg bg-violet-600 hover:bg-violet-500 px-5 py-2.5 text-sm font-medium text-white transition-colors"
          >
            Save Profile Changes
          </button>
        </div>
      </form>

      {/* Privacy & Local Data Control */}
      <SurfaceCard className="p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 shrink-0"
          >
            <Shield className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h3 className="font-display text-base font-semibold text-slate-100">
              Privacy &amp; Local Data Storage
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              PathPilot AI stores only your study-planning profile (preferred name, academic
              level, branch, subjects, interests, strengths, skills, career target, daily study
              hours), generated roadmaps, project drafts, and AI Career Agent chat history locally
              in your browser&apos;s <span className="font-mono text-slate-300">localStorage</span>.
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              No passwords, email addresses, payment details, or API keys are collected or stored in
              your browser. All AI requests run securely through the server endpoint using
              server-side secrets.
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            Manage or wipe locally stored student data on this device:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-600/15 hover:bg-violet-600/25 px-3 py-1.5 text-xs font-medium text-violet-200 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              <span>Restore Demo Student (Alex)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmClear(false);
                resetAll();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-200 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete All Local Data</span>
            </button>
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
}
