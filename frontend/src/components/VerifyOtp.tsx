"use client";

import AuthShell from "@/components/AuthShell";
import api, { errorMessage } from "@/lib/api";
import { ArrowLeft, Loader2 } from "lucide-react";
import { redirect, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ClipboardEvent, FormEvent, KeyboardEvent } from "react";
import Cookies from "js-cookie";
import { useAppData, user_service } from "@/context/AppContext";
import toast from "react-hot-toast";

export default function VerifyOtp() {
  const { isAuth, setIsAuth, setUser } = useAppData();
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [resendLoading, setResendLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const router = useRouter();
  const email = useSearchParams().get("email") || "";

  useEffect(() => {
    if (timer <= 0) return;
    const timeout = setTimeout(() => setTimer(value => value - 1), 1000);
    return () => clearTimeout(timeout);
  }, [timer]);

  function handleInputChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    setError("");
    if (digit && index < 5) inputRefs.current[index + 1]?.focus();
  }
  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !otp[index] && index > 0) inputRefs.current[index - 1]?.focus();
  }
  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    event.preventDefault();
    setOtp(Array.from({ length: 6 }, (_, index) => digits[index] || ""));
    inputRefs.current[Math.min(digits.length, 5)]?.focus();
  }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = otp.join("");
    if (code.length !== 6) { setError("Enter all six digits to continue."); return; }
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post(user_service + "/api/v1/user/verify", { email, otp: code });
      toast.success(data.message);
      Cookies.set("token", data.token, { expires: 15, secure: window.location.protocol === "https:", path: "/" });
      setOtp(["", "", "", "", "", ""]);
      setUser(data.user);
      setIsAuth(true);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }
  async function resendOtp() {
    setResendLoading(true);
    setError("");
    try {
      const { data } = await api.post(user_service + "/api/v1/user/login", { email });
      toast.success(data.message);
      setTimer(60);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setResendLoading(false);
    }
  }

  if (isAuth) return redirect("/chat");
  return <AuthShell>
    <div className="auth-card">
      <button type="button" className="auth-back text-button" onClick={() => router.push("/login")}><ArrowLeft size={16} aria-hidden="true" /> Back to sign in</button>
      <h1>Check your email</h1>
      <p>Enter the six-digit code we sent to <strong className="auth-email">{email}</strong>.</p>
      <form onSubmit={handleSubmit} className="auth-form">
        <label htmlFor="otp-0" className="auth-label">Verification code</label>
        <div className="auth-otp-group">
          {otp.map((digit, index) => <input key={index} id={"otp-" + index} ref={element => { inputRefs.current[index] = element; }}
            type="text" inputMode="numeric" pattern="[0-9]*" autoComplete={index === 0 ? "one-time-code" : "off"}
            aria-label={"Digit " + (index + 1)} maxLength={1} value={digit}
            onChange={event => handleInputChange(index, event.target.value)}
            onKeyDown={event => handleKeyDown(index, event)}
            onPaste={handlePaste} className="otp-input" />)}
        </div>
        <p className="auth-hint">The code expires in five minutes.</p>
        {error && <p role="alert" className="form-error mt-4">{error}</p>}
        <button type="submit" className="button primary" disabled={loading}>
          {loading ? <><Loader2 size={18} className="animate-spin" /> Checking code…</> : "Verify and continue"}
        </button>
      </form>
      <p className="auth-resend">No email yet? Check spam, or {timer > 0 ? <span>resend in {timer}s</span>
        : <button type="button" className="text-button" disabled={resendLoading} onClick={() => void resendOtp()}>{resendLoading ? "sending…" : "resend the code"}</button>}</p>
    </div>
  </AuthShell>;
}
