"use client";

import { useAppData, user_service } from "@/context/AppContext";
import AuthShell from "@/components/AuthShell";
import api, { errorMessage } from "@/lib/api";
import { Loader2, Mail } from "lucide-react";
import { redirect, useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import toast from "react-hot-toast";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const { isAuth } = useAppData();
  const router = useRouter();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post(user_service + "/api/v1/user/login", { email });
      toast.success(data.message);
      router.push("/verify?email=" + encodeURIComponent(email));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  if (isAuth) return redirect("/chat");
  return <AuthShell>
    <div className="auth-card">
      <h1>Sign in to ZenChat</h1>
      <p>We&apos;ll email you a six-digit code. No password needed.</p>
      <form onSubmit={handleSubmit} className="auth-form">
        <label htmlFor="email" className="auth-label">Email address</label>
        <div className="auth-input"><Mail size={19} aria-hidden="true" /><input type="email" id="email" className="text-field" autoComplete="email" placeholder="you@example.com" value={email} onChange={event => setEmail(event.target.value)} required /></div>
        <button type="submit" className="button primary" disabled={loading}>
          {loading ? <><Loader2 size={18} className="animate-spin" /> Sending code…</> : "Continue with email"}
        </button>
      </form>
      <p className="auth-resend">New here? This creates your account too.</p>
    </div>
  </AuthShell>;
}
