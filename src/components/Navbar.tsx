"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOrganizerSummary } from "@/lib/store";

const STUDENT_NAV_LINKS = [
  { href: "/", label: "Giới thiệu" },
  { href: "/competitions", label: "Cuộc thi" },
  { href: "/matching", label: "Ghép đội" },
  { href: "/account", label: "Tài khoản" },
];

function BrandEmblem() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
    >
      <defs>
        <linearGradient
          id="hustly-nav-badge"
          x1="2"
          y1="2"
          x2="26"
          y2="26"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#4A6CF7" />
          <stop offset="1" stopColor="#1E3394" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="7.5"
        fill="url(#hustly-nav-badge)"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1"
      />
      <path
        d="M8.5 8.5V19.5M19.5 11.5V19.5M8.5 15.2L17.4 10.6"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19.5" cy="8.2" r="1.8" fill="#B7C8FF" />
    </svg>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { authenticated, pendingCount } = useOrganizerSummary();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const navLinks = [
    ...STUDENT_NAV_LINKS,
    { href: "/organizer", label: authenticated ? "BTC" : "Cổng BTC" },
  ];
  const showBadge = authenticated && pendingCount > 0;

  return (
    <header className="dark-surface sticky top-0 z-30 border-b border-white/[0.09] bg-[#04071A]/95 text-white backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-[1160px] items-center justify-between gap-2 px-6 lg:gap-4">
        <Link
          href="/"
          className="group inline-flex shrink-0 items-center gap-2.5 rounded-lg py-1 pr-1 text-white"
        >
          <BrandEmblem />
          <span className="font-display text-[19px] font-bold tracking-[-0.025em] text-white">
            hustly<span className="text-[#8DA2FF]">.</span>space
          </span>
        </Link>

        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center gap-1 rounded-full border border-white/[0.09] bg-white/[0.04] p-1 md:flex"
        >
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const isOrganizerLink = item.href === "/organizer";
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "inline-flex items-center whitespace-nowrap rounded-full bg-white/[0.14] px-3 py-1.5 text-[13.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-colors lg:px-3.5 lg:text-[14px]"
                    : isOrganizerLink
                      ? "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium text-[#9BA8CC] transition-colors hover:bg-white/[0.06] hover:text-white lg:px-3"
                      : "inline-flex items-center whitespace-nowrap rounded-full px-3 py-1.5 text-[13.5px] font-medium text-[#C7D0EA] transition-colors hover:bg-white/[0.06] hover:text-white lg:px-3.5 lg:text-[14px]"
                }
              >
                <span>{item.label}</span>
                {isOrganizerLink && showBadge && (
                  <span
                    className="ml-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#3350C8] px-1.5 text-[11px] font-semibold leading-none text-white ring-1 ring-[#8DA2FF]/45"
                    aria-label={`${pendingCount} cảnh báo chờ duyệt`}
                  >
                    {pendingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/competitions"
            className="group hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/90 bg-white px-3 py-2 text-[13px] font-semibold text-[#04071A] shadow-[0_1px_2px_rgba(4,7,26,0.28),0_6px_16px_-6px_rgba(108,134,255,0.4)] transition-all hover:-translate-y-0.5 hover:bg-[#F1F4FF] md:inline-flex lg:px-3.5 lg:text-[13.5px]"
          >
            <span>Khám phá cuộc thi</span>
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="transition-transform duration-150 group-hover:translate-x-0.5"
            >
              <path
                d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.06] px-3.5 py-1.5 text-[14px] font-medium text-white transition-colors hover:border-white/45 hover:bg-white/[0.12] md:hidden"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              {menuOpen ? (
                <path
                  d="M4 4L12 12M12 4L4 12"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M2.5 4.5H13.5M2.5 8H13.5M2.5 11.5H13.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              )}
            </svg>
            <span>{menuOpen ? "Đóng" : "Menu"}</span>
            {!menuOpen && showBadge && (
              <span
                className="inline-block h-2 w-2 rounded-full bg-[#7A94FF]"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Điều hướng di động"
          className="border-t border-white/10 bg-[#04071A] px-6 pb-5 pt-3 shadow-[0_20px_40px_-16px_rgba(2,4,16,0.9)] md:hidden"
        >
          <div className="grid gap-1">
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={
                    active
                      ? "flex items-center justify-between rounded-lg bg-white/[0.13] px-3.5 py-2.5 text-[15px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                      : "flex items-center justify-between rounded-lg px-3.5 py-2.5 text-[15px] font-medium text-[#C7D0EA] transition-colors hover:bg-white/[0.06] hover:text-white"
                  }
                >
                  <span>{item.label}</span>
                  {item.href === "/organizer" && showBadge && (
                    <span
                      className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#3350C8] px-2 text-[11px] font-semibold text-white ring-1 ring-[#8DA2FF]/45"
                      aria-label={`${pendingCount} cảnh báo chờ duyệt`}
                    >
                      {pendingCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="mt-4 border-t border-white/10 pt-4">
            <Link
              href="/competitions"
              onClick={() => setMenuOpen(false)}
              className="btn-on-dark w-full justify-center py-2.5 text-[14.5px]"
            >
              <span>Khám phá cuộc thi</span>
              <svg
                width="15"
                height="15"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
