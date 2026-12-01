"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { HiAcademicCap, HiCalendar } from "react-icons/hi";

const PAGE_SIZE = 12;

const QuoteIcon = ({ className = "h-8 w-8" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
  </svg>
);

function YearSection({ year, eager = false, onActive, sectionRef }) {
  const [items, setItems] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState({});
  const skipRef = useRef(0);
  const loadingRef = useRef(false);
  const seenIdsRef = useRef(new Set());
  const startedRef = useRef(false);
  const sectionElRef = useRef(null);
  const sentinelRef = useRef(null);

  const setRefs = useCallback(
    (el) => {
      sectionElRef.current = el;
      if (typeof sectionRef === "function") sectionRef(el);
    },
    [sectionRef]
  );

  const fetchPage = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoading(true);
    setError("");
    const currentSkip = skipRef.current;
    try {
      const params = new URLSearchParams({
        year: String(year),
        first: String(PAGE_SIZE),
        skip: String(currentSkip),
      });
      const res = await fetch(`/api/testimonials?${params}`, { cache: "no-store" });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Failed to fetch testimonials");

      const incoming = Array.isArray(json.data) ? json.data : [];
      const unique = incoming.filter((item) => {
        if (!item?.id || seenIdsRef.current.has(item.id)) return false;
        seenIdsRef.current.add(item.id);
        return true;
      });
      if (unique.length) setItems((prev) => [...prev, ...unique]);
      const more = Boolean(json.pageInfo?.hasNextPage ?? json.hasNextPage);
      setHasMore(more);
      skipRef.current = currentSkip + PAGE_SIZE;
    } catch (err) {
      console.error(`Failed to fetch testimonials for ${year}`, err);
      setError(err.message || "Failed to load testimonials");
      setHasMore(false);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [year, hasMore]);

  useEffect(() => {
    const el = sectionElRef.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          onActive?.(year);
          if (!startedRef.current) {
            startedRef.current = true;
            fetchPage();
          }
        });
      },
      { rootMargin: "200px 0px", threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [year, onActive, fetchPage]);

  useEffect(() => {
    if (!sentinelRef.current || !startedRef.current) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) fetchPage();
      },
      { rootMargin: "240px" }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [fetchPage, items.length, hasMore]);

  useEffect(() => {
    if (!eager || startedRef.current) return;
    startedRef.current = true;
    fetchPage();
  }, [eager, fetchPage]);

  return (
    <section id={`year-${year}`} ref={setRefs} className="scroll-mt-36 space-y-4">
      <div className="flex items-end justify-between border-b border-primary_color/15 pb-2">
        <h2 className="text-3xl font-semibold leading-none md:text-4xl">{year}</h2>
        <p className="text-sm text-primary_color/60">
          {items.length}
          {hasMore ? "+" : ""} stories
        </p>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const isExpanded = Boolean(expanded[item.id]);
          const text = item.testimonial || "";
          const isLong = text.length > 280;
          const displayText = isLong && !isExpanded ? `${text.slice(0, 280)}...` : text;

          return (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-primary_color/20 bg-white shadow-sm"
            >
              {item.imageUrl && item.mediaType !== "video" ? (
                <div className="relative aspect-[3/4] w-full bg-primary_color/10">
                  <Image
                    src={item.imageUrl}
                    alt={item.title || "COES-WIO participant"}
                    fill
                    sizes="(min-width: 1024px) 30vw, (min-width: 768px) 45vw, 100vw"
                    className="object-cover object-top"
                  />
                </div>
              ) : null}

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <span className="inline-flex items-center rounded-full border border-primary_color/20 bg-primary_color/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider">
                      COES-WIO
                    </span>
                    {item.schoolYear ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-primary_color/70">
                        <HiCalendar className="h-3.5 w-3.5" />
                        {item.schoolYear}
                      </span>
                    ) : null}
                  </div>
                  <div className="mb-3 text-primary_color/20">
                    <QuoteIcon className="h-8 w-8" />
                  </div>
                  <blockquote className="text-sm leading-relaxed text-primary_color/90">
                    &ldquo;{displayText}&rdquo;
                  </blockquote>
                  {isLong ? (
                    <button
                      type="button"
                      onClick={() => setExpanded((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                      className="mt-2 border-0 bg-transparent p-0 text-xs font-semibold text-primary_color hover:underline"
                    >
                      {isExpanded ? "Show Less" : "Read Full Testimonial"}
                    </button>
                  ) : null}
                </div>

                <div className="mt-6 flex items-center gap-3 border-t border-primary_color/10 pt-4">
                  {!(item.imageUrl && item.mediaType !== "video") ? (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-primary_color/20 bg-primary_color/10 text-primary_color">
                      <HiAcademicCap className="h-7 w-7 opacity-60" />
                    </div>
                  ) : null}
                  <div>
                    {item.title ? <p className="text-base font-bold leading-snug">{item.title}</p> : null}
                    {item.interest ? <p className="mt-1 text-sm text-primary_color/60">{item.interest}</p> : null}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div ref={sentinelRef} className="h-8" />
      {loading ? <p className="text-sm text-primary_color/70">Loading {year}...</p> : null}
      {!loading && startedRef.current && !items.length && !error ? (
        <p className="text-sm text-primary_color/60">No testimonials for {year}.</p>
      ) : null}
    </section>
  );
}

export default function TestimonialsPage() {
  const [years, setYears] = useState([]);
  const [yearsLoading, setYearsLoading] = useState(true);
  const [yearsError, setYearsError] = useState("");
  const [activeYear, setActiveYear] = useState(null);
  const sectionRefs = useRef({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setYearsLoading(true);
      setYearsError("");
      try {
        const res = await fetch("/api/testimonials/years", { cache: "no-store" });
        const json = await res.json();
        if (!json.success) throw new Error(json.message || "Failed to load years");
        if (cancelled) return;
        const list = Array.isArray(json.data) ? json.data : [];
        setYears(list);
        if (list.length) setActiveYear(list[0]);
      } catch (err) {
        if (!cancelled) setYearsError(err.message || "Failed to load years");
      } finally {
        if (!cancelled) setYearsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const scrollToYear = (year) => {
    const el = sectionRefs.current[year];
    setActiveYear(year);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="mx-auto min-h-screen w-full max-w-[2000px] bg-white px-4 pb-20 pt-24 text-primary_color md:px-8 lg:px-12">
      <header className="mb-8">
        <h1 className="heading_text">testimonials</h1>
      </header>

      {years.length > 0 ? (
        <div className="sticky top-16 z-20 mb-8">
          <div className="overflow-x-auto border border-primary_color/15 bg-white/95 px-3 py-3 backdrop-blur">
            <div className="flex min-w-max gap-2">
              {years.map((year) => (
                <button
                  key={year}
                  type="button"
                  onClick={() => scrollToYear(year)}
                  className={`rounded-full border px-4 py-2 text-sm ${
                    activeYear === year
                      ? "border-primary_color bg-primary_color text-white"
                      : "border-primary_color/30 bg-white text-primary_color"
                  }`}
                >
                  {year}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {yearsLoading ? <p className="text-sm text-primary_color/70">Loading years...</p> : null}
      {yearsError ? <p className="text-sm text-red-600">{yearsError}</p> : null}

      <div className="flex flex-col gap-12">
        {years.map((year, index) => (
          <YearSection
            key={year}
            year={year}
            eager={index === 0}
            onActive={setActiveYear}
            sectionRef={(el) => {
              sectionRefs.current[year] = el;
            }}
          />
        ))}
      </div>

      {!yearsLoading && !yearsError && !years.length ? (
        <p className="text-sm text-primary_color/60">No testimonials found.</p>
      ) : null}
    </main>
  );
}
