// Shared class names for the refreshed pages, so buttons, cards, and fields match
export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:focus-visible:outline-white';
export const primaryColors =
  'bg-slate-900 dark:bg-slate-100 hover:bg-slate-700 dark:hover:bg-slate-300 text-white dark:text-slate-900 transition-colors disabled:opacity-60';
export const btnPrimary = `inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg text-sm font-semibold ${primaryColors} ${focusRing}`;
export const secondaryButton = `inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white transition-colors disabled:opacity-60 ${focusRing}`;
export const btnSecondary = `${secondaryButton} h-11 px-5`;
export const btnSecondarySmall = `${secondaryButton} h-9 px-4`;
export const iconButton = `inline-flex items-center justify-center w-9 h-9 rounded-lg shrink-0 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors disabled:opacity-30 disabled:pointer-events-none ${focusRing}`;
export const container = 'max-w-6xl mx-auto w-full px-4 sm:px-6';
export const card = 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl';
export const secondaryText = 'text-slate-600 dark:text-slate-400';
export const fieldLabel = 'block text-sm font-medium text-slate-900 dark:text-white mb-2';
// 16px on phones, because iOS zooms the page when a smaller field gets focus
export const field = `w-full min-h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-base sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:scheme-dark ${focusRing}`;

// Presentation screen: sizes follow the window width, so text stays readable on a projector
export const screenBody = 'text-[clamp(1.125rem,1.9vw,2.5rem)]';
export const screenSmall = 'text-[clamp(1rem,1.5vw,2rem)]';
