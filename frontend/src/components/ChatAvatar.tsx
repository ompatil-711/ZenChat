interface ChatAvatarProps {
  name?: string | null;
  online?: boolean;
  size?: "default" | "sm" | "xl";
}

export default function ChatAvatar({ name, online = false, size = "default" }: ChatAvatarProps) {
  const initials = (name || "?").trim().split(/\s+/).slice(0, 2).map(part => [...part][0]?.toUpperCase() || "").join("");
  return <span aria-hidden="true" className={`avatar ${size === "default" ? "" : size}`} data-online={online}>{initials}</span>;
}
