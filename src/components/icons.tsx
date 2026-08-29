import React from "react";

type P = { className?: string };

function Svg({ className, children, filled }: P & { children: React.ReactNode; filled?: boolean }) {
  return (
    <svg
      className={className ?? "w-5 h-5"}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const IconNotebook = ({ className }: P) => (
  <Svg className={className}>
    <path d="M6.5 3.5h11A1.5 1.5 0 0 1 19 5v14a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5Z" />
    <path d="M8.5 3.5v17" />
    <path d="M11.5 8h4.5M11.5 12h4.5M11.5 16h3" />
  </Svg>
);

export const IconRepeat = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5" />
    <path d="M20 4v4.5h-4.5" />
    <path d="M20 12a8 8 0 0 1-13.7 5.7L4 15.5" />
    <path d="M4 20v-4.5h4.5" />
  </Svg>
);

export const IconChart = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4 20h16" />
    <path d="M6.5 20v-6M11.5 20V7M16.5 20v-9.5" />
    <circle cx="16.5" cy="6.5" r="0.6" fill="currentColor" />
  </Svg>
);

export const IconPlus = ({ className }: P) => (
  <Svg className={className}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const IconCamera = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4.5 8.2c0-.9.7-1.7 1.7-1.7h1.6l1.2-2h6l1.2 2h1.6c1 0 1.7.8 1.7 1.7v8.6c0 .9-.7 1.7-1.7 1.7H6.2c-1 0-1.7-.8-1.7-1.7V8.2Z" />
    <circle cx="12" cy="12.2" r="3.4" />
  </Svg>
);

export const IconTrash = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4.5 6.5h15M9.5 6V4.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3V6" />
    <path d="M6.5 6.5 7.3 19c.05.8.7 1.5 1.5 1.5h6.4c.8 0 1.45-.7 1.5-1.5l.8-12.5" />
    <path d="M10 10.5v6M14 10.5v6" />
  </Svg>
);

export const IconPencil = ({ className }: P) => (
  <Svg className={className}>
    <path d="m14.4 5.2 4.4 4.4L8.3 20.1l-4.9 1 1-4.9L14.4 5.2Z" />
    <path d="m12.4 7.2 4.4 4.4" />
  </Svg>
);

export const IconCheck = ({ className }: P) => (
  <Svg className={className}>
    <path d="m4.5 12.5 5 5 10-11" />
  </Svg>
);

export const IconX = ({ className }: P) => (
  <Svg className={className}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Svg>
);

export const IconSearch = ({ className }: P) => (
  <Svg className={className}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </Svg>
);

export const IconFlame = ({ className }: P) => (
  <Svg className={className}>
    <path d="M12 21c3.6 0 6.2-2.5 6.2-6 0-2.6-1.5-4.5-2.9-6.2C14 7.2 13 5.6 12.8 3.5c-2.5 1.6-3.4 3.7-3.1 5.8.2 1.1-.9 1.5-1.5.6-.3-.4-.5-.9-.6-1.4-1 1.2-1.8 2.8-1.8 4.5 0 3.5 2.6 8 6.2 8Z" />
    <path d="M12 21c1.7 0 3-1.4 3-3.1 0-1.6-1.2-2.6-2.3-3.9-.4-.4-.7-.8-.7-1.4-1.4 1-2.1 2.2-2.1 3.4 0 2 1 5 2.1 5Z" />
  </Svg>
);

export const IconDownload = ({ className }: P) => (
  <Svg className={className}>
    <path d="M12 4v10.5M7.5 10.5 12 15l4.5-4.5" />
    <path d="M4.5 16.5v2A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
  </Svg>
);

export const IconChevronDown = ({ className }: P) => (
  <Svg className={className}>
    <path d="m6 9.5 6 6 6-6" />
  </Svg>
);

export const IconClock = ({ className }: P) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7v5.2l3.4 2" />
  </Svg>
);

export const IconEye = ({ className }: P) => (
  <Svg className={className}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
);

export const IconUndo = ({ className }: P) => (
  <Svg className={className}>
    <path d="M8 5 4 9l4 4" />
    <path d="M4 9h10a6 6 0 0 1 0 12h-4" />
  </Svg>
);

export const IconBookOpen = ({ className }: P) => (
  <Svg className={className}>
    <path d="M12 6.5C10.5 5 8.5 4.5 5.5 4.5c-.8 0-1.5.1-2 .2V18c.5-.1 1.2-.2 2-.2 3 0 5 .6 6.5 2 1.5-1.4 3.5-2 6.5-2 .8 0 1.5.1 2 .2V4.7c-.5-.1-1.2-.2-2-.2-3 0-5 .5-6.5 2Z" />
    <path d="M12 6.5v13.3" />
  </Svg>
);

export const IconSparkle = ({ className }: P) => (
  <Svg className={className} filled>
    <path d="M12 3.5c.5 3.6 2.9 6 6.5 6.5-3.6.5-6 2.9-6.5 6.5-.5-3.6-2.9-6-6.5-6.5 3.6-.5 6-2.9 6.5-6.5Z" />
    <path d="M18.5 15.5c.25 1.7 1.35 2.8 3 3.05-1.65.25-2.75 1.35-3 3.05-.25-1.7-1.35-2.8-3-3.05 1.65-.25 2.75-1.35 3-3.05Z" opacity=".7" />
  </Svg>
);

export const IconImage = ({ className }: P) => (
  <Svg className={className}>
    <rect x="4" y="5" width="16" height="14" rx="1.8" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="m4.5 17 4.5-4 3.5 3 3-2.5 4 3.5" />
  </Svg>
);

export const IconTarget = ({ className }: P) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.8" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
  </Svg>
);

export const IconFlag = ({ className }: P) => (
  <Svg className={className}>
    <path d="M5.5 21V4" />
    <path d="M5.5 4.8c2.3-1.3 4.2-1.3 6.5 0s4.2 1.3 6.5 0v9c-2.3 1.3-4.2 1.3-6.5 0s-4.2-1.3-6.5 0" />
  </Svg>
);

/** Marka logosu: kırmızı kalemle çizilmiş daire içi çarpı */
export const LogoMark = ({ className }: P) => (
  <svg className={className ?? "w-9 h-9"} viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <path
      d="M24 8.5c9.5 0 16.5 6.5 16.8 15.2.3 8.9-7 16-16.6 16.2C14.4 40.1 7.4 33 7.3 24.2 7.2 15.4 14.6 8.7 24.6 8.4"
      stroke="#d8362a"
      strokeWidth="3.4"
      strokeLinecap="round"
      transform="rotate(-8 24 24)"
    />
    <path d="M17.5 17 31 31.5" stroke="#1b2a38" strokeWidth="3.6" strokeLinecap="round" />
    <path d="M31 17.2 17.8 31" stroke="#1b2a38" strokeWidth="3.6" strokeLinecap="round" />
  </svg>
);

/** Küçük karalama daire (durum damgası) */
export const ScribbleCircle = ({ className, color = "#d8362a" }: P & { color?: string }) => (
  <svg className={className ?? "w-8 h-8"} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path
      d="M16 5.5c6.5 0 11 4.3 11.2 10 .2 5.9-4.7 10.8-11.1 11C9.6 26.6 4.9 21.9 4.8 16 4.7 10.1 9.7 5.7 16.4 5.4"
      stroke={color}
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);

export const IconShare = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
    <path d="M16 6l-4-4-4 4" />
    <path d="M12 2v13" />
  </Svg>
);

export const IconMoreVertical = ({ className }: P) => (
  <Svg className={className}>
    <circle cx="12" cy="5" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="12" cy="19" r="1.5" fill="currentColor" stroke="none" />
  </Svg>
);

export const IconHelp = ({ className }: P) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
    <circle cx="12" cy="17" r="0.75" fill="currentColor" stroke="none" />
  </Svg>
);

export const IconDeviceMobile = ({ className }: P) => (
  <Svg className={className}>
    <rect x="6" y="2" width="12" height="20" rx="2.5" />
    <path d="M11 18h2" />
  </Svg>
);

