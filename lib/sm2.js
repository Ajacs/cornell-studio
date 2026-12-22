/**
 * SM-2 Spaced Repetition Algorithm (Anki-inspired).
 *
 * Ratings:
 *  1 = Again (Otra vez)
 *  2 = Hard  (Difícil)
 *  3 = Good  (Bien)
 *  4 = Easy  (Fácil)
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export function defaultCardState() {
  return {
    repetitions: 0,
    interval: 0, // days
    easeFactor: 2.5,
    lapses: 0,
    dueDate: null, // ISO date string (YYYY-MM-DD) or null for new cards
    lastReviewed: null,
    status: 'new', // 'new' | 'learning' | 'review' | 'mastered'
  };
}

export function todayDateString(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setTime(dt.getTime() + Math.round(days) * DAY_MS);
  return todayDateString(dt);
}

export function computeNextState(prevState, rating, now = new Date()) {
  const prev = { ...defaultCardState(), ...(prevState || {}) };
  const today = todayDateString(now);

  let repetitions = prev.repetitions;
  let interval = prev.interval;
  let easeFactor = prev.easeFactor;
  let lapses = prev.lapses;

  if (rating === 1) {
    // Again: reset progress, due again today
    repetitions = 0;
    interval = 0;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
    lapses += 1;
  } else if (rating === 2) {
    // Hard
    if (repetitions === 0) {
      repetitions = 1;
      interval = 1;
    } else if (repetitions === 1) {
      repetitions = 2;
      interval = 3;
    } else {
      repetitions += 1;
      interval = Math.max(1, Math.round(interval * 1.2));
    }
    easeFactor = Math.max(1.3, Number((easeFactor - 0.15).toFixed(2)));
  } else if (rating === 3) {
    // Good
    if (repetitions === 0) {
      repetitions = 1;
      interval = 1;
    } else if (repetitions === 1) {
      repetitions = 2;
      interval = 6;
    } else {
      repetitions += 1;
      interval = Math.max(1, Math.round(interval * easeFactor));
    }
  } else if (rating === 4) {
    // Easy
    if (repetitions === 0) {
      repetitions = 1;
      interval = 4;
    } else if (repetitions === 1) {
      repetitions = 2;
      interval = 10;
    } else {
      repetitions += 1;
      interval = Math.max(1, Math.round(interval * easeFactor * 1.3));
    }
    easeFactor = Number((easeFactor + 0.15).toFixed(2));
  } else {
    throw new Error(`Invalid rating: ${rating}. Expected 1, 2, 3, or 4.`);
  }

  let status = 'learning';
  if (interval >= 21) {
    status = 'mastered';
  } else if (interval >= 4) {
    status = 'review';
  } else if (rating === 1) {
    status = 'learning';
  }

  const dueDate = interval === 0 ? today : addDays(today, interval);

  return {
    repetitions,
    interval,
    easeFactor,
    lapses,
    dueDate,
    lastReviewed: today,
    status,
  };
}

export function previewIntervals(prevState, now = new Date()) {
  const labels = {};
  for (const rating of [1, 2, 3, 4]) {
    const next = computeNextState(prevState, rating, now);
    if (next.interval === 0) {
      labels[rating] = 'Hoy';
    } else if (next.interval === 1) {
      labels[rating] = '1 día';
    } else if (next.interval < 30) {
      labels[rating] = `${next.interval} días`;
    } else {
      const months = (next.interval / 30).toFixed(1).replace(/\.0$/, '');
      labels[rating] = `${months} mes${months === '1' ? '' : 'es'}`;
    }
  }
  return labels;
}

export function isCardDue(state, now = new Date()) {
  if (!state || !state.dueDate) return true; // New card is always study-ready
  return state.dueDate <= todayDateString(now);
}
