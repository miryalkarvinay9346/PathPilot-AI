import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, Sparkles, X } from 'lucide-react';
import { useCareerOS } from '../context/CareerOSContext';
import {
  ACADEMIC_YEARS,
  CAREER_ROLE_SUGGESTIONS,
  EDUCATION_LEVELS,
  INTEREST_SUGGESTIONS,
  NON_TECHNICAL_SKILL_SUGGESTIONS,
  STRENGTH_SUGGESTIONS,
  SUBJECT_SUGGESTIONS,
  TECHNICAL_SKILL_SUGGESTIONS,
} from '../data/demoData';
import type { SkillCategory, SkillItem } from '../types';
import { validateOnboardingStep, type OnboardingDraft } from '../utils/careerMetrics';
import { INPUT_LIMITS, sanitizeStudentProfile, sanitizeText } from '../utils/inputSecurity';
import { ProficiencySelect, SurfaceCard, TagSelectorGroup } from './ui/Primitives';

type MultiSelectField = 'favoriteSubjects' | 'interests' | 'strengths' | 'careerInterests';

export function OnboardingWizard() {
  const { completeOnboarding, loadDemo } = useCareerOS();

  const [step, setStep] = useState<number>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [draft, setDraft] = useState<OnboardingDraft>({
    name: '',
    educationLevel: EDUCATION_LEVELS[2],
    academicYear: ACADEMIC_YEARS[0],
    branch: '',
    favoriteSubjects: [],
    interests: [],
    skills: [],
    strengths: [],
    careerInterests: [],
    targetCareer: '',
    hoursPerDay: 2,
  });

  const [customSkillName, setCustomSkillName] = useState('');
  const [customSkillCategory, setCustomSkillCategory] = useState<SkillCategory>('technical');
  const [hoursInput, setHoursInput] = useState('2');

  const toggleArrayValue = (field: MultiSelectField, value: string) => {
    setDraft((prev) => {
      const list = prev[field];
      const exists = list.includes(value);
      return {
        ...prev,
        [field]: exists ? list.filter((item) => item !== value) : [...list, value],
      };
    });
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const addCustomArrayValue = (field: MultiSelectField, value: string) => {
    setDraft((prev) => ({
      ...prev,
      [field]: prev[field].includes(value) ? prev[field] : [...prev[field], value],
    }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const toggleSkill = (name: string, category: SkillCategory) => {
    setDraft((prev) => {
      const exists = prev.skills.some((s) => s.name.toLowerCase() === name.toLowerCase());
      if (exists) {
        return {
          ...prev,
          skills: prev.skills.filter((s) => s.name.toLowerCase() !== name.toLowerCase()),
        };
      }
      const nextSkill: SkillItem = {
        id: `sk-${Date.now()}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        name,
        category,
        proficiency: 3,
      };
      return { ...prev, skills: [...prev.skills, nextSkill] };
    });
    setErrors((prev) => ({ ...prev, skills: '' }));
  };

  const updateSkillProficiency = (id: string, proficiency: number) => {
    setDraft((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => (s.id === id ? { ...s, proficiency } : s)),
    }));
  };

  const handleAddCustomSkill = () => {
    const cleaned = sanitizeText(customSkillName, INPUT_LIMITS.SKILL_NAME_MAX);
    if (!cleaned) return;
    toggleSkill(cleaned, customSkillCategory);
    setCustomSkillName('');
  };

  const handleNext = () => {
    const stepErrors = validateOnboardingStep(step, draft);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      handleNext();
      return;
    }
    const parsedHours = hoursInput.trim() === '' ? Number.NaN : Number(hoursInput);
    const evaluatedDraft = { ...draft, hoursPerDay: parsedHours };
    const stepErrors = validateOnboardingStep(3, evaluatedDraft);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    const firstSpecificInterest = evaluatedDraft.careerInterests.find(
      (item) => item !== 'Exploring Best-Fit Careers'
    );
    const resolvedTarget =
      sanitizeText(evaluatedDraft.targetCareer, INPUT_LIMITS.CAREER_MAX) ||
      firstSpecificInterest ||
      '';
    const sanitized = sanitizeStudentProfile({
      ...evaluatedDraft,
      targetCareer: resolvedTarget,
    });
    if (!sanitized) {
      setErrors({ name: 'Please provide valid student profile details.' });
      return;
    }
    completeOnboarding(sanitized);
  };

  return (
    <div className="mx-auto max-w-4xl py-6 px-4 sm:px-6">
      <SurfaceCard className="p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-slate-800/80">
          <div>
            <p className="text-xs font-medium text-cyan-400">
              PathPilot AI · Student Onboarding
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-slate-100">
              Build your personal Career OS profile
            </h2>
            <p className="mt-1.5 text-sm text-slate-400 max-w-xl">
              Share your academic background, strengths, and daily study time so Gemini can tailor
              your career options, roadmap, and projects.
            </p>
          </div>
          <button
            type="button"
            onClick={loadDemo}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-violet-500/40 bg-violet-600/15 px-4 py-2.5 text-sm font-medium text-violet-200 hover:bg-violet-600/25 transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <span>Load Demo Student (Alex)</span>
          </button>
        </div>

        {/* Step Indicator */}
        <ol aria-label="Onboarding steps" className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 py-5 sm:py-6 border-b border-slate-800/80">
          {[
            { num: 1, label: 'Academic Foundation' },
            { num: 2, label: 'Subjects & Strengths' },
            { num: 3, label: 'Skills & Career Goals' },
          ].map((item) => {
            const active = step === item.num;
            const done = step > item.num;
            return (
              <li
                key={item.num}
                aria-current={active ? 'step' : undefined}
                className={`rounded-lg border px-3 py-2.5 transition-colors ${
                  active
                    ? 'border-violet-500/50 bg-violet-500/10 text-slate-100'
                    : done
                      ? 'border-cyan-500/30 bg-cyan-500/5 text-slate-200'
                      : 'border-slate-800/80 bg-slate-900/40 text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                  <span>0{item.num}</span>
                  {done && <Check className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />}
                  <span className="sr-only">
                    {active ? ' (current step)' : done ? ' (completed)' : ' (upcoming)'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs sm:text-sm font-medium truncate">
                  {item.label}
                </p>
              </li>
            );
          })}
        </ol>

        <form onSubmit={handleSubmit} noValidate className="pt-6 space-y-6">
          <p className="sr-only" aria-live="polite">
            Step {step} of 3
          </p>

          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2">
                <label
                  htmlFor="student-name"
                  className="block text-sm font-medium text-slate-200 mb-1.5"
                >
                  Student Name
                  <span className="text-rose-400 ml-1" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only"> (required)</span>
                </label>
                <input
                  id="student-name"
                  type="text"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'err-student-name' : undefined}
                  maxLength={INPUT_LIMITS.NAME_MAX}
                  value={draft.name}
                  onChange={(e) => {
                    setDraft((p) => ({ ...p, name: e.target.value }));
                    setErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder="e.g., Alex Morgan"
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
                />
                {errors.name && (
                  <p id="err-student-name" role="alert" className="mt-1.5 text-xs text-rose-400">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="education-level"
                  className="block text-sm font-medium text-slate-200 mb-1.5"
                >
                  Education Level
                  <span className="text-rose-400 ml-1" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only"> (required)</span>
                </label>
                <select
                  id="education-level"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(errors.educationLevel)}
                  aria-describedby={errors.educationLevel ? 'err-education-level' : undefined}
                  value={draft.educationLevel}
                  onChange={(e) => {
                    setDraft((p) => ({ ...p, educationLevel: e.target.value }));
                    setErrors((p) => ({ ...p, educationLevel: '' }));
                  }}
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-100 focus:border-violet-500"
                >
                  {EDUCATION_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
                {errors.educationLevel && (
                  <p id="err-education-level" role="alert" className="mt-1.5 text-xs text-rose-400">
                    {errors.educationLevel}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="academic-year"
                  className="block text-sm font-medium text-slate-200 mb-1.5"
                >
                  Academic Year
                  <span className="text-rose-400 ml-1" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only"> (required)</span>
                </label>
                <select
                  id="academic-year"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(errors.academicYear)}
                  aria-describedby={errors.academicYear ? 'err-academic-year' : undefined}
                  value={draft.academicYear}
                  onChange={(e) => {
                    setDraft((p) => ({ ...p, academicYear: e.target.value }));
                    setErrors((p) => ({ ...p, academicYear: '' }));
                  }}
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-100 focus:border-violet-500"
                >
                  {ACADEMIC_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
                {errors.academicYear && (
                  <p id="err-academic-year" role="alert" className="mt-1.5 text-xs text-rose-400">
                    {errors.academicYear}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="student-branch"
                  className="block text-sm font-medium text-slate-200 mb-1.5"
                >
                  Branch or Stream
                  <span className="text-rose-400 ml-1" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only"> (required)</span>
                </label>
                <input
                  id="student-branch"
                  type="text"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(errors.branch)}
                  aria-describedby={errors.branch ? 'err-student-branch' : undefined}
                  maxLength={INPUT_LIMITS.BRANCH_MAX}
                  value={draft.branch}
                  onChange={(e) => {
                    setDraft((p) => ({ ...p, branch: e.target.value }));
                    setErrors((p) => ({ ...p, branch: '' }));
                  }}
                  placeholder="e.g., B.Tech Computer Science & Engineering or MPC Intermediate"
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
                />
                {errors.branch && (
                  <p id="err-student-branch" role="alert" className="mt-1.5 text-xs text-rose-400">
                    {errors.branch}
                  </p>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <TagSelectorGroup
                label="Favorite Subjects (select multiple)"
                suggestions={SUBJECT_SUGGESTIONS}
                selectedValues={draft.favoriteSubjects}
                onToggle={(val) => toggleArrayValue('favoriteSubjects', val)}
                onAddCustom={(val) => addCustomArrayValue('favoriteSubjects', val)}
                placeholder="Add another subject..."
                inputAriaLabel="Add another favorite subject"
                error={errors.favoriteSubjects}
                accentTone="violet"
                required
              />

              <div className="pt-4 border-t border-slate-800/80">
                <TagSelectorGroup
                  label="Areas of Interest (select multiple)"
                  suggestions={INTEREST_SUGGESTIONS}
                  selectedValues={draft.interests}
                  onToggle={(val) => toggleArrayValue('interests', val)}
                  onAddCustom={(val) => addCustomArrayValue('interests', val)}
                  placeholder="Add custom interest..."
                  inputAriaLabel="Add custom interest"
                  error={errors.interests}
                  accentTone="cyan"
                  required
                />
              </div>

              <div className="pt-4 border-t border-slate-800/80">
                <TagSelectorGroup
                  label="Key Strengths (select multiple)"
                  suggestions={STRENGTH_SUGGESTIONS}
                  selectedValues={draft.strengths}
                  onToggle={(val) => toggleArrayValue('strengths', val)}
                  onAddCustom={(val) => addCustomArrayValue('strengths', val)}
                  placeholder="Add another strength..."
                  inputAriaLabel="Add another strength"
                  error={errors.strengths}
                  accentTone="violet"
                  required
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div
                role="group"
                aria-labelledby="skills-group-label"
                aria-describedby={errors.skills ? 'err-skills' : undefined}
              >
                <div className="flex items-center justify-between mb-2">
                  <span id="skills-group-label" className="text-sm font-medium text-slate-200">
                    Existing Technical &amp; Non-Technical Skills
                    <span className="text-rose-400 ml-1" aria-hidden="true">
                      *
                    </span>
                    <span className="sr-only"> (required)</span>
                  </span>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    {draft.skills.length} added
                  </span>
                </div>

                <p className="text-xs text-slate-400 mb-2">Technical</p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {TECHNICAL_SKILL_SUGGESTIONS.map((name) => {
                    const selected = draft.skills.some(
                      (s) => s.name.toLowerCase() === name.toLowerCase()
                    );
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleSkill(name, 'technical')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          selected
                            ? 'border-cyan-500/60 bg-cyan-500/15 text-slate-100'
                            : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs text-slate-400 mb-2">Non-Technical</p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {NON_TECHNICAL_SKILL_SUGGESTIONS.map((name) => {
                    const selected = draft.skills.some(
                      (s) => s.name.toLowerCase() === name.toLowerCase()
                    );
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleSkill(name, 'non-technical')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          selected
                            ? 'border-violet-500 bg-violet-600/20 text-slate-100'
                            : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    maxLength={INPUT_LIMITS.SKILL_NAME_MAX}
                    value={customSkillName}
                    onChange={(e) => setCustomSkillName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomSkill();
                      }
                    }}
                    placeholder="Add custom skill..."
                    aria-label="Add custom skill"
                    aria-invalid={Boolean(errors.skills)}
                    aria-describedby={errors.skills ? 'err-skills' : undefined}
                    className="flex-1 min-w-[180px] rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
                  />
                  <select
                    value={customSkillCategory}
                    onChange={(e) => setCustomSkillCategory(e.target.value as SkillCategory)}
                    aria-label="Custom skill category"
                    className="rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs text-slate-100"
                  >
                    <option value="technical">Technical</option>
                    <option value="non-technical">Non-Technical</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddCustomSkill}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Skill
                  </button>
                </div>

                {draft.skills.length > 0 && (
                  <div className="mt-4 divide-y divide-slate-800/80 border border-slate-800/80 rounded-lg bg-slate-950/40">
                    {draft.skills.map((skill) => (
                      <div
                        key={skill.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-medium text-slate-100">{skill.name}</span>
                          <span className="text-slate-400 mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-400 capitalize">{skill.category}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <label className="text-slate-400" htmlFor={`prof-${skill.id}`}>
                            Level
                          </label>
                          <ProficiencySelect
                            id={`prof-${skill.id}`}
                            value={skill.proficiency}
                            onChange={(lvl) => updateSkillProficiency(skill.id, lvl)}
                          />
                          <button
                            type="button"
                            onClick={() => toggleSkill(skill.name, skill.category)}
                            aria-label={`Remove ${skill.name}`}
                            className="p-1.5 -m-0.5 rounded text-slate-400 hover:text-rose-400"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {errors.skills && (
                  <p id="err-skills" role="alert" className="mt-1.5 text-xs text-rose-400">
                    {errors.skills}
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-xs text-slate-400">
                      Not sure what career fits yet? Choose &ldquo;Still exploring&rdquo; and AI
                      Career Discovery will guide you.
                    </span>
                    {(() => {
                      const exploringSelected = draft.careerInterests.includes(
                        'Exploring Best-Fit Careers'
                      );
                      return (
                        <button
                          type="button"
                          aria-pressed={exploringSelected}
                          onClick={() =>
                            toggleArrayValue('careerInterests', 'Exploring Best-Fit Careers')
                          }
                          className={`rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
                            exploringSelected
                              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                              : 'border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200'
                          }`}
                        >
                          Still exploring — help me discover
                        </button>
                      );
                    })()}
                  </div>
                  <TagSelectorGroup
                    label="Career Interests (select one or more)"
                    suggestions={CAREER_ROLE_SUGGESTIONS}
                    selectedValues={draft.careerInterests}
                    onToggle={(val) => toggleArrayValue('careerInterests', val)}
                    onAddCustom={(val) => addCustomArrayValue('careerInterests', val)}
                    placeholder="Add another career interest..."
                    inputAriaLabel="Add another career interest"
                    error={errors.careerInterests}
                    accentTone="violet"
                    maxLength={INPUT_LIMITS.CAREER_MAX}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="target-career"
                    className="block text-sm font-medium text-slate-200 mb-1.5"
                  >
                    Target Career / Preferred Role
                  </label>
                  <input
                    id="target-career"
                    type="text"
                    maxLength={INPUT_LIMITS.CAREER_MAX}
                    value={draft.targetCareer}
                    onChange={(e) => {
                      setDraft((p) => ({ ...p, targetCareer: e.target.value }));
                      setErrors((p) => ({ ...p, careerInterests: '' }));
                    }}
                    placeholder="e.g., AI/ML Engineer (optional if undecided)"
                    className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="hours-per-day"
                    className="block text-sm font-medium text-slate-200 mb-1.5"
                  >
                    Available Learning Hours / Day
                    <span className="text-rose-400 ml-1" aria-hidden="true">
                      *
                    </span>
                    <span className="sr-only"> (required)</span>
                  </label>
                  <input
                    id="hours-per-day"
                    type="number"
                    required
                    aria-required="true"
                    aria-invalid={Boolean(errors.hoursPerDay)}
                    aria-describedby={errors.hoursPerDay ? 'err-hours-per-day' : undefined}
                    min={0.5}
                    max={12}
                    step={0.5}
                    value={hoursInput}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setHoursInput(raw);
                      const parsed = raw.trim() === '' ? Number.NaN : Number(raw);
                      setDraft((p) => ({
                        ...p,
                        hoursPerDay: parsed,
                      }));
                      setErrors((p) => ({ ...p, hoursPerDay: '' }));
                    }}
                    className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-100 focus:border-violet-500"
                  />
                  {errors.hoursPerDay && (
                    <p id="err-hours-per-day" role="alert" className="mt-1.5 text-xs text-rose-400">
                      {errors.hoursPerDay}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Footer Controls */}
          <div className="flex items-center justify-between pt-5 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-5 py-2 text-sm font-medium text-white transition-colors"
              >
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 hover:bg-violet-500 px-5 py-2 text-sm font-medium text-white transition-colors"
              >
                Save Profile &amp; Launch Career OS
                <Check className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </form>
      </SurfaceCard>
    </div>
  );
}
