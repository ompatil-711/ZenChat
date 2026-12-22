import Link from "next/link";
import { MessageCircle, UserPlus, Users } from "lucide-react";
import type { User } from "@/types/chat";
import ChatAvatar from "./ChatAvatar";
import Stones from "./Stones";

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
    { id: "chats", label: "Chats", icon: MessageCircle, count: unreadCount, countLabel: "unread" },
    { id: "requests", label: "Requests", icon: UserPlus, count: requestCount, countLabel: "waiting" },
    { id: "people", label: "People", icon: Users, count: 0, countLabel: "" },
  ] as const;
  return <nav className="nav-rail" aria-label="Main">
    <span className="nav-brand" title="ZenChat"><Stones size={42} tone="light" /></span>
    {items.map(({ id, label, icon: Icon, count, countLabel }) => <button type="button" key={id} className="nav-item" aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}>
      <Icon size={22} strokeWidth={1.9} aria-hidden="true" />{label}
      {count > 0 && <span className="count">{count > 99 ? "99+" : count}<span className="sr-only"> {countLabel}</span></span>}
    </button>)}
    <Link href="/profile" className="nav-item nav-profile"><ChatAvatar name={user?.name} size="sm" />Profile</Link>
  </nav>;
}
