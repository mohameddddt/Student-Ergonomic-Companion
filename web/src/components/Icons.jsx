// Line icons drawn on a 36px grid, stroked with currentColor.
const PATHS = {
  desk: <path d="M4 20h28M8 20v12M28 20v12M10 20l2-10h12l2 10M14 10V6h8v4" />,
  posture: <><circle cx="18" cy="6" r="3.5" /><path d="M18 10v12M18 22l-6 10M18 22l6 10M10 15h16" /></>,
  stretches: <><circle cx="18" cy="6" r="3.5" /><path d="M18 10v10M8 8l10 6 10-6M18 20l-8 12M18 20l8 12" /></>,
  habits: <><rect x="5" y="5" width="26" height="26" /><path d="M11 13l3 3 6-6M11 24h14" /></>,
  app: <><rect x="10" y="3" width="16" height="30" rx="3" /><path d="M16 28h4" /></>
};

export default function Icon({ name, className }) {
  return (
    <svg className={className} viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}
