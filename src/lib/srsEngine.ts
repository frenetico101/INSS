import { addDays, addMinutes, format, isBefore, parseISO, startOfDay } from 'date-fns';

export interface SRSEntry {
  id: number;
  questionId: number;
  interval: number; // in days
  easeFactor: number;
  repetitions: number;
  nextReviewDate: string; // yyyy-MM-dd
  nextReviewAt?: string; // ISO datetime for intraday relearning
  lastReviewDate: string;
}

// Spaced Repetition Algorithm (SM-2 simplified)
export const calculateNextReview = (
  currentInterval: number,
  currentEaseFactor: number,
  repetitions: number,
  quality: number // 0-5
): { interval: number; easeFactor: number; repetitions: number; nextReviewDate: string; nextReviewAt?: string } => {
  let nextInterval: number;
  let nextEaseFactor: number = currentEaseFactor;
  let nextRepetitions: number = repetitions;
  let nextReviewAt: string | undefined;
  let nextReviewDate: string;

  if (quality >= 3) {
    if (repetitions <= 0) {
      nextInterval = 1;
    } else if (repetitions === 1) {
      nextInterval = 6;
    } else {
      nextInterval = Math.max(1, Math.round(currentInterval * currentEaseFactor));
    }
    nextRepetitions = Math.max(0, repetitions) + 1;
    nextEaseFactor = Math.max(1.3, currentEaseFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
    nextReviewDate = format(addDays(new Date(), nextInterval), 'yyyy-MM-dd');
  } else {
    // Para evitar repetição infinita no fluxo atual do app, a falha retorna no dia seguinte.
    // O campo nextReviewAt fica pronto para uma evolução futura com reaprendizagem intradiária.
    nextInterval = 1;
    nextRepetitions = 0;
    nextEaseFactor = Math.max(1.3, currentEaseFactor - 0.2);
    nextReviewAt = addMinutes(new Date(), 10).toISOString();
    nextReviewDate = format(addDays(new Date(), 1), 'yyyy-MM-dd');
  }

  return {
    interval: nextInterval,
    easeFactor: nextEaseFactor,
    repetitions: nextRepetitions,
    nextReviewDate,
    ...(nextReviewAt ? { nextReviewAt } : {}),
  };
};

export const getDueItems = (items: SRSEntry[]) => {
  if (!items) return [];
  const now = new Date();
  const today = startOfDay(now);
  return items.filter(item => {
    try {
      if (item.nextReviewAt && item.nextReviewDate === format(now, 'yyyy-MM-dd')) {
        const reviewAt = new Date(item.nextReviewAt);
        if (!Number.isNaN(reviewAt.getTime())) {
          return reviewAt.getTime() <= now.getTime();
        }
      }
      if (!item.nextReviewDate) return false;
      const reviewDate = startOfDay(parseISO(item.nextReviewDate));
      return isBefore(reviewDate, today) || format(reviewDate, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd');
    } catch (e) {
      console.error('Error parsing date:', item.nextReviewDate, e);
      return false;
    }
  });
};
