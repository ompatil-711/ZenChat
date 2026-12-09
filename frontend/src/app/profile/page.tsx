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
import { ArrowLeft, ArrowRight, Mail, Pencil, Save, UserRound } from "lucide-react";

export default function ProfilePage() {
  const { user, isAuth, loading, setUser } = useAppData();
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
    <div className="max-w-[760px] mx-auto">
      <button type="button" className="text-button inline-flex items-center gap-2 text-sm mb-12" onClick={() => router.push("/chat")}><ArrowLeft size={17} /> Back to messages</button>
      <div className="mb-9">
        <span className="eyebrow">Your space</span>
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-.06em] mt-3">Your profile<span style={{ color: "var(--accent)" }}>.</span></h1>
        <p className="muted mt-3 text-sm">A little about you, just the way you like it.</p>
      </div>
      <div className="profile-card">
        <div className="profile-hero">
          <ChatAvatar name={user?.name || "You"} size="xl" />
          <div className="min-w-0">
            <span className="eyebrow">ZenChat member</span>
            <h2 className="text-2xl font-semibold tracking-[-.045em] truncate mt-1">{user?.name || "Your name"}</h2>
            <p className="muted text-sm mt-1 truncate">{user?.email}</p>
          </div>
        </div>
        <div className="p-6 sm:p-9">
          <div className="flex items-center gap-3 mb-6"><UserRound size={18} style={{ color: "var(--accent)" }} /><h3 className="font-semibold">Account details</h3></div>
          <div className="rounded-2xl p-5 mb-4" style={{ background: "var(--canvas)", border: "1px solid var(--line)" }}>
            <p className="eyebrow" style={{ color: "var(--faint)" }}>Display name</p>
            {isEdit ? <form onSubmit={submit} className="mt-4">
              <div className="auth-field"><UserRound size={18} /><input type="text" value={name} onChange={event => setName(event.target.value)} maxLength={60} minLength={2} required aria-label="Display name" /></div>
              <div className="flex flex-wrap gap-3 mt-4">
                <button type="submit" className="primary-button !min-h-11"><Save size={17} /> Save changes</button>
                <button type="button" className="icon-button !w-auto !px-4" onClick={toggleEdit}>Cancel</button>
              </div>
            </form> : <div className="flex items-center justify-between gap-4 mt-3">
              <span className="text-lg font-semibold truncate">{user?.name || "Not set"}</span>
              <button type="button" className="text-button inline-flex items-center gap-2 text-sm" onClick={toggleEdit}><Pencil size={15} /> Edit <ArrowRight size={14} /></button>
            </div>}
          </div>
          <div className="rounded-2xl p-5" style={{ background: "var(--canvas)", border: "1px solid var(--line)" }}>
            <div className="flex items-center gap-2"><Mail size={17} style={{ color: "var(--accent)" }} /><p className="eyebrow" style={{ color: "var(--faint)" }}>Email address</p></div>
            <p className="mt-3 text-sm break-all">{user?.email}</p>
          </div>
        </div>
      </div>
    </div>
  </main>;
}
