"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode, Dispatch, SetStateAction } from "react";
import Cookies from "js-cookie";
import api, { user_service, chat_service, errorMessage, wakeBackends } from "@/lib/api";
import { Toaster } from "react-hot-toast";
import toast from "react-hot-toast";
import type { User, Chats, ChatRequest } from "@/types/chat";
export type { User, Chat, Chats } from "@/types/chat";
export { user_service, chat_service } from "@/lib/api";
interface AppContextType {
  user: User | null; loading: boolean; isAuth: boolean; users: User[] | null; chats: Chats[] | null;
  requests: ChatRequest[] | null;
  setUser: Dispatch<SetStateAction<User | null>>; setIsAuth: Dispatch<SetStateAction<boolean>>;
  setChats: Dispatch<SetStateAction<Chats[] | null>>;
  logoutUser: () => Promise<void>; fetchUsers: () => Promise<void>; fetchChats: () => Promise<void>;
  fetchRequests: () => Promise<void>;
}
const AppContext = createContext<AppContextType | undefined>(undefined);
export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuth, setIsAuth] = useState(false);
  const [users, setUsers] = useState<User[] | null>(null);
  const [chats, setChats] = useState<Chats[] | null>(null);
  const [requests, setRequests] = useState<ChatRequest[] | null>(null);
  const fetchChats = useCallback(async () => {
    const token = Cookies.get("token");
    if (!token) return;
    const { data } = await api.get<{ chats: Chats[] }>(chat_service + "/api/v1/chat/all", { headers: { Authorization: "Bearer " + token } });
    setChats(data.chats);
  }, []);
  const fetchRequests = useCallback(async () => {
    const token = Cookies.get("token");
    if (!token) return;
    const { data } = await api.get<{ requests: ChatRequest[] }>(chat_service + "/api/v1/chat/requests", { headers: { Authorization: "Bearer " + token } });
    setRequests(data.requests);
  }, []);
  const fetchUsers = useCallback(async () => {
    const token = Cookies.get("token");
    if (!token) return;
    const { data } = await api.get<User[]>(user_service + "/api/v1/user/all", { headers: { Authorization: "Bearer " + token } });
    setUsers(data);
  }, []);
  const logoutUser = useCallback(async () => {
    Cookies.remove("token");
    setUser(null); setIsAuth(false); setUsers(null); setChats(null); setRequests(null);
    toast.success("Logged out");
  }, []);
  useEffect(wakeBackends, []);
  useEffect(() => {
    const controller = new AbortController();
    async function loadSession() {
      const token = Cookies.get("token");
      try {
        if (!token) return;
        const { data } = await api.get<User>(user_service + "/api/v1/user/me", {
          signal: controller.signal, headers: { Authorization: "Bearer " + token },
        });
        if (!controller.signal.aborted) { setUser(data); setIsAuth(true); }
      } catch (error) {
        if (controller.signal.aborted) return;
        const status = (error as { response?: { status?: number } }).response?.status;
        if (status === 401) Cookies.remove("token");
        else toast.error(errorMessage(error));
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }
    void loadSession();
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!isAuth) return;
    void Promise.all([fetchUsers(), fetchChats(), fetchRequests()]).catch(error => toast.error(errorMessage(error)));
  }, [isAuth, fetchUsers, fetchChats, fetchRequests]);
  return <AppContext.Provider value={{ user, loading, isAuth, users, chats, requests, setUser, setIsAuth, setChats, logoutUser, fetchUsers, fetchChats, fetchRequests }}>
    {children}<Toaster position="top-center" toastOptions={{
      style: { background: "var(--surface)", color: "var(--text)", border: "1px solid var(--line)", borderRadius: "14px", boxShadow: "0 18px 40px rgba(113,72,50,.14)" },
      iconTheme: { primary: "var(--accent)", secondary: "var(--accent-ink)" },
    }} />
  </AppContext.Provider>;
}
export function useAppData() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useAppData must be used within AppProvider");
  return context;
}
