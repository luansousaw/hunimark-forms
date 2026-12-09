// Ícones de linha, na cor azul claro da marca (herdam currentColor).
const base = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const CalendarIcon = () => (
  <svg {...base}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></svg>
);
export const PinIcon = () => (
  <svg {...base}><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
);
export const DollarIcon = () => (
  <svg {...base}><path d="M12 3v18M16.5 7.5C15.7 6.4 14.2 5.8 12 5.8c-2.5 0-4 1.1-4 2.9 0 4.1 8.5 1.9 8.5 6.4 0 1.8-1.6 3.1-4.5 3.1-2.3 0-3.9-.7-4.8-2" /></svg>
);
