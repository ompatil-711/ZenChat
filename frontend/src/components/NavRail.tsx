import Link from "next/link";
import { MessageSquareMore, UserPlus, Users } from "lucide-react";
import type { User } from "@/types/chat";
import ChatAvatar from "./ChatAvatar";
import Stones from "./Stones";
import ThemeToggle from "./ThemeToggle";

export type View = "chats" | "requests" | "people";
interface NavRailProps {
  view: View;
  setView: (view: View) => void;
  unreadCount: number;
  requestCount: number;
  user: User | null;
}

export default function NavRail({ view, setView, unreadCount, requestCount, user }: NavRailProps) {
  const items = [
    { id: "chats", label: "Chats", icon: MessageSquareMore, count: unreadCount, countLabel: "unread" },
    { id: "requests", label: "Requests", icon: UserPlus, count: requestCount, countLabel: "waiting" },
    { id: "people", label: "People", icon: Users, count: 0, countLabel: "" },
  ] as const;
  // .nav-label is a tooltip beside the icon on desktop and a caption under it on phones.
  return <nav className="nav-rail" aria-label="Main">
    <span className="nav-brand" title="ZenChat"><Stones size={36} /></span>
    <div className="nav-items">
      {items.map(({ id, label, icon: Icon, count, countLabel }) => <button type="button" key={id} className="nav-item" aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}>
        <Icon size={22} strokeWidth={1.8} aria-hidden="true" /><span className="nav-label">{label}</span>
        {count > 0 && <span className="nav-count">{count > 99 ? "99+" : count}<span className="sr-only"> {countLabel}</span></span>}
      </button>)}
    </div>
    <ThemeToggle variant="nav" />
    <Link href="/profile" className="nav-item"><ChatAvatar name={user?.name} size="sm" /><span className="nav-label">Profile</span></Link>
  </nav>;
}
