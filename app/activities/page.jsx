"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import MediaTiles from "@/app/components/MediaTiles";
import { groupActivities } from "@/lib/activityGroups";

const PAGE_SIZE = 12;

export default function ActivitiesPage() {
  const [schools, setSchools] = useState([]);
  const [activityTypes, setActivityTypes] = useState([]);
  const [schoolId, setSchoolId] = useState("all");
  const [activityType, setActivityType] = useState("all");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");
  const skipRef = useRef(0);
  const loadingRef = useRef(false);
  const hasMoreRef = useRef(true);
  const sentinelRef = useRef(null);
  const requestRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [schoolsRes, typesRes] = await Promise.all([
          fetch("/api/schools?minimal=true&limit=100", { cache: "no-store" }),
          fetch("/api/activity-types", { cache: "no-store" }),
        ]);
        const schoolsJson = await schoolsRes.json();
        const typesJson = await typesRes.json();
        if (cancelled) return;
        if (schoolsJson.success) setSchools(Array.isArray(schoolsJson.data) ? schoolsJson.data : []);
        if (typesJson.success) setActivityTypes(Array.isArray(typesJson.data) ? typesJson.data : []);
      } catch (err) {
        console.error("Failed to load activity filters", err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchPage = useCallback(async (reset = false) => {
    if (reset) {
      requestRef.current += 1;
      hasMoreRef.current = true;
      skipRef.current = 0;
    } else if (loadingRef.current || !hasMoreRef.current) {
      return;
    }
    const requestId = requestRef.current;
    loadingRef.current = true;
    setLoading(true);
    setError("");
    const skip = reset ? 0 : skipRef.current;
    try {
      const params = new URLSearchParams({
        first: String(PAGE_SIZE),
        skip: String(skip),
      });
      if (schoolId !== "all") params.set("schoolId", schoolId);
      if (activityType !== "all") params.set("activityType", activityType);
      const res = await fetch(`/api/activities?${params}`, { cache: "no-store" });
      const json = await res.json();
      if (requestId !== requestRef.current) return;
      if (!json.success) throw new Error(json.message || "Failed to load activities");
      const incoming = Array.isArray(json.data) ? json.data : [];
      setItems((prev) => (reset ? incoming : [...prev, ...incoming]));
      const more = Boolean(json.pageInfo?.hasNextPage);
      hasMoreRef.current = more;
      setHasMore(more);
      skipRef.current = skip + PAGE_SIZE;
    } catch (err) {
      if (requestId !== requestRef.current) return;
      console.error(err);
      setError(err.message || "Failed to load activities");
      hasMoreRef.current = false;
      setHasMore(false);
    } finally {
      if (requestId === requestRef.current) {
        loadingRef.current = false;
        setLoading(false);
      }
    }
  }, [schoolId, activityType]);

  useEffect(() => {
    skipRef.current = 0;
    hasMoreRef.current = true;
    setHasMore(true);
    setItems([]);
    fetchPage(true);
  }, [fetchPage]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) fetchPage(false);
      },
      { rootMargin: "240px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [fetchPage, items.length, hasMore]);

  const preferredOrder = useMemo(
    () => activityTypes.map((type) => type.activityName).filter(Boolean),
    [activityTypes]
  );
  const groups = useMemo(() => groupActivities(items, preferredOrder), [items, preferredOrder]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-[2000px] bg-white px-4 pb-20 pt-24 text-primary_color md:px-8 lg:px-12">
      <header className="mb-8 border-b border-primary_color/15 pb-6">
        <h1 className="heading_text">Project Track</h1>
      </header>

      <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wider text-primary_color/70">
          School
          <select
            value={schoolId}
            onChange={(event) => setSchoolId(event.target.value)}
            className="rounded-lg border border-primary_color/25 bg-white px-3 py-2 text-sm font-medium normal-case tracking-normal text-primary_color outline-none focus:border-primary_color"
          >
            <option value="all">All schools</option>
            {schools.map((school) => (
              <option key={school.id} value={school.id}>
                {school.schoolName} · {school.schoolYear}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wider text-primary_color/70">
          Activity type
          <select
            value={activityType}
            onChange={(event) => setActivityType(event.target.value)}
            className="rounded-lg border border-primary_color/25 bg-white px-3 py-2 text-sm font-medium normal-case tracking-normal text-primary_color outline-none focus:border-primary_color"
          >
            <option value="all">All types</option>
            {activityTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.activityName}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? <p className="mb-4 text-red-600">{error}</p> : null}

      <div className="space-y-14">
        {groups.map((group) => (
          <section key={group.type}>
            <h2 className="mb-6 text-3xl font-semibold">{group.label}</h2>
            <div className="space-y-8">
              {group.entries.map((entry) => (
                <div key={entry.id} className="border border-primary_color/15 p-4">
                  {entry.schoolName ? (
                    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                      {entry.schoolSlug ? (
                        <Link href={`/schools/${entry.schoolSlug}`} className="text-lg font-medium hover:opacity-70">
                          {entry.schoolName}
                        </Link>
                      ) : (
                        <p className="text-lg font-medium">{entry.schoolName}</p>
                      )}
                      {entry.schoolYear ? (
                        <span className="text-sm text-primary_color/60">{entry.schoolYear}</span>
                      ) : null}
                    </div>
                  ) : null}
                  <MediaTiles items={entry.gallery} />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div ref={sentinelRef} className="h-12" />
      {loading ? <p className="text-sm text-primary_color/70">Loading project tracks...</p> : null}
      {!loading && !error && !items.length ? (
        <p className="text-sm text-primary_color/70">No project tracks match these filters.</p>
      ) : null}
    </main>
  );
}
