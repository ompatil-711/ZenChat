"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import Loading from "@/components/Loading";
import ChatSidebar from "@/components/ChatSidebar";
import NavRail from "@/components/NavRail";
import type { View } from "@/components/NavRail";
import Stones from "@/components/Stones";
import ChatHeader from "@/components/ChatHeader";
import ChatMessages from "@/components/ChatMessages";
import MessageInput from "@/components/MessageInput";
import { useAppData } from "@/context/AppContext";
import { SocketData } from "@/context/SocketContext";
import api, { chat_service, errorMessage } from "@/lib/api";
import type { ChatRequest, ChatRequestEvent, Message, MessagePage, SeenEvent, User } from "@/types/chat";
export type { Message } from "@/types/chat";
interface History extends MessagePage { chatId: string }
function mergeMessages(old: Message[], incoming: Message[]) {
  const all = new Map(old.map(message => [message._id, message]));
  incoming.forEach(message => all.set(message._id, message));
  return [...all.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a._id.localeCompare(b._id));
}
export default function ZenChat() {
  const { loading, isAuth, chats, users, requests, user: loggedInUser, fetchChats, fetchRequests, fetchUsers } = useAppData();
  const { socket } = SocketData();
  const router = useRouter();
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [view, setView] = useState<View>("chats");
  const [history, setHistory] = useState<History | null>(null);
  const [historyError, setHistoryError] = useState("");
  const [loadingOlder, setLoadingOlder] = useState(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const current = history?.chatId === selectedUser ? history : null;
  const headers = () => ({ Authorization: "Bearer " + Cookies.get("token") });

  useEffect(() => { if (!loading && !isAuth) router.replace("/login"); }, [isAuth, loading, router]);
  const fetchCurrent = useCallback(async (chatId: string, signal?: AbortSignal) => {
    const { data } = await api.get<MessagePage>(chat_service + "/api/v1/chat/message/" + chatId, { headers: headers(), signal });
    if (signal?.aborted) return;
    setHistory(prev => ({ ...data, chatId,
      nextCursor: prev?.chatId === chatId ? prev.nextCursor : data.nextCursor,
      messages: prev?.chatId === chatId ? mergeMessages(prev.messages, data.messages) : data.messages }));
    setHistoryError("");
    await fetchChats();
  }, [fetchChats]);
  useEffect(() => {
    if (!selectedUser) return;
    const controller = new AbortController();
    socket?.emit("joinChat", selectedUser);
    void fetchCurrent(selectedUser, controller.signal).catch(error => {
      if (!controller.signal.aborted) setHistoryError(errorMessage(error));
    });
    return () => {
      controller.abort();
      if (typingTimer.current) clearTimeout(typingTimer.current);
      socket?.emit("stopTyping", { chatId: selectedUser });
      socket?.emit("leaveChat", selectedUser);
    };
  }, [selectedUser, socket, fetchCurrent]);
  useEffect(() => {
    if (!socket) return;
    const onMessage = (incoming: Message) => {
      if (incoming.chatId === selectedUser) {
        setHistory(prev => prev?.chatId === selectedUser ? { ...prev, messages: mergeMessages(prev.messages, [incoming]) } : prev);
        if (incoming.sender !== loggedInUser?._id) void fetchCurrent(incoming.chatId).catch(error => toast.error(errorMessage(error)));
      }
      void fetchChats().catch(error => toast.error(errorMessage(error)));
    };
    const onSeen = (event: SeenEvent) => setHistory(prev => prev?.chatId === event.chatId ? {
      ...prev, messages: prev.messages.map(message => event.messageIds.includes(message._id)
        ? { ...message, seen: true, seenAt: new Date().toISOString() } : message),
    } : prev);
    const onChat = () => { void fetchChats().catch(error => toast.error(errorMessage(error))); };
    socket.on("newMessage", onMessage); socket.on("messagesSeen", onSeen); socket.on("chatCreated", onChat);
    return () => { socket.off("newMessage", onMessage); socket.off("messagesSeen", onSeen); socket.off("chatCreated", onChat); };
  }, [socket, selectedUser, loggedInUser?._id, fetchCurrent, fetchChats]);
  useEffect(() => {
    if (!socket) return;
    const onRequest = ({ status, actor }: ChatRequestEvent) => {
      // Users are loaded once per session; a newcomer's request means that list is out of date.
      void Promise.all([fetchRequests(), ...(status === "pending" ? [fetchUsers()] : [])]).catch(error => toast.error(errorMessage(error)));
      if (actor._id === loggedInUser?._id) return;
      if (status === "pending") toast(actor.name + " sent you a chat request");
      if (status === "accepted") toast.success(actor.name + " accepted your request");
    };
    socket.on("chatRequestUpdated", onRequest);
    return () => { socket.off("chatRequestUpdated", onRequest); };
  }, [socket, loggedInUser?._id, fetchRequests, fetchUsers]);
  function openChat(chatId: string | null) {
    if (chatId === selectedUser) return;
    setSelectedUser(chatId); setMessage(""); setHistoryError("");
  }
  async function sendRequest(user: User) {
    try {
      await api.post(chat_service + "/api/v1/chat/requests", { otherUserId: user._id }, { headers: headers() });
      toast.success("Request sent to " + user.name);
    } catch (error) { toast.error(errorMessage(error)); }
    // Refresh after failures too: a conflict means the list on screen is stale.
    await Promise.all([fetchRequests(), fetchChats()]).catch(error => toast.error(errorMessage(error)));
  }
  async function answerRequest(request: ChatRequest, answer: "accept" | "decline") {
    try {
      const { data } = await api.post<{ chatId?: string }>(chat_service + "/api/v1/chat/requests/" + request._id + "/" + answer, {}, { headers: headers() });
      if (data.chatId) { openChat(data.chatId); setView("chats"); }
    } catch (error) { toast.error(errorMessage(error)); }
    await Promise.all([fetchRequests(), fetchChats()]).catch(error => toast.error(errorMessage(error)));
  }
  function handleTyping(value: string) {
    setMessage(value);
    if (!selectedUser || !socket) return;
    socket.emit("typing", { chatId: selectedUser });
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socket.emit("stopTyping", { chatId: selectedUser }), 2000);
  }
  async function sendMessage(_event: FormEvent<HTMLFormElement>, image?: File | null): Promise<boolean> {
    if (!selectedUser) return false;
    const chatId = selectedUser;
    try {
      socket?.emit("stopTyping", { chatId });
      if (typingTimer.current) clearTimeout(typingTimer.current);
      const body = new FormData();
      body.append("chatId", chatId);
      if (message.trim()) body.append("text", message.trim());
      if (image) body.append("image", image);
      const { data } = await api.post<{ message: Message }>(chat_service + "/api/v1/chat/message", body, { headers: headers() });
      setHistory(prev => prev?.chatId === chatId ? { ...prev, messages: mergeMessages(prev.messages, [data.message]) } : prev);
      setMessage("");
      await fetchChats();
      return true;
    } catch (error) { toast.error(errorMessage(error)); return false; }
  }
  async function loadOlder() {
    if (!current?.nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const { data } = await api.get<MessagePage>(chat_service + "/api/v1/chat/message/" + current.chatId, {
        params: { before: current.nextCursor }, headers: headers(),
      });
      setHistory(prev => prev?.chatId === current.chatId ? { ...prev, nextCursor: data.nextCursor, messages: mergeMessages(data.messages, prev.messages) } : prev);
    } catch (error) { toast.error(errorMessage(error)); }
    finally { setLoadingOlder(false); }
  }
  if (loading) return <Loading />;
  if (!isAuth) return null;
  const otherUser = current?.user || chats?.find(({ chat }) => chat._id === selectedUser)?.user || null;
  const unreadCount = chats?.reduce((total, { chat }) => total + chat.unseenCount, 0) || 0;
  const requestCount = requests?.filter(request => request.direction === "incoming").length || 0;
  return <div className="app-shell" data-screen={selectedUser ? "chat" : "list"}>
    <NavRail view={view} setView={setView} unreadCount={unreadCount} requestCount={requestCount} user={loggedInUser} />
    {/* Keyed by view so each list starts with an empty search. */}
    <ChatSidebar key={view} view={view} setView={setView} users={users} loggedInUser={loggedInUser} chats={chats} requests={requests}
      selectedChat={selectedUser} openChat={openChat} sendRequest={sendRequest} answerRequest={answerRequest} />
    <main className="conversation-pane">
      {selectedUser ? <>
        <ChatHeader user={otherUser} chatId={selectedUser} onBack={() => openChat(null)} />
        {historyError ? <p role="alert" className="form-error m-4">{historyError}</p> : null}
        {current ? <ChatMessages chatId={current.chatId} messages={current.messages} loggedInUser={loggedInUser} otherName={current.user.name}
          olderControl={current.nextCursor ? <button type="button" disabled={loadingOlder} onClick={() => void loadOlder()} className="button small self-center">
            {loadingOlder ? "Loading…" : "Load older messages"}
          </button> : null} />
          : <div className="pane-empty">{historyError ? null : <p role="status">Loading messages…</p>}</div>}
        <MessageInput key={selectedUser} recipient={otherUser?.name || ""} message={message} setMessage={handleTyping} handleMessageSend={sendMessage} />
      </> : <div className="pane-empty">
        <Stones size={104} />
        <h2>{chats?.length ? "Choose a chat to open it" : "Find someone to chat with"}</h2>
        <p>{chats?.length ? "Your messages will show here." : "Send a request. Once they accept, you can start messaging."}</p>
        {chats && !chats.length && <button type="button" className="button primary" onClick={() => setView("people")}>Find people</button>}
      </div>}
    </main>
  </div>;
}
