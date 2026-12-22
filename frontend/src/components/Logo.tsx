interface LogoProps {
  size?: number;
}

// One chat bubble shared by two people. The space where their halves meet is the Z of ZenChat.
// The same two paths are used in app/icon.svg; colours here come from the theme.
export const LOGO_TOP = "M4.130 18H42A3.500 3.500 0 0 1 44.410 24.040L30.770 37H60V20A16 16 0 0 0 44 4H20A16 16 0 0 0 4.130 18Z";
export const LOGO_BOTTOM = "M59.490 44H22A3.500 3.500 0 0 1 19.590 37.960L33.230 25H4V61.300A1.500 1.500 0 0 0 6.500 62.500L20 56H44A16 16 0 0 0 59.490 44Z";

export default function Logo({ size = 36 }: LogoProps) {
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo">
    <path fill="var(--logo-1)" d={LOGO_TOP} />
    <path fill="var(--logo-2)" d={LOGO_BOTTOM} />
  </svg>;
}
