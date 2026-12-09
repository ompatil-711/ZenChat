import type { Message, User } from "@/types/chat";
import { useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import { Check, CheckCheck, MessageCircleMore } from "lucide-react";

const timeFormatter = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const dateFormatter = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" });
function dateLabel(value: string) {
  const date = new Date(value);
  return date.toDateString() === new Date().toDateString() ? "Today" : dateFormatter.format(date);
}
interface ChatMessagesProps {
  selectedUser: string | null;
  messages: Message[] | null;
  loggedInUser: User | null;
}

export default function ChatMessages({ selectedUser, messages, loggedInUser }: ChatMessagesProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const previousRef = useRef({ chatId: "", lastId: "" });
  const uniqueMessages = useMemo(() => {
    const seen = new Set<string>();
    return (messages || []).filter(message => {
      if (seen.has(message._id)) return false;
      seen.add(message._id);
      return true;
    });
  }, [messages]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const lastId = uniqueMessages.at(-1)?._id || "";
    if (!scroller || !selectedUser) return;
    const changedChat = previousRef.current.chatId !== selectedUser;
    const newLastMessage = previousRef.current.lastId !== lastId;
    const closeToBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 180;
    if (changedChat || (newLastMessage && closeToBottom)) {
      scroller.scrollTo({
        top: scroller.scrollHeight,
        behavior: changedChat || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    }
    previousRef.current = { chatId: selectedUser, lastId };
  }, [selectedUser, uniqueMessages]);

  if (!selectedUser) return <div className="chat-empty">
    <div className="empty-orbit"><span className="inner"><MessageCircleMore size={30} strokeWidth={1.9} /></span></div>
    <span className="eyebrow">Nothing selected yet</span>
    <h3 className="mt-3 text-3xl font-semibold tracking-[-.055em]">Good conversations start here.</h3>
    <p className="mt-3 max-w-sm text-sm leading-7 muted">Choose a conversation from your inbox, or find someone new to say hello to.</p>
  </div>;

  return <div ref={scrollerRef} className="message-scroller custom-scroll">
    <div className="message-inner">
      {uniqueMessages.length === 0 ? <div className="chat-empty">
        <div className="empty-orbit"><span className="inner"><MessageCircleMore size={30} strokeWidth={1.9} /></span></div>
        <span className="eyebrow">A fresh conversation</span>
        <h3 className="mt-3 text-2xl font-semibold tracking-[-.045em]">Say hello.</h3>
        <p className="mt-3 max-w-sm text-sm leading-7 muted">Your messages will appear here once you send the first one.</p>
      </div> : uniqueMessages.map((message, index) => {
        const mine = message.sender === loggedInUser?._id;
        const previous = uniqueMessages[index - 1];
        const showDate = !previous || new Date(previous.createdAt).toDateString() !== new Date(message.createdAt).toDateString();
        return <div key={message._id}>
          {showDate && <div className="date-divider">{dateLabel(message.createdAt)}</div>}
          <div className={"message-row " + (mine ? "outgoing" : "")}>
            <div className="message-bubble">
              {message.messageType === "image" && !message.image?.url && <p className="text-sm">Image unavailable</p>}
              {message.messageType === "image" && message.image?.url && <Image unoptimized width={800} height={600} src={message.image.url} alt="Shared image" className="max-w-full h-auto rounded-xl" />}
              {message.text && <p className={message.image?.url ? "mt-2" : ""}>{message.text}</p>}
            </div>
            <div className={"message-meta " + (mine && message.seen ? "seen" : "")}>
              <span>{timeFormatter.format(new Date(message.createdAt))}</span>
              {mine && (message.seen ? <CheckCheck size={14} aria-label="Seen" /> : <Check size={14} aria-label="Sent" />)}
            </div>
          </div>
        </div>;
      })}
    </div>
  </div>;
}
