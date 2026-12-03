import React, { memo, useId, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { INPUT_LIMITS, sanitizeText } from '../../utils/inputSecurity';

interface SurfaceCardProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'highlight' | 'selected';
  as?: 'section' | 'article' | 'div';
}

const SURFACE_VARIANTS: Record<NonNullable<SurfaceCardProps['variant']>, string> = {
  default: 'border-slate-800/90 bg-[#0D1528]',
  highlight: 'border-violet-500/30 bg-[#101830]',
  selected: 'border-cyan-500/50 bg-[#0F1933]',
};

/**
 * Standard dark-navy surface card used across Career OS modules.
 */
export const SurfaceCard = memo(function SurfaceCard({
  children,
  className = '',
  variant = 'default',
  as: Tag = 'section',
}: SurfaceCardProps) {
  return (
    <Tag className={`rounded-xl border ${SURFACE_VARIANTS[variant]} ${className}`}>
      {children}
    </Tag>
  );
});

interface ErrorBannerProps {
  id?: string;
  message: string;
  onDismiss?: () => void;
  className?: string;
  compact?: boolean;
}

/**
 * Accessible alert banner for AI, form, and persistence errors.
 */
export const ErrorBanner = memo(function ErrorBanner({
  id,
  message,
  onDismiss,
  className = '',
  compact = false,
}: ErrorBannerProps) {
  return (
    <div
      id={id}
      role="alert"
      className={`rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 ${
        compact ? 'py-2.5 text-xs' : 'py-3 text-sm'
      } text-rose-200 flex items-start justify-between gap-3 ${className}`}
    >
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error message"
          className="text-rose-200/80 hover:text-rose-100 shrink-0 p-1.5 -m-1 rounded-md"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
});

interface ModuleHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Consistent top header card shared by feature workspaces.
 */
export function ModuleHeader({
  eyebrow,
  title,
  description,
  actions,
  children,
}: ModuleHeaderProps) {
  return (
    <SurfaceCard className="p-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs text-cyan-400 font-medium">{eyebrow}</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-slate-100">{title}</h2>
          <p className="mt-1.5 text-sm text-slate-300">{description}</p>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>}
      </div>
      {children}
    </SurfaceCard>
  );
}

interface EmptyStateCardProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyStateCard({ title, description, action }: EmptyStateCardProps) {
  return (
    <SurfaceCard className="p-10 text-center space-y-3">
      <h3 className="font-display text-lg font-semibold text-slate-100">{title}</h3>
      <p className="text-sm text-slate-300 max-w-lg mx-auto">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </SurfaceCard>
  );
}

interface SkeletonListProps {
  count: number;
  itemHeightClass?: string;
  layout?: 'stack' | 'grid-3';
  statusNote?: string | null;
}

export const SkeletonList = memo(function SkeletonList({
  count,
  itemHeightClass = 'h-32',
  layout = 'stack',
  statusNote,
}: SkeletonListProps) {
  const containerClass =
    layout === 'grid-3' ? 'grid grid-cols-1 lg:grid-cols-3 gap-6' : 'space-y-4';
  return (
    <div className="space-y-3" aria-busy="true">
      {statusNote ? (
        <p className="text-xs text-cyan-300 px-1" role="status">
          {statusNote}
        </p>
      ) : (
        <span className="sr-only" role="status">
          Loading content, please wait.
        </span>
      )}
      <div className={containerClass} aria-hidden="true">
        {Array.from({ length: count }, (_, idx) => (
          <div
            key={idx}
            className={`${itemHeightClass} rounded-xl border border-slate-800/80 bg-[#0D1528] p-6 animate-pulse`}
          />
        ))}
      </div>
    </div>
  );
});

interface ProgressBarProps {
  percentage: number;
  tone?: 'cyan' | 'violet';
  heightClass?: string;
  label?: string;
  valueText?: string;
}

export const ProgressBar = memo(function ProgressBar({
  percentage,
  tone = 'violet',
  heightClass = 'h-1.5',
  label,
  valueText,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const barColor = tone === 'cyan' ? 'bg-cyan-400' : 'bg-violet-500';
  return (
    <div
      className={`${heightClass} w-full rounded-full bg-slate-800 overflow-hidden`}
      role={label ? 'progressbar' : undefined}
      aria-label={label}
      aria-valuenow={label ? clamped : undefined}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      aria-valuetext={label ? valueText || `${clamped}%` : undefined}
    >
      <div
        className={`h-full ${barColor} transition-all duration-300`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
});

interface ProficiencySelectProps {
  id?: string;
  ariaLabel?: string;
  value: number;
  onChange: (value: number) => void;
  includeZero?: boolean;
  className?: string;
}

export function ProficiencySelect({
  id,
  ariaLabel,
  value,
  onChange,
  includeZero = false,
  className = '',
}: ProficiencySelectProps) {
  const levels = includeZero ? [0, 1, 2, 3, 4, 5] : [1, 2, 3, 4, 5];
  return (
    <select
      id={id}
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={`rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-mono text-slate-100 ${className}`}
    >
      {levels.map((lvl) => (
        <option key={lvl} value={lvl}>
          {lvl} / 5
        </option>
      ))}
    </select>
  );
}

interface TagSelectorGroupProps {
  label: string;
  suggestions: string[];
  selectedValues: string[];
  onToggle: (value: string) => void;
  onAddCustom: (value: string) => void;
  placeholder: string;
  inputAriaLabel: string;
  error?: string;
  accentTone?: 'violet' | 'cyan';
  countSuffix?: string;
  maxLength?: number;
  required?: boolean;
}

/**
 * Reusable multi-select chip picker with inline custom entry for onboarding & profile forms.
 */
export function TagSelectorGroup({
  label,
  suggestions,
  selectedValues,
  onToggle,
  onAddCustom,
  placeholder,
  inputAriaLabel,
  error,
  accentTone = 'violet',
  countSuffix = 'selected',
  maxLength = INPUT_LIMITS.TAG_ITEM_MAX,
  required = false,
}: TagSelectorGroupProps) {
  const [customInput, setCustomInput] = useState('');
  const labelId = useId();
  const errorId = useId();

  const handleAdd = () => {
    const cleaned = sanitizeText(customInput, maxLength);
    if (!cleaned) return;
    onAddCustom(cleaned);
    setCustomInput('');
  };

  const activeChipClass =
    accentTone === 'cyan'
      ? 'border-cyan-500/60 bg-cyan-500/15 text-slate-100'
      : 'border-violet-500 bg-violet-600/20 text-slate-100';

  const allOptions = Array.from(new Set([...suggestions, ...selectedValues]));

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-describedby={error ? errorId : undefined}
    >
      <div className="flex items-center justify-between mb-2">
        <span id={labelId} className="text-sm font-medium text-slate-200">
          {label}
          {required && (
            <>
              <span className="text-rose-400 ml-1" aria-hidden="true">
                *
              </span>
              <span className="sr-only"> (required)</span>
            </>
          )}
        </span>
        <span className="text-xs font-mono text-slate-400 tabular-nums">
          {selectedValues.length} {countSuffix}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {allOptions.map((option) => {
          const selected = selectedValues.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => onToggle(option)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                selected
                  ? activeChipClass
                  : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
      <div className="mt-2.5 flex gap-2">
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          aria-label={inputAriaLabel}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          maxLength={maxLength}
          className="flex-1 rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-400 focus:border-violet-500"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add
        </button>
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}
