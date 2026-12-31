import type { TermOption } from '../types';
import { todayString } from './dates';

// The term we're in today, otherwise the current year's first term
export const pickDefaultTerm = (terms: TermOption[]): TermOption | undefined => {
  const today = todayString();
  return (
    terms.find((t) => t.start_date <= today && today <= t.end_date) ??
    terms.find((t) => t.is_current) ??
    terms[0]
  );
};