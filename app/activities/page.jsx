"use client";
import React, { useEffect, useMemo, useState } from "react";
import ActivityTypeCard from "@/app/components/ActivityTypeCard";

export default function ActivitiesPage() {
  const [activityTypes, setActivityTypes] = useState([]);
  const [selectedType, setSelectedType] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/activity-types", { cache: "no-store" });
        const json = await res.json();
        if (cancelled) return;
        if (!json.success) throw new Error(json.message || "Failed to load project tracks");
        setActivityTypes(Array.isArray(json.data) ? json.data : []);
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setError(err.message || "Failed to load project tracks");
        setActivityTypes([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleTypes = useMemo(() => {
    if (selectedType === "all") return activityTypes;
    return activityTypes.filter((type) => type.id === selectedType);
  }, [activityTypes, selectedType]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-[2000px] bg-white px-4 pb-20 pt-24 text-primary_color md:px-8 lg:px-12">
      <header className="mb-6 border-b border-primary_color/15 pb-6">
        <h1 className="heading_text">Project Tracks</h1>
        <p className="mt-3 max-w-2xl text-sm text-primary_color/80">
          Explore Our Project Tracks to see the activities of group members during the summer schools
        </p>
      </header>

      <div className="mb-6">
        <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wider text-primary_color/70">
          Activity type
          <select
            value={selectedType}
            onChange={(event) => setSelectedType(event.target.value)}
            className="rounded-lg border border-primary_color/25 bg-white px-3 py-2 text-sm font-medium normal-case tracking-normal text-primary_color outline-none focus:border-primary_color min-w-[16rem]"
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibleTypes.map((activity) => (
          <ActivityTypeCard key={activity.id} activity={activity} />
        ))}
      </div>

      {loading ? <p className="mt-6 text-sm text-primary_color/70">Loading project tracks...</p> : null}
      {!loading && !error && !visibleTypes.length ? (
        <p className="mt-6 text-sm text-primary_color/70">No project tracks match these filters.</p>
      ) : null}
    </main>
  );
}
