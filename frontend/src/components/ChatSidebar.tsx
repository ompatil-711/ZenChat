import type { ChatRequest, Chats, User } from "@/types/chat";
import type { View } from "./NavRail";
import { SocketData } from "@/context/SocketContext";
import ChatAvatar from "./ChatAvatar";
import RequestAction from "./RequestAction";
import Logo from "./Logo";
import { Search } from "lucide-react";
import { useState } from "react";

interface ChatSidebarProps {
  view: View;
  setView: (view: View) => void;
  users: User[] | null;
  loggedInUser: User | null;
  chats: Chats[] | null;
  requests: ChatRequest[] | null;
  selectedChat: string | null;
  openChat: (chatId: string) => void;
  sendRequest: (user: User) => Promise<void>;
  answerRequest: (request: ChatRequest, answer: "accept" | "decline") => Promise<void>;
}

const titles: Record<View, string> = { chats: "Chats", requests: "Requests", people: "People" };
const timeFormat = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
function shortTime(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toDateString() === new Date().toDateString() ? timeFormat.format(date) : dateFormat.format(date);
}

export default function ChatSidebar({
  view, setView, users, loggedInUser, chats, requests, selectedChat, openChat, sendRequest, answerRequest,
}: ChatSidebarProps) {
  const [search, setSearch] = useState("");
  const { onlineUsers, typingByChat } = SocketData();
  const query = search.trim().toLocaleLowerCase();
  const matches = (user: User) => user.name.toLocaleLowerCase().includes(query) || user.email.toLocaleLowerCase().includes(query);

  const visibleChats = chats?.filter(chat => matches(chat.user));
  const visiblePeople = users?.filter(user => user._id !== loggedInUser?._id && matches(user));
  const pending = requests?.filter(request => request.status === "pending" && matches(request.user));
  const received = pending?.filter(request => request.direction === "incoming") || [];
  const sent = pending?.filter(request => request.direction === "outgoing") || [];

  function empty(title: string, text: string, showPeople = false) {
    return <div className="list-empty">
      <p><strong>{query ? "No matches" : title}</strong>{query ? "Try a different name or email." : text}</p>
      {showPeople && !query && <button type="button" className="button primary" onClick={() => setView("people")}>Find people</button>}
    </div>;
  }
  // Online people first; the rest keep their most-recent order.
  const strip = query ? [] : [...(chats || [])].sort((a, b) => Number(onlineUsers.includes(b.user._id)) - Number(onlineUsers.includes(a.user._id))).slice(0, 12);
  const loading = <p className="list-empty" role="status">Loading…</p>;

  function personRow(user: User, request?: ChatRequest) {
    const online = onlineUsers.includes(user._id);
    const chatId = chats?.find(chat => chat.user._id === user._id)?.chat._id;
    const details = <>
      <ChatAvatar name={user.name} online={online} />
      <span className="row-main">
        <span className="row-name block">{user.name}</span>
        <span className="row-detail block">{online ? "Online" : user.email}</span>
      </span>
    </>;
    if (chatId) return <button type="button" key={user._id} className="row" onClick={() => { openChat(chatId); setView("chats"); }}>
      {details}<span className="text-button text-sm">Open chat</span>
    </button>;
    return <div key={user._id} className="row">
      {details}{chats && requests && <RequestAction name={user.name} request={request} onSend={() => sendRequest(user)} onAnswer={answerRequest} />}
    </div>;
  }

  function chatRow({ chat, user }: Chats) {
    const online = onlineUsers.includes(user._id);
    const typing = !!typingByChat[chat._id]?.includes(user._id);
    const preview = chat.latestMessage
      ? (chat.latestMessage.sender === loggedInUser?._id ? "You: " : "") + (chat.latestMessage.text || "Photo")
      : "No messages yet";
    return <button type="button" key={chat._id} className="row" aria-current={selectedChat === chat._id ? "true" : undefined} onClick={() => openChat(chat._id)}>
      <ChatAvatar name={user.name} online={online} />
      <span className="row-main">
        <span className="row-line"><span className="row-name">{user.name}{online && <span className="sr-only">, online</span>}</span><span className="row-time">{shortTime(chat.updatedAt)}</span></span>
        <span className="row-line">
          <span className={"row-detail" + (typing ? " typing" : chat.unseenCount ? " unread" : "")}>{typing ? "typing…" : preview}</span>
          {chat.unseenCount > 0 && <span className="count">{chat.unseenCount > 99 ? "99+" : chat.unseenCount}<span className="sr-only"> unread</span></span>}
        </span>
      </span>
    </button>;
  }

  return <section className="list-panel" aria-label={titles[view]}>
    <div className="list-head">
      <div className="list-title"><h1>{titles[view]}</h1><Logo size={30} /></div>
      <label className="search-field">
        <Search size={18} aria-hidden="true" />
        <span className="sr-only">Search {titles[view].toLowerCase()}</span>
        <input type="search" placeholder={view === "chats" ? "Search chats" : "Search by name or email"} value={search} onChange={event => setSearch(event.target.value)} />
      </label>
    </div>
    <div className="list-body custom-scroll">
      {view === "chats" && (!visibleChats ? loading : visibleChats.length ? <>
        {strip.length > 0 && <div className="people-strip" role="group" aria-label="People you chat with">
          {strip.map(({ chat, user }) => <button type="button" key={chat._id} className="person-card" title={user.name} onClick={() => openChat(chat._id)}>
            <ChatAvatar name={user.name} online={onlineUsers.includes(user._id)} size="sm" />
            <span className="truncate">{user.name.trim().split(/\s+/)[0]}</span>
          </button>)}
        </div>}
        <h2>Recent</h2>
        {visibleChats.map(chatRow)}
      </>
        : empty("No chats yet", "Send someone a request. You can chat once they accept.", true))}
      {view === "people" && (!visiblePeople ? loading : visiblePeople.length
        ? visiblePeople.map(user => personRow(user, requests?.find(request => request.user._id === user._id)))
        : empty("No one else is here yet", "People appear here after they sign in to ZenChat."))}
      {view === "requests" && (!pending ? loading : pending.length ? <>
        {received.length > 0 && <><h2>Waiting for your answer</h2>{received.map(request => personRow(request.user, request))}</>}
        {sent.length > 0 && <><h2>Sent by you</h2>{sent.map(request => personRow(request.user, request))}</>}
      </> : empty("No open requests", "Requests you send or receive show up here.", true))}
    </div>
  </section>;
}
