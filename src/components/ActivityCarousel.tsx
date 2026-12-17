"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { VerifiedPartnership } from "@/lib/types";

function FacebookMark() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
      <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.5 1.6-1.5h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V21h3.3Z" />
    </svg>
  );
}

function ActivityArtwork({ title }: { title: string }) {
  return (
    <div
      aria-hidden="true"
      className="activity-artwork relative flex aspect-[1.2] items-center justify-center overflow-hidden"
    >
      <span className="activity-artwork-orbit absolute h-[78%] w-[78%] rounded-full border" />
      <span className="activity-artwork-planet absolute right-[14%] top-[15%] h-24 w-24 rounded-full" />
      <span className="absolute left-[12%] top-[20%] h-1 w-1 rounded-full bg-white/80" />
      <span className="absolute right-[20%] top-[38%] h-1.5 w-1.5 rounded-full bg-cyan-100/80" />
      <span className="absolute bottom-[21%] left-[25%] h-1 w-1 rounded-full bg-violet-100/80" />
      <div className="relative z-10 max-w-[80%] text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-cyan-100/75">
          Hustly in orbit
        </p>
        <p className="mt-3 font-display text-3xl font-bold tracking-[-0.06em] text-white sm:text-4xl">
          {title}
        </p>
        <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-indigo-100/70">
          Cùng người trẻ bứt phá
        </p>
      </div>
    </div>
  );
}

function ActivityCard({ item }: { item: VerifiedPartnership }) {
  return (
    <article className="activity-card group h-full overflow-hidden rounded-[22px] border border-white/10 bg-[#111832] transition duration-300 hover:-translate-y-1 hover:border-[#9EAEFF]/50 hover:shadow-[0_24px_60px_-34px_rgba(74,101,220,0.65)]">
      <a
        aria-label={`${item.eventName} — ${item.roleBadgeVi}. Xem bài đăng trên Facebook`}
        className="activity-card-post block focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#AAB9FF]"
        href={item.proofUrl}
        rel="noopener noreferrer"
        target="_blank"
      >
        <div className="activity-card-image relative overflow-hidden">
          {item.imagePath ? (
            <Image
              alt={`Hình ảnh bài đăng về ${item.eventName}`}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.045]"
              height={600}
              sizes="(max-width: 640px) 82vw, 330px"
              src={item.imagePath}
              width={600}
            />
          ) : (
            <ActivityArtwork title="HR SANDBOX" />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D20]/80 via-transparent to-[#090D20]/5"
          />
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#090D20]/70 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-md">
            <FacebookMark />
            Bài đăng Facebook
          </span>
          <span
            aria-hidden="true"
            className="activity-card-open absolute bottom-3 right-3 flex h-9 w-9 translate-y-2 items-center justify-center rounded-full bg-white text-[#182042] opacity-0 shadow-lg transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 20 20">
              <path
                d="M5 15 15 5M6 5h9v9"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
            </svg>
          </span>
        </div>

        <div className="flex min-h-[145px] flex-col p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="activity-card-role line-clamp-1 rounded-full border border-[#9EAEFF]/20 bg-[#7789F2]/10 px-2.5 py-1 text-[10px] font-semibold text-[#D4DCFF]">
              {item.roleBadgeVi}
            </span>
            <span className="shrink-0 text-[10px] font-medium text-[#929DBD]">
              {item.dateLabel}
            </span>
          </div>
          <h3 className="mt-3 line-clamp-2 text-[16px] font-bold leading-snug tracking-[-0.02em] text-white">
            {item.eventName}
          </h3>
          <p className="mt-1.5 line-clamp-1 text-[11px] text-[#AAB4D2]">
            {item.organizer}
          </p>
        </div>
      </a>
      {item.competitionSlug && (
        <div className="px-5 pb-4">
          <Link
            className="text-[11px] font-semibold text-[#AAB9FF] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#AAB9FF]"
            href={`/competitions/${item.competitionSlug}`}
          >
            Xem không gian cuộc thi →
          </Link>
        </div>
      )}
    </article>
  );
}

export default function ActivityCarousel({
  items,
}: {
  items: VerifiedPartnership[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const resumeTimeoutRef = useRef<number | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [manuallyPaused, setManuallyPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const paused = hovered || focused || manuallyPaused || !visible;

  useEffect(
    () => () => {
      if (resumeTimeoutRef.current !== null) {
        window.clearTimeout(resumeTimeoutRef.current);
      }
    },
    []
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || items.length < 2) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion) return;

    const intervalId = window.setInterval(() => {
      if (paused) return;

      const card = track.querySelector<HTMLElement>("[data-activity-card]");
      if (!card) return;

      const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
      const step = card.offsetWidth + gap;
      const atEnd =
        track.scrollLeft + track.clientWidth >= track.scrollWidth - step / 2;

      track.scrollTo({
        left: atEnd ? 0 : track.scrollLeft + step,
        behavior: "smooth",
      });
    }, 4200);

    return () => window.clearInterval(intervalId);
  }, [items.length, paused]);

  function move(direction: -1 | 1) {
    const track = trackRef.current;
    const card = track?.querySelector<HTMLElement>("[data-activity-card]");
    if (!track || !card) return;

    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
    track.scrollBy({
      left: direction * (card.offsetWidth + gap),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
    setManuallyPaused(true);
    if (resumeTimeoutRef.current !== null) {
      window.clearTimeout(resumeTimeoutRef.current);
    }
    resumeTimeoutRef.current = window.setTimeout(() => {
      setManuallyPaused(false);
      resumeTimeoutRef.current = null;
    }, 5000);
  }

  return (
    <div
      className="activity-carousel-shell"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onTouchStart={() => setHovered(true)}
      onTouchEnd={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          setFocused(false);
        }
      }}
    >
      <div
        aria-label="Các hoạt động và chương trình Hustly đồng hành"
        aria-roledescription="carousel"
        className="activity-carousel flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-3"
        ref={trackRef}
        role="region"
      >
        {items.map((item) => (
          <div
            className="w-[min(82vw,330px)] shrink-0 snap-start"
            data-activity-card
            key={item.id}
          >
            <ActivityCard item={item} />
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-center justify-between gap-4">
        <p className="text-[11px] text-[#AAB4D2]">
          Chạm vào hình để xem bài gốc · Vuốt ngang để khám phá thêm
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            aria-label="Xem hoạt động trước"
            className="activity-carousel-button"
            onClick={() => move(-1)}
            type="button"
          >
            <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 20 20">
              <path
                d="M16 10H4m0 0 5-5m-5 5 5 5"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
            </svg>
          </button>
          <button
            aria-label="Xem hoạt động tiếp theo"
            className="activity-carousel-button"
            onClick={() => move(1)}
            type="button"
          >
            <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 20 20">
              <path
                d="M4 10h12m0 0-5-5m5 5-5 5"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
