"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  ChevronDown,
  FileText,
  Home,
  LogOut,
  MapPin,
  Radio,
  User,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { AqiStatus } from "@/lib/aqi";
import { useAuth } from "@/components/auth/AuthProvider";
import { useNodes } from "@/lib/useLiveData";

const nav = [
  { label: "Dashboard", href: "/", icon: Home },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Nodes", href: "/nodes", icon: Radio },
  { label: "Alerts", href: "/alerts", icon: Bell },
  { label: "Reports", href: "/reports", icon: FileText },
];

type PoorToast = {
  id: number;
  nodeName: string;
  location: string;
  aqi: number;
};

export default function TopNav() {
  const pathname = usePathname();
  const { user, profile, signOutUser } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [menuOpen]);

  const userDisplayName =
    profile?.displayName ||
    user?.displayName ||
    user?.email?.split("@")[0] ||
    "User";
  const userInitials = userDisplayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const { data } = useNodes();
  const nodes = data?.nodes;
  const hasAlerts = (nodes ?? []).some(
    (node) => node.status === "Moderate" || node.status === "Poor"
  );

  const prevStatusesRef = useRef<Map<number, AqiStatus>>(new Map());
  const [poorToast, setPoorToast] = useState<PoorToast | null>(null);

  useEffect(() => {
    if (!nodes || nodes.length === 0) return;

    const prevMap = prevStatusesRef.current;
    let newlyPoor: PoorToast | null = null;

    for (const node of nodes) {
      const prevStatus = prevMap.get(node.id);
      if (prevStatus !== "Poor" && node.status === "Poor") {
        newlyPoor = {
          id: node.id,
          nodeName: node.name,
          location: node.location,
          aqi: node.aqi ?? 0,
        };
      }
      prevMap.set(node.id, node.status);
    }

    if (newlyPoor) {
      setPoorToast(newlyPoor);
    }
  }, [nodes]);

  useEffect(() => {
    if (!poorToast) return;
    const timer = setTimeout(() => setPoorToast(null), 6000);
    return () => clearTimeout(timer);
  }, [poorToast]);

  return (
    <>
      <header className="topbar flex items-center border-b border-[#e8ecf2] bg-white px-7">
        <div className="flex w-[260px] shrink-0 items-center text-[19px] font-bold tracking-[-0.3px] text-[#0f172a]">
          Air Quality Monitoring
        </div>
        <nav className="mx-auto hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {nav.map(({ label, href, icon: Icon }) => {
            const active = pathname === href;
            const showBadge = label === "Alerts" && hasAlerts;
            return (
              <Link
                key={href}
                href={href}
                className={`nav-item relative flex items-center gap-2 rounded-full px-4 text-[14px] font-semibold ${
                  active ? "bg-[#e6f0ff] text-[#2563eb]" : "text-[#64748b] hover:bg-slate-50"
                }`}
              >
                <Icon size={17} strokeWidth={2} />
                <span>{label}</span>
                {showBadge && (
                  <span className="absolute right-2.5 top-2 h-2 w-2 rounded-full border-2 border-white bg-[#ef4444]" />
                )}
              </Link>
            );
          })}
        </nav>
        <div className="flex w-[260px] shrink-0 items-center justify-end gap-3">
          <button className="flex h-10 items-center gap-2 rounded-full border border-[#e2e8f0] bg-white px-3 text-[13px] font-semibold text-[#334155]">
            <MapPin size={15} className="text-[#2563eb]" />KIET Campus<ChevronDown size={14} className="text-[#94a3b8]" />
          </button>
          {user ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Account menu"
                title={userDisplayName}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2563eb] text-[13px] font-bold text-white shadow-sm"
              >
                {userInitials || "U"}
              </button>
              {menuOpen && (
                <div className="card absolute right-0 top-12 z-50 w-[230px] p-3 shadow-lg">
                  <div className="border-b border-[#f1f4f8] pb-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-bold text-[#0f172a]">
                        {userDisplayName}
                      </span>
                      <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[10px] font-bold text-[#16a34a]">
                        {profile?.role ?? "Student"}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[#64748b]">
                      {user.email}
                    </div>
                  </div>
                  <div className="mt-2 flex flex-col gap-1">
                    <Link
                      href="/login"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-lg px-2.5 py-1.5 text-[12px] font-semibold text-[#334155] hover:bg-slate-50"
                    >
                      Account &amp; Profile
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        signOutUser();
                      }}
                      className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-left text-[12px] font-semibold text-[#dc2626] hover:bg-[#fef2f2]"
                    >
                      <LogOut size={13} />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              aria-label="Sign in"
              title="Sign in"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#edf4ff] text-[#2563eb] transition-colors hover:bg-[#dbeafe]"
            >
              <User size={18} fill="#2563eb" fillOpacity=".12" />
            </Link>
          )}
        </div>
      </header>

      <AnimatePresence>
        {poorToast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="fixed bottom-5 right-5 z-50 flex max-w-[340px] items-start gap-3 rounded-2xl border border-[#fca5a5] bg-white px-4 py-3.5 shadow-lg"
            role="status"
            aria-live="polite"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#fee2e2] text-[#dc2626]">
              <AlertTriangle size={15} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-bold text-[#0f172a]">
                Poor Air Quality Alert
              </div>
              <div className="mt-0.5 text-[12px] text-[#64748b]">
                {poorToast.nodeName} ({poorToast.location}) is at AQI{" "}
                <span className="font-semibold text-[#dc2626]">
                  {poorToast.aqi}
                </span>
              </div>
              <Link
                href={`/nodes?node=${poorToast.id}`}
                className="mt-1.5 inline-block text-[11px] font-semibold text-[#2563eb] hover:underline"
              >
                Inspect node →
              </Link>
            </div>
            <button
              type="button"
              onClick={() => setPoorToast(null)}
              aria-label="Dismiss alert notification"
              className="rounded-md p-1 text-[#94a3b8] hover:bg-slate-100 hover:text-[#475569]"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
