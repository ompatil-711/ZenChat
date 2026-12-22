interface StonesProps {
  size?: number;
  /** "light" is for dark backgrounds. */
  tone?: "dark" | "light";
  settle?: boolean;
}

// Three balanced stones: the ZenChat mark.
export default function Stones({ size = 36, tone = "dark", settle = false }: StonesProps) {
  const [base, middle] = tone === "light" ? ["#8fc0bd", "#dcebe9"] : ["#0d3b40", "#4b8f91"];
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={settle ? "stones-settle" : undefined}>
    <path fill={base} d="M7 50.5C7 43 18 40 32.500 40S57 43.500 57 50.500 47 60 31 60 7 57 7 50.500Z" />
    <path fill={middle} d="M14.500 31.500C14.500 25.500 22 23.500 31 23.500S49 26 49 32 41.500 39 32 39 14.500 37.500 14.500 31.500Z" />
    <path fill="#f4c63d" d="M22.500 14.500C22.500 8.500 27.500 5 33.500 5S44 9 44 14.500 39 22.500 33 22.500 22.500 20.500 22.500 14.500Z" />
  </svg>;
}
