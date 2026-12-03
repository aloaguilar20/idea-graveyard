/** Finished cases served from public/demo/<slug>.json (written by `npm run dig`). Only cases regenerated with the current engine. */
export const DEMOS: ReadonlyArray<{ slug: string; title: string }> = [
  // One complete case (Nov 12): built from biblicuentos.com, its public page, with growth signals. The older
  // "AI bedtime stories" and "Bible stories for kids" files stay in public/demo but are not listed.
  { slug: 'biblicuentos', title: 'Biblicuentos · Bible stories app for kids' },
  // An idea with a real graveyard: closed sites with their last captures (analyzed Nov 9, before growth signals existed).
  { slug: 'ai-bedtime-stories', title: 'AI bedtime stories for kids' },
  // Dec 2: two ideas everyone has had, with growth signals: a read-it-later field and a crowded habit-tracker market.
  { slug: 'read-later', title: 'Read-it-later apps' },
  { slug: 'habit-tracker', title: 'Habit tracker apps' },
];
