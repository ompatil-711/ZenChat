interface StonesProps {
  size?: number;
  settle?: boolean;
}

// Three balanced stones: the ZenChat mark. Colours come from the theme.
export default function Stones({ size = 36, settle = false }: StonesProps) {
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={settle ? "stones-settle" : undefined}>
    <path fill="var(--stone-1)" d="M7 50.500C7 43 18 40 32.500 40S57 43.500 57 50.500 47 60 31 60 7 57 7 50.500Z" />
    <path fill="var(--stone-2)" d="M14.500 31.500C14.500 25.500 22 23.500 31 23.500S49 26 49 32 41.500 39 32 39 14.500 37.500 14.500 31.500Z" />
    <path fill="var(--stone-3)" d="M22.500 14.500C22.500 8.500 27.500 5 33.500 5S44 9 44 14.500 39 22.500 33 22.500 22.500 20.500 22.500 14.500Z" />
  </svg>;
}
