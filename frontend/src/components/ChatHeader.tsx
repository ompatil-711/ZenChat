import type { User } from "@/types/chat";
import { SocketData } from "@/context/SocketContext";
import ChatAvatar from "./ChatAvatar";
import { ArrowLeft } from "lucide-react";

interface ChatHeaderProps {
  user: User | null;
  chatId: string;
  onBack: () => void;
}

export default function ChatHeader({ user, chatId, onBack }: ChatHeaderProps) {
  const { socket, onlineUsers, typingByChat } = SocketData();
  const typing = !!user && !!typingByChat[chatId]?.includes(user._id);
  const online = !!user && onlineUsers.includes(user._id);
  // Without a connection we cannot know who is online, so say that instead.
  const status = !socket ? "Reconnecting…" : typing ? "Typing…" : online ? "Online" : "Offline";

  return <header className="chat-header">
    <button type="button" className="icon-button chat-back" aria-label="Back to chats" onClick={onBack}><ArrowLeft size={22} /></button>
    <ChatAvatar name={user?.name} />
    <div className="min-w-0">
      <h2><span className="truncate">{user?.name || "Chat"}</span>{online && <span className="online-dot" aria-hidden="true" />}</h2>
      <p data-live={!!socket && typing} aria-live="polite">{status}</p>
    </div>
  </header>;
}
