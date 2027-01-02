import { getPhrasesForLesson, LESSONS, PHRASES } from '../data/curriculum';
import { PrayerPhrase, QuizStep } from '../types/app';

const LESSON_ORDER_MAP = new Map<string, number>(LESSONS.map((l) => [l.id, l.order]));

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function isSameContent(a: PrayerPhrase, b: PrayerPhrase): boolean {
  return (
    a.id === b.id ||
    normalizeText(a.arabic) === normalizeText(b.arabic) ||
    normalizeText(a.en) === normalizeText(b.en) ||
    normalizeText(a.ur) === normalizeText(b.ur)
  );
}

function deduplicatePhrases(phrases: PrayerPhrase[]): PrayerPhrase[] {
  const result: PrayerPhrase[] = [];
  for (const phrase of phrases) {
    if (!result.some((existing) => isSameContent(existing, phrase))) {
      result.push(phrase);
    }
  }
  return result;
}

/**
 * Picks unique distractors prioritizing:
 *  1. Other phrases in the same lesson
 *  2. Phrases from already-learned earlier lessons (never jumping ahead when avoidable)
 *  3. Earliest later lessons only if strictly needed to fill multiple-choice options
 */
function pickDistractors(
  excludedPhrases: PrayerPhrase[],
  count: number,
  currentLessonId: string,
  allowFutureFallback = true
): PrayerPhrase[] {
  const currentOrder = LESSON_ORDER_MAP.get(currentLessonId) ?? 1;

  const sameLesson = shuffle(
    PHRASES.filter((p) => p.lessonId === currentLessonId)
  );
  const earlierLessons = shuffle(
    PHRASES.filter((p) => (LESSON_ORDER_MAP.get(p.lessonId) ?? 999) < currentOrder)
  );
  const futureLessons = allowFutureFallback
    ? PHRASES.filter((p) => (LESSON_ORDER_MAP.get(p.lessonId) ?? 999) > currentOrder)
        .sort(
          (a, b) =>
            (LESSON_ORDER_MAP.get(a.lessonId) ?? 999) -
            (LESSON_ORDER_MAP.get(b.lessonId) ?? 999)
        )
    : [];

  const chosen: PrayerPhrase[] = [];
  for (const candidate of [...sameLesson, ...earlierLessons, ...futureLessons]) {
    if (chosen.length >= count) break;
    if (excludedPhrases.some((ex) => isSameContent(ex, candidate))) continue;
    if (chosen.some((ex) => isSameContent(ex, candidate))) continue;
    chosen.push(candidate);
  }
  return chosen;
}

export function buildLessonSteps(lessonId: string): QuizStep[] {
  const lessonPhrases = getPhrasesForLesson(lessonId);
  if (lessonPhrases.length === 0) return [];

  const steps: QuizStep[] = [];

  // Step 1: Guided Study Cards for each phrase (listen + word-by-word breakdown)
  for (const phrase of lessonPhrases) {
    steps.push({
      kind: 'study',
      id: `study-${phrase.id}`,
      phrase,
    });
  }

  // Step 2: Listen & Match (hear Arabic, choose English/Urdu meaning)
  for (const phrase of lessonPhrases.slice(0, 3)) {
    const options = shuffle([phrase, ...pickDistractors([phrase], 3, lessonId, true)]);
    steps.push({
      kind: 'listen-choice',
      id: `listen-${phrase.id}`,
      phrase,
      options,
    });
  }

  // Step 3: Word-by-Word Builder (assemble translation tiles in order)
  const buildable = lessonPhrases.find((p) => p.words.length >= 3) || lessonPhrases[0];
  if (buildable && buildable.words.length >= 2) {
    const correctOrder = buildable.words.map((_, idx) => `w-${idx}`);
    const bank = shuffle(
      buildable.words.map((w, idx) => ({
        id: `w-${idx}`,
        en: w.en,
        ur: w.ur,
        correctIndex: idx,
      }))
    );
    steps.push({
      kind: 'word-builder',
      id: `build-${buildable.id}`,
      phrase: buildable,
      bank,
      correctOrder,
    });
  }

  // Step 4: Meaning check on the last phrase
  const quizTarget = lessonPhrases[lessonPhrases.length - 1];
  steps.push({
    kind: 'meaning-choice',
    id: `meaning-${quizTarget.id}`,
    phrase: quizTarget,
    options: shuffle([quizTarget, ...pickDistractors([quizTarget], 3, lessonId, true)]),
  });

  // Step 5: Pair match round — strictly current lesson + ALREADY LEARNED earlier lessons only!
  const uniqueLessonPhrases = deduplicatePhrases(lessonPhrases).slice(0, 4);
  const matchSource =
    uniqueLessonPhrases.length >= 3
      ? uniqueLessonPhrases
      : [
          ...uniqueLessonPhrases,
          ...pickDistractors(uniqueLessonPhrases, 3 - uniqueLessonPhrases.length, lessonId, false),
        ];

  if (matchSource.length >= 2) {
    steps.push({
      kind: 'pair-match',
      id: `match-${lessonId}`,
      phrases: matchSource,
    });
  }

  return steps;
}
