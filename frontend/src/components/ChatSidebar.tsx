import type { Chats, User } from "@/types/chat";
import { SocketData } from "@/context/SocketContext";
import ChatAvatar from "./ChatAvatar";
import { ArrowUpRight, LogOut, MessageCircleMore, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface ChatSidebarProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  showAllUsers: boolean;
  setShowAllUsers: (show: boolean | ((prev: boolean) => boolean)) => void;
  users: User[] | null;
  loggedInUser: User | null;
  chats: Chats[] | null;
  selectedUser: string | null;
  setSelectedUser: (userId: string | null) => void;
  handleLogout: () => void;
  createChat: (user: User) => void;
}

export default function ChatSidebar({
  sidebarOpen, setSidebarOpen, showAllUsers, setShowAllUsers, users, loggedInUser,
  chats, selectedUser, setSelectedUser, handleLogout, createChat,
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const { onlineUsers } = SocketData();
  const query = searchQuery.trim().toLocaleLowerCase();
  const visibleUsers = users?.filter(user =>
    user._id !== loggedInUser?._id &&
    (user.name.toLocaleLowerCase().includes(query) || user.email.toLocaleLowerCase().includes(query))
  ) || [];
  const visibleChats = chats?.filter(chat =>
    (chat.user?.name || "").toLocaleLowerCase().includes(query)
  ) || [];

  return <>
    {sidebarOpen && <button type="button" className="mobile-scrim" aria-label="Close conversations" onClick={() => setSidebarOpen(false)} />}
    <aside className={"chat-sidebar " + (sidebarOpen ? "" : "closed")} aria-label="Conversations">
      <div className="sidebar-head">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="brand-mark"><MessageCircleMore size={19} strokeWidth={2.3} /></span>
            <span className="text-lg font-bold tracking-[-.04em]">zenchat<span style={{ color: "var(--accent)" }}>.</span></span>
          </div>
          <button type="button" className="icon-button sidebar-close" aria-label="Close conversations" onClick={() => setSidebarOpen(false)}><X size={18} /></button>
        </div>
        <div className="flex items-end justify-between mt-9">
          <div>
            <p className="eyebrow">Inbox</p>
            <h1 className="text-[1.75rem] font-semibold tracking-[-.055em] leading-tight mt-1">Messages<span style={{ color: "var(--accent)" }}>.</span></h1>
          </div>
          <button type="button" className="icon-button accent" aria-label="Start a new chat" title="Start a new chat" onClick={() => setShowAllUsers(true)}><Plus size={19} /></button>
        </div>
        <label className="sidebar-search">
          <Search size={17} aria-hidden="true" />
          <span className="sr-only">Search {showAllUsers ? "people" : "conversations"}</span>
          <input type="search" placeholder={showAllUsers ? "Find someone..." : "Search conversations..."} value={searchQuery} onChange={event => setSearchQuery(event.target.value)} />
        </label>
        <div className="sidebar-tabs" role="tablist" aria-label="Inbox view">
          <button type="button" role="tab" aria-selected={!showAllUsers} onClick={() => setShowAllUsers(false)}>Chats <span className="opacity-60 ml-1">{chats?.length || 0}</span></button>
          <button type="button" role="tab" aria-selected={showAllUsers} onClick={() => setShowAllUsers(true)}>People</button>
        </div>
      </div>
      <div className="sidebar-list custom-scroll" role="tabpanel">
        <div className="flex items-center justify-between px-3 pt-3 pb-2">
          <span className="eyebrow" style={{ color: "var(--faint)" }}>{showAllUsers ? "Start a conversation" : "Recent conversations"}</span>
          {!showAllUsers && visibleChats.length > 0 && <span className="text-[.7rem]" style={{ color: "var(--faint)" }}>{visibleChats.length}</span>}
        </div>
        {showAllUsers ? visibleUsers.length ? visibleUsers.map(user => {
          const online = onlineUsers.includes(user._id);
          return <button type="button" key={user._id} className="conversation-row" onClick={() => { createChat(user); setSidebarOpen(false); }}>
            <ChatAvatar name={user.name} online={online} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{user.name}</span>
              <span className="block truncate text-xs mt-1" style={{ color: "var(--muted)" }}>{online ? "Online now" : user.email}</span>
            </span>
            <ArrowUpRight size={16} style={{ color: "var(--faint)" }} />
          </button>;
        }) : <div className="px-5 pt-16 text-center"><Search className="mx-auto mb-4" size={25} style={{ color: "var(--faint)" }} /><p className="text-sm font-semibold">No people found</p><p className="text-xs mt-2 muted">Try another name or email.</p></div>
        : visibleChats.length ? visibleChats.map(({ chat, user }) => {
          const active = selectedUser === chat._id;
          const online = !!user?._id && onlineUsers.includes(user._id);
          const sentByMe = chat.latestMessage?.sender === loggedInUser?._id;
          const updatedAt = new Date(chat.updatedAt);
          const recent = Number.isFinite(updatedAt.getTime()) ? updatedAt.toDateString() === new Date().toDateString()
            ? new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(updatedAt)
            : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(updatedAt) : "";
          return <button type="button" key={chat._id} className={"conversation-row " + (active ? "active" : "")}
            aria-current={active ? "true" : undefined}
            onClick={() => { setSelectedUser(chat._id); setSidebarOpen(false); }}>
            <ChatAvatar name={user?.name || "?"} online={online} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold">{user?.name || "Unknown user"}</span>
                {(chat.unseenCount || 0) > 0 ? <span className="unread-pill">{chat.unseenCount > 99 ? "99+" : chat.unseenCount}</span>
                  : <span className="text-[.66rem] whitespace-nowrap" style={{ color: "var(--faint)" }}>{recent}</span>}
              </span>
              <span className="block truncate text-xs mt-1.5" style={{ color: active ? "var(--muted)" : "var(--faint)" }}>
                {chat.latestMessage ? (sentByMe ? "You: " : "") + (chat.latestMessage.text || "Shared a photo") : "Say hello"}
              </span>
            </span>
          </button>;
        }) : <div className="px-5 pt-16 text-center">
          <MessageCircleMore className="mx-auto mb-4" size={29} style={{ color: "var(--accent)" }} />
          <p className="text-sm font-semibold">{query ? "No matching chats" : "Your inbox is quiet"}</p>
          <p className="text-xs mt-2 muted">{query ? "Try another name." : "Start a conversation with someone."}</p>
          {!query && <button type="button" className="text-button text-xs mt-5" onClick={() => setShowAllUsers(true)}>Find people →</button>}
        </div>}
        {!showAllUsers && visibleChats.length > 0 && <button type="button" className="sidebar-discovery" onClick={() => setShowAllUsers(true)}>
          <span className="sidebar-discovery-icon"><Plus size={18} /></span>
          <span className="text-left flex-1"><strong className="block text-sm">Start something new</strong><span className="block text-xs mt-1 muted">Find someone to chat with</span></span>
          <ArrowUpRight size={16} style={{ color: "var(--accent)" }} />
        </button>}
      </div>
      <div className="sidebar-foot">
        <p className="eyebrow px-2 mb-2" style={{ color: "var(--faint)" }}>Your account</p>
        <div className="sidebar-foot-row">
          <Link href="/profile" className="sidebar-profile min-w-0 flex-1">
            <ChatAvatar name={loggedInUser?.name || "You"} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{loggedInUser?.name || "Your profile"}</span>
              <span className="block truncate text-xs mt-1 muted">View profile</span>
            </span>
            <ArrowUpRight size={15} style={{ color: "var(--faint)" }} />
          </Link>
          <button type="button" className="icon-button" aria-label="Sign out" title="Sign out" onClick={handleLogout}><LogOut size={17} /></button>
        </div>
      </div>
    </aside>
  </>;
}
