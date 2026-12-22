"use client";

import { useAppData, user_service } from "@/context/AppContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Cookies from "js-cookie";
import api, { errorMessage } from "@/lib/api";
import toast from "react-hot-toast";
import Loading from "@/components/Loading";
import ChatAvatar from "@/components/ChatAvatar";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { ArrowLeft, LogOut } from "lucide-react";
import Link from "next/link";

export default function ProfilePage() {
  const { user, isAuth, loading, setUser, logoutUser } = useAppData();
  const [isEdit, setIsEdit] = useState(false);
  const [name, setName] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (!isAuth && !loading) router.replace("/login");
  }, [isAuth, router, loading]);

  function toggleEdit() {
    setIsEdit(value => !value);
    setName(user?.name || "");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = Cookies.get("token");
    try {
      const { data } = await api.post(user_service + "/api/v1/user/update/user", { name }, {
        headers: { Authorization: "Bearer " + token },
      });
      Cookies.set("token", data.token, { expires: 15, secure: window.location.protocol === "https:", path: "/" });
      toast.success(data.message);
      setUser(data.user);
      setIsEdit(false);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  if (loading) return <Loading />;
  if (!isAuth) return null;
  return <main className="profile-shell">
    <div className="max-w-[560px] mx-auto flex items-center justify-between"><Link href="/chat" className="text-button inline-flex items-center gap-2"><ArrowLeft size={18} aria-hidden="true" /> Back to chats</Link><Logo size={32} /></div>
    <section className="profile-card">
      <div className="flex items-center gap-5 pb-7">
        <ChatAvatar name={user?.name} size="xl" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold truncate">{user?.name}</h1>
          <p className="truncate" style={{ color: "var(--muted)" }}>People can see your name and email</p>
        </div>
      </div>
      {isEdit ? <form onSubmit={submit} className="profile-field">
        <label htmlFor="name">Name</label>
        <input id="name" type="text" className="text-field mt-2" value={name} onChange={event => setName(event.target.value)} maxLength={60} minLength={2} required autoFocus autoComplete="name" />
        <div className="flex gap-3 mt-4">
          <button type="submit" className="button primary">Save name</button>
          <button type="button" className="button" onClick={toggleEdit}>Cancel</button>
        </div>
      </form> : <dl className="profile-field flex items-center justify-between gap-4">
        <div className="min-w-0"><dt>Name</dt><dd className="truncate font-semibold">{user?.name}</dd></div>
        <button type="button" className="button small" onClick={toggleEdit}>Edit name</button>
      </dl>}
      <dl className="profile-field"><dt>Email</dt><dd className="break-all font-semibold">{user?.email}</dd></dl>
      <div className="profile-field flex items-center justify-between gap-4"><span className="font-semibold">Theme</span><ThemeToggle variant="button" /></div>
      <div className="profile-field !pb-0">
        <button type="button" className="button danger" onClick={() => void logoutUser()}><LogOut size={18} aria-hidden="true" /> Sign out</button>
      </div>
    </section>
  </main>;
}
