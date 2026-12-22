import type { Message, User } from "@/types/chat";
import { Fragment, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import Image from "next/image";
import { Check, CheckCheck, Clock } from "lucide-react";
import ChatAvatar from "./ChatAvatar";
import Stones from "./Stones";

const timeFormatter = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const dateFormatter = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" });
const GROUP_MS = 5 * 60 * 1000;
const dayOf = (message: Message) => new Date(message.createdAt).toDateString();
function dateLabel(value: string) {
  const date = new Date(value);
  return date.toDateString() === new Date().toDateString() ? "Today" : dateFormatter.format(date);
}
// Messages sent close together by one person share one avatar and name, under the last of them.
function sameGroup(first: Message | undefined, second: Message | undefined) {
  return !!first && !!second && first.sender === second.sender && dayOf(first) === dayOf(second) &&
    Date.parse(second.createdAt) - Date.parse(first.createdAt) < GROUP_MS;
}

interface ChatMessagesProps {
  chatId: string;
  messages: Message[];
  loggedInUser: User | null;
  otherName: string;
  olderControl: ReactNode;
}

export default function ChatMessages({ chatId, messages, loggedInUser, otherName, olderControl }: ChatMessagesProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const previousRef = useRef({ chatId: "", firstId: "", lastId: "", height: 0, top: 0, atBottom: true });

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const last = messages.at(-1);
    const firstId = messages[0]?._id || "";
    const lastId = last?._id || "";
    if (!scroller) return;
    const before = previousRef.current;
    const changedChat = before.chatId !== chatId;
    const newLastMessage = before.lastId !== lastId;
    const closeToBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 180;
    if (changedChat || (newLastMessage && (closeToBottom || last?.sender === loggedInUser?._id))) {
      scroller.scrollTo({
        top: scroller.scrollHeight,
        behavior: changedChat || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    } else if (before.firstId !== firstId) {
      // Older messages were added above: keep the reader on the message they were looking at.
      scroller.scrollTop = before.top + scroller.scrollHeight - before.height;
    }
    previousRef.current = { chatId, firstId, lastId, height: scroller.scrollHeight, top: scroller.scrollTop,
      atBottom: changedChat || newLastMessage ? changedChat || closeToBottom || last?.sender === loggedInUser?._id : before.atBottom };
  }, [chatId, messages, loggedInUser?._id]);

  function trackScroll() {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    previousRef.current.top = scroller.scrollTop;
    previousRef.current.atBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 180;
  }
  // Images get their height only once loaded, which would push the newest message out of view.
  function handleImageLoad() {
    const scroller = scrollerRef.current;
    if (scroller && previousRef.current.atBottom) scroller.scrollTop = scroller.scrollHeight;
  }

  if (!messages.length) return <div className="pane-empty">
    <Stones size={76} />
    <h2>Say hello to {otherName}</h2>
    <p>You’re connected. Write the first message below.</p>
  </div>;

  return <div ref={scrollerRef} className="message-scroller custom-scroll" onScroll={trackScroll}>
    <div className="message-inner">
      {olderControl}
      {messages.map((message, index) => {
        const mine = message.sender === loggedInUser?._id;
        const previous = messages[index - 1];
        const grouped = sameGroup(previous, message);
        const lastInGroup = !sameGroup(message, messages[index + 1]);
        return <Fragment key={message._id}>
          {(!previous || dayOf(previous) !== dayOf(message)) && <p className="date-divider"><span>{dateLabel(message.createdAt)}</span></p>}
          <div className={"message-row" + (mine ? " outgoing" : "") + (grouped ? " grouped" : "")}>
            <span className="message-avatar">{lastInGroup && <ChatAvatar name={mine ? loggedInUser?.name : otherName} size="sm" />}</span>
            <div className="message-stack">
            <div className="message-bubble">
              {message.messageType === "image" && (message.image?.url
                ? <Image unoptimized width={800} height={600} src={message.image.url} alt="Shared image" onLoad={handleImageLoad} className="max-w-full my-1" />
                : <p>This image is no longer available.</p>)}
              {message.text && <p>{message.text}</p>}
              <p className="message-meta" data-seen={mine && message.seen}>
                <Clock size={12} aria-hidden="true" />{timeFormatter.format(new Date(message.createdAt))}
                {mine && (message.seen ? <CheckCheck size={15} aria-label="Seen" /> : <Check size={15} aria-label="Sent" />)}
              </p>
            </div>
            {lastInGroup && <p className="message-name">{mine ? loggedInUser?.name : otherName}</p>}
            </div>
          </div>
        </Fragment>;
      })}
    </div>
  </div>;
}
