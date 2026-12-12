"use client";

import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Leaf,
  Lock,
  LogOut,
  Mail,
  MapPin,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { useAuth, type UserRole } from "@/components/auth/AuthProvider";

function formatFirebaseError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: string }).code)
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password. Please check your credentials.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/weak-password":
      return "Password should be at least 6 characters long.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/operation-not-allowed":
      return "This sign-in method is not enabled in Firebase Authentication.";
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed before completing.";
    default:
      return err instanceof Error
        ? err.message
        : "Authentication failed. Please try again.";
  }
}

const ROLES: UserRole[] = ["Student", "Faculty", "Operator"];

function LoginWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/";

  const {
    user,
    profile,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    resetPassword,
    signOutUser,
  } = useAuth();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [role, setRole] = useState<UserRole>("Student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);

    try {
      if (mode === "signin") {
        await signIn(email, password);
      } else {
        await signUp({ name, email, password, role });
      }
      router.push(redirectTarget.startsWith("/") ? redirectTarget : "/");
    } catch (err) {
      setError(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      router.push(redirectTarget.startsWith("/") ? redirectTarget : "/");
    } catch (err) {
      setError(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetPassword() {
    setError(null);
    setInfoMessage(null);
    if (!email.trim()) {
      setError("Enter your email address first to receive a password reset link.");
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(email);
      setInfoMessage(`Password reset email sent to ${email.trim()}.`);
    } catch (err) {
      setError(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-[calc(100vh-68px)] items-center justify-center bg-[#f7f9fc] px-5 py-10">
        <div className="card w-full max-w-[440px] p-7">
          <div className="h-7 w-40 animate-pulse rounded-lg bg-slate-200" />
          <div className="mt-4 h-10 w-full animate-pulse rounded-xl bg-slate-100" />
          <div className="mt-3 h-10 w-full animate-pulse rounded-xl bg-slate-100" />
          <div className="mt-5 h-11 w-full animate-pulse rounded-full bg-slate-200" />
        </div>
      </main>
    );
  }

  if (user) {
    const displayName =
      profile?.displayName ||
      user.displayName ||
      user.email?.split("@")[0] ||
      "Campus User";
    const initials = displayName
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    return (
      <main className="flex min-h-[calc(100vh-68px)] items-center justify-center bg-[#f7f9fc] px-5 py-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="card w-full max-w-[460px] p-7"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#edf4ff] text-[18px] font-bold text-[#2563eb]">
              {initials || "U"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-[22px] font-bold tracking-[-0.4px] text-[#0f172a]">
                  {displayName}
                </h1>
                <span className="rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-[11px] font-bold text-[#16a34a]">
                  {profile?.role ?? "Student"}
                </span>
              </div>
              <p className="truncate text-[13px] text-[#64748b]">
                {user.email}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-2.5 rounded-2xl border border-[#e8ecf2] bg-[#f8fafc] p-4 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="text-[#64748b]">Campus</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#0f172a]">
                <MapPin size={13} className="text-[#2563eb]" />
                {profile?.campus ?? "KIET Campus"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#64748b]">Database</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#16a34a]">
                <ShieldCheck size={14} />
                Synced with Cloud Firestore
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <Link
              href="/"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2563eb] px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm hover:bg-[#1d4ed8]"
            >
              <span>Go to Dashboard</span>
              <ArrowRight size={15} />
            </Link>
            <Link
              href="/nodes"
              className="flex items-center justify-center rounded-full border border-[#e2e8f0] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#334155] hover:bg-slate-50"
            >
              3D Nodes
            </Link>
          </div>

          <button
            type="button"
            onClick={() => signOutUser()}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full border border-[#fee2e2] bg-[#fef2f2] px-4 py-2.5 text-[13px] font-semibold text-[#dc2626] hover:bg-[#fee2e2]"
          >
            <LogOut size={14} />
            <span>Sign out</span>
          </button>
        </motion.div>
      </main>
    );
  }

  return (
    <main className="flex min-h-[calc(100vh-68px)] items-center justify-center bg-[#f7f9fc] px-5 py-10">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="card w-full max-w-[440px] p-7"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf8ee] text-[#22c55e]">
            <Leaf size={20} />
          </div>
          <div>
            <div className="flex items-center gap-1 text-[12px] font-medium text-[#64748b]">
              <MapPin size={12} className="text-[#2563eb]" />
              KIET Campus
            </div>
            <h1 className="text-[22px] font-bold leading-tight tracking-[-0.5px] text-[#0f172a]">
              {mode === "signin" ? "Welcome back" : "Create your account"}
            </h1>
          </div>
        </div>

        <p className="mt-2 text-[13px] text-[#64748b]">
          Sign in to access live campus air quality monitoring and node alerts.
        </p>

        {/* Mode Tabs */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-[#f1f5f9] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
              setInfoMessage(null);
            }}
            className={`rounded-full py-2 text-[13px] font-semibold transition-colors ${
              mode === "signin"
                ? "bg-white text-[#0f172a] shadow-sm"
                : "text-[#64748b] hover:text-[#0f172a]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
              setInfoMessage(null);
            }}
            className={`rounded-full py-2 text-[13px] font-semibold transition-colors ${
              mode === "signup"
                ? "bg-white text-[#0f172a] shadow-sm"
                : "text-[#64748b] hover:text-[#0f172a]"
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#fca5a5] bg-[#fef2f2] px-3.5 py-2.5 text-[12px] font-medium text-[#dc2626]">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {infoMessage && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#bfe5c8] bg-[#eaf8ee] px-3.5 py-2.5 text-[12px] font-medium text-[#16a34a]">
            <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
            <span>{infoMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === "signup" && (
            <>
              <div>
                <label
                  htmlFor="login-name"
                  className="mb-1.5 block text-[12px] font-semibold text-[#334155]"
                >
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8]"
                  />
                  <input
                    id="login-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Hasini Addanki"
                    className="h-11 w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] pl-10 pr-3.5 text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#2563eb] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-[12px] font-semibold text-[#334155]">
                  Campus Role
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {ROLES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setRole(item)}
                      className={`rounded-xl border py-2 text-[12px] font-semibold transition-colors ${
                        role === item
                          ? "border-[#2563eb] bg-[#eff6ff] text-[#2563eb]"
                          : "border-[#e2e8f0] bg-white text-[#64748b] hover:bg-slate-50"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-[12px] font-semibold text-[#334155]"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8]"
              />
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@kiet.edu"
                className="h-11 w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] pl-10 pr-3.5 text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#2563eb] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="text-[12px] font-semibold text-[#334155]"
              >
                Password
              </label>
              {mode === "signin" && (
                <button
                  type="button"
                  onClick={handleResetPassword}
                  disabled={submitting}
                  className="text-[11px] font-semibold text-[#2563eb] hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8]"
              />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete={
                  mode === "signin" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] pl-10 pr-10 text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#2563eb] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#475569]"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#2563eb] text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1d4ed8] disabled:opacity-60"
          >
            <span>
              {submitting
                ? "Please wait..."
                : mode === "signin"
                  ? "Sign in"
                  : "Create account"}
            </span>
            {!submitting && <ArrowRight size={15} />}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-[#94a3b8]">
          <span className="h-px flex-1 bg-[#e8ecf2]" />
          <span>or</span>
          <span className="h-px flex-1 bg-[#e8ecf2]" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={submitting}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#e2e8f0] bg-white text-[13px] font-semibold text-[#334155] transition-colors hover:bg-slate-50 disabled:opacity-60"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.05 21.18 7.21 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.03 14.02c-.25-.73-.39-1.51-.39-2.32s.14-1.59.39-2.32V6.24H1.03A11.98 11.98 0 0 0 0 11.7c0 1.93.46 3.76 1.03 5.46l4-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.55c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.82 1.03 6.86l4 3.14c.98-2.94 3.73-5.45 6.97-5.45Z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-[#94a3b8]">
          <ShieldCheck size={13} className="text-[#22c55e]" />
          <span>Firebase Auth &amp; Cloud Firestore connected</span>
        </div>
      </motion.div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[calc(100vh-68px)] items-center justify-center bg-[#f7f9fc] px-5 py-10">
          <div className="card h-[440px] w-full max-w-[440px] animate-pulse bg-slate-100" />
        </main>
      }
    >
      <LoginWorkspace />
    </Suspense>
  );
}
