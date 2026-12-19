const paths = {
  search: <><circle cx="10.5" cy="10.5" r="7.25" /><path d="m16 16 5 5" /></>,
  left: <path d="M21 12H3m7-7-7 7 7 7" />,
  right: <path d="M3 12h18m-7-7 7 7-7 7" />,
  previous: <path d="m15 6-6 6 6 6" />,
  next: <path d="m9 6 6 6-6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  up: <path d="M12 21V3m-7 7 7-7 7 7" />,
  diagonal: <path d="M5 19 19 5M6 5h13v13" />,
  heart: <path d="M20.8 4.7a5.6 5.6 0 0 0-7.9 0l-.9.9-.9-.9a5.6 5.6 0 0 0-7.9 7.9l8.8 8.6 8.8-8.6a5.6 5.6 0 0 0 0-7.9Z" />,
  film: <><rect x="3" y="2.5" width="18" height="19" rx="2" /><path d="M7 3v18M17 3v18M3 12h18M3 7h4m10 0h4M3 17h4m10 0h4" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18M7 14h3m4 0h3m-10 3h3" /></>,
  mail: <><rect x="2" y="4.5" width="20" height="15" rx="2" /><path d="m3 6 9 7 9-7" /></>,
  close: <path d="M5 5l14 14M19 5 5 19" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-9v.5" /></>,
  grid: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 12h18M12 3v18" /></>,
  compact: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M3 15h18M9 3v18M15 3v18" /></>
};

export default function Icon({ name }) {
  return (
    <svg className={`icon icon-${name}`} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}
