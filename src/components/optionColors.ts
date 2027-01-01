// Every answer option keeps one color, from the page where the host writes it to the presentation
// screen and the phones of participants, so they can find their option on the screen. The order was
// checked for color blindness. Green is left out, because it marks the correct answer.
const OPTION_COLORS = [
  {
    tile: 'bg-blue-600 border-blue-600 text-white',
    fill: 'bg-blue-300 dark:bg-blue-800',
  },
  {
    tile: 'bg-amber-500 border-amber-500 text-slate-950',
    fill: 'bg-amber-300 dark:bg-amber-800',
  },
  {
    tile: 'bg-violet-600 border-violet-600 text-white',
    fill: 'bg-violet-300 dark:bg-violet-800',
  },
  {
    tile: 'bg-cyan-500 border-cyan-500 text-slate-950',
    fill: 'bg-cyan-300 dark:bg-cyan-800',
  },
  {
    tile: 'bg-pink-600 border-pink-600 text-white',
    fill: 'bg-pink-300 dark:bg-pink-800',
  },
  {
    tile: 'bg-orange-500 border-orange-500 text-slate-950',
    fill: 'bg-orange-300 dark:bg-orange-800',
  },
  {
    tile: 'bg-indigo-600 border-indigo-600 text-white',
    fill: 'bg-indigo-300 dark:bg-indigo-800',
  },
  {
    tile: 'bg-lime-500 border-lime-500 text-slate-950',
    fill: 'bg-lime-300 dark:bg-lime-800',
  },
];
export const RATING_FILL = OPTION_COLORS[1].fill;
export const CORRECT_COLOR = {
  tile: 'bg-emerald-700 border-emerald-700 text-white',
  fill: 'bg-emerald-300 dark:bg-emerald-800',
};
// Options next to the correct answer step back once it is shown
export const MUTED_COLOR = {
  tile: 'bg-slate-500 border-slate-500 text-white',
  fill: 'bg-slate-200 dark:bg-slate-700',
};

// Options have the keys a, b, c, and so on
export const optionColor = (key: string) =>
  OPTION_COLORS[(key.toLowerCase().charCodeAt(0) - 97) % OPTION_COLORS.length] ?? OPTION_COLORS[0];
