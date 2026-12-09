import type { User } from "@/types/chat";
import { SocketData } from "@/context/SocketContext";
import ChatAvatar from "./ChatAvatar";
import { Menu, MessageCircleMore } from "lucide-react";

interface ChatHeaderProps {
  user: User | null;
  chatId: string | null;
  setSidebarOpen: (open: boolean) => void;
}

export default function ChatHeader({ user, chatId, setSidebarOpen }: ChatHeaderProps) {
  const { socket, onlineUsers, typingByChat } = SocketData();
  const isOnline = !!user && onlineUsers.includes(user._id);
  const isTyping = !!user && !!chatId && !!typingByChat[chatId]?.includes(user._id);

  return <header className="chat-header">
    <button type="button" className="icon-button header-menu" aria-label="Open conversations" onClick={() => setSidebarOpen(true)}><Menu size={19} /></button>
    {user ? <>
      <ChatAvatar name={user.name} online={isOnline} size="lg" />
      <div className="min-w-0 flex-1">
        <p className="eyebrow" style={{ color: "var(--faint)" }}>Conversation</p>
        <h2 className="truncate text-[1.12rem] font-semibold tracking-[-.035em] leading-tight mt-1">{user.name}</h2>
        <div className="flex items-center gap-2 mt-1.5">
          {isTyping ? <><span className="status-dot online" /><span className="text-xs" style={{ color: "var(--accent)" }}>Typing...</span></>
            : <><span className={"status-dot " + (isOnline ? "online" : "")} /><span className="text-xs muted">{isOnline ? "Online now" : "Offline"}</span></>}
        </div>
      </div>
      <span className="hidden sm:inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[.72rem] font-medium" style={{ color: socket?.connected ? "var(--accent)" : "var(--muted)", background: "var(--surface)", border: "1px solid var(--line)" }}>
        <span className={"status-dot " + (socket?.connected ? "online" : "")} />{socket?.connected ? "Connected" : "Reconnecting"}
      </span>
    </> : <>
      <span className="icon-button" aria-hidden="true"><MessageCircleMore size={19} style={{ color: "var(--accent)" }} /></span>
      <div className="min-w-0">
        <p className="eyebrow" style={{ color: "var(--faint)" }}>Your conversations</p>
        <h2 className="text-[1.12rem] font-semibold tracking-[-.035em] mt-1">Make room for a good chat.</h2>
      </div>
    </>}
  </header>;
}
