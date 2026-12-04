import type { SkillCategory, SkillItem, StudentProfile } from '../types.ts';

export const INPUT_LIMITS = {
  NAME_MAX: 80,
  EDUCATION_MAX: 80,
  YEAR_MAX: 40,
  BRANCH_MAX: 120,
  CAREER_MAX: 100,
  TAG_ITEM_MAX: 60,
  MAX_TAGS_PER_FIELD: 20,
  SKILL_NAME_MAX: 60,
  MAX_SKILLS: 40,
  FOCUS_TOPIC_MAX: 150,
  OPPORTUNITY_NOTE_MAX: 240,
  AGENT_MESSAGE_MAX: 1500,
  CHAT_HISTORY_MAX_TURNS: 8,
  CHAT_TURN_MAX_CHARS: 1500,
  MIN_HOURS_PER_DAY: 0.5,
  MAX_HOURS_PER_DAY: 12,
} as const;

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Validates and returns a strict YYYY-MM-DD date string or null.
 */
export function sanitizeIsoDate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const parsed = Date.parse(`${trimmed}T00:00:00Z`);
  return Number.isFinite(parsed) ? trimmed : null;
}

/**
 * Strips ASCII control characters, collapses excessive newlines/whitespace,
 * and clamps text to a sensible maximum length.
 */
export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  const cleaned = value
    .replace(CONTROL_CHARS_RE, '')
    .replace(/\r\n?/g, '\n')
    .trim();
  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.slice(0, maxLength).trim();
}

/**
 * Normalizes and deduplicates an array of short user tags/labels.
 */
export function sanitizeStringList(
  value: unknown,
  maxItems: number = INPUT_LIMITS.MAX_TAGS_PER_FIELD,
  maxItemLength: number = INPUT_LIMITS.TAG_ITEM_MAX
): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const entry of value) {
    const cleaned = sanitizeText(entry, maxItemLength);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= maxItems) break;
  }

  return result;
}

/**
 * Allows only safe http(s) URLs for external links; blocks javascript:, data:, vbscript:, etc.
 */
export function sanitizeSafeExternalUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Guards against prototype-pollution keys when populating plain dictionaries from untrusted JSON.
 */
export function isSafeRecordKey(key: string): boolean {
  return key.length > 0 && key !== '__proto__' && key !== 'constructor' && key !== 'prototype';
}

/**
 * Allows only built-in asset paths (/src/assets/...) or https: URLs for avatars.
 */
export function sanitizeAvatarUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (
    /^\/src\/assets\/[a-zA-Z0-9/_.-]+$/.test(trimmed) &&
    !trimmed.includes('..') &&
    !trimmed.includes('\\')
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function clampHoursPerDay(raw: unknown): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return 2;
  return Math.max(
    INPUT_LIMITS.MIN_HOURS_PER_DAY,
    Math.min(INPUT_LIMITS.MAX_HOURS_PER_DAY, Math.round(num * 2) / 2)
  );
}

export function sanitizeSkillsList(raw: unknown): SkillItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: SkillItem[] = [];

  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<SkillItem>;
    const name = sanitizeText(obj.name, INPUT_LIMITS.SKILL_NAME_MAX);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const category: SkillCategory =
      obj.category === 'non-technical' ? 'non-technical' : 'technical';
    const rawProf = Number(obj.proficiency);
    const proficiency = Number.isFinite(rawProf)
      ? Math.max(1, Math.min(5, Math.round(rawProf)))
      : 3;

    const id =
      sanitizeText(obj.id, 64) ||
      `sk-${i}-${key.replace(/[^a-z0-9]+/g, '-')}`;

    result.push({ id, name, category, proficiency });
    if (result.length >= INPUT_LIMITS.MAX_SKILLS) break;
  }

  return result;
}

/**
 * Validates and normalizes an untrusted StudentProfile object from forms, API payloads, or localStorage.
 */
export function sanitizeStudentProfile(raw: unknown): StudentProfile | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Partial<StudentProfile>;
  const name = sanitizeText(obj.name, INPUT_LIMITS.NAME_MAX);
  if (!name) return null;

  return {
    name,
    educationLevel:
      sanitizeText(obj.educationLevel, INPUT_LIMITS.EDUCATION_MAX) || 'Undergraduate',
    academicYear:
      sanitizeText(obj.academicYear, INPUT_LIMITS.YEAR_MAX) || 'First Year',
    branch: sanitizeText(obj.branch, INPUT_LIMITS.BRANCH_MAX),
    favoriteSubjects: sanitizeStringList(obj.favoriteSubjects),
    interests: sanitizeStringList(obj.interests),
    skills: sanitizeSkillsList(obj.skills),
    strengths: sanitizeStringList(obj.strengths),
    careerInterests: sanitizeStringList(
      obj.careerInterests,
      INPUT_LIMITS.MAX_TAGS_PER_FIELD,
      INPUT_LIMITS.CAREER_MAX
    ),
    targetCareer: sanitizeText(obj.targetCareer, INPUT_LIMITS.CAREER_MAX),
    hoursPerDay: clampHoursPerDay(obj.hoursPerDay),
    avatarUrl: sanitizeAvatarUrl(obj.avatarUrl),
  };
}

/**
 * Validates user messages sent to the AI Career Agent.
 */
export function validateAgentMessageInput(raw: unknown): {
  ok: boolean;
  value?: string;
  error?: string;
} {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Please enter a valid text question for the AI Career Agent.' };
  }
  const cleaned = raw.replace(CONTROL_CHARS_RE, '').replace(/\r\n?/g, '\n').trim();
  if (!cleaned) {
    return { ok: false, error: 'Please enter a question for the AI Career Agent.' };
  }
  if (cleaned.length > INPUT_LIMITS.AGENT_MESSAGE_MAX) {
    return {
      ok: false,
      error: `Message is too long (${cleaned.length} characters). Please keep questions under ${INPUT_LIMITS.AGENT_MESSAGE_MAX} characters.`,
    };
  }
  return { ok: true, value: cleaned };
}

/**
 * Sanitizes chat history turns passed to the AI Career Agent so injected roles or oversized payloads are rejected.
 */
export function sanitizeChatHistory(
  raw: unknown
): Array<{ role: 'user' | 'assistant'; content: string }> {
  if (!Array.isArray(raw)) return [];
  const turns: Array<{ role: 'user' | 'assistant'; content: string }> = [];

  for (const entry of raw.slice(-INPUT_LIMITS.CHAT_HISTORY_MAX_TURNS)) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as { role?: unknown; content?: unknown };
    if (obj.role !== 'user' && obj.role !== 'assistant') continue;
    const content = sanitizeText(obj.content, INPUT_LIMITS.CHAT_TURN_MAX_CHARS);
    if (!content) continue;
    turns.push({ role: obj.role, content });
  }

  return turns;
}
