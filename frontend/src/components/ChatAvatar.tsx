interface ChatAvatarProps {
  name?: string | null;
  online?: boolean;
  size?: "default" | "sm" | "xl";
}

const TINTS = 6;
function tintFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return hash % TINTS;
}

export default function ChatAvatar({ name, online = false, size = "default" }: ChatAvatarProps) {
  const label = (name || "?").trim();
  const initials = label.split(/\s+/).slice(0, 2).map(part => [...part][0]?.toUpperCase() || "").join("");
  return <span aria-hidden="true" className={`avatar ${size === "default" ? "" : size}`} data-tint={tintFor(label)} data-online={online}>{initials}</span>;
}
