"use client";

import { useAppData, user_service } from "@/context/AppContext";
import AuthShell from "@/components/AuthShell";
import api, { errorMessage } from "@/lib/api";
import { ArrowRight, Loader2 } from "lucide-react";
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
      <div className="auth-intro">
        <h1>Sign in to ZenChat</h1>
        <p>Enter your email address and we&apos;ll send you a verification code.</p>
      </div>
      <form onSubmit={handleSubmit} className="auth-form">
        <label htmlFor="email" className="auth-label">Email address</label>
        <div className="auth-field">
          <input type="email" id="email" autoComplete="email" placeholder="name@company.com" value={email} onChange={event => setEmail(event.target.value)} required />
        </div>
        <button type="submit" className="primary-button auth-submit" disabled={loading}>
          {loading ? <><Loader2 size={18} className="animate-spin" /> Sending code...</>
            : <>Continue with email <ArrowRight size={18} aria-hidden="true" /></>}
        </button>
      </form>
      <p className="auth-note">No password required.</p>
    </div>
  </AuthShell>;
}
