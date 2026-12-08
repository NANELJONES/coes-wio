"use client";
import React, { useEffect, useState } from "react";
import ActivityTypeCard from "./ActivityTypeCard";

const SchoolActivities = ({ onAvailability }) => {
  const [activities, setActivities] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setActivities([]);
    onAvailability?.(false);

    const load = async () => {
      try {
        const res = await fetch("/api/activity-types", { cache: "no-store" });
        const json = await res.json();
        if (cancelled) return;
        if (!json.success) throw new Error(json.message || "Failed to load activities");
        setActivities(Array.isArray(json.data) ? json.data : []);
      } catch (error) {
        console.error("Failed to fetch school activities", error);
        if (!cancelled) setActivities([]);
      } finally {
        if (!cancelled) setReady(true);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
    // Site-level activity types are shared across schools (no school-year attribution).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    onAvailability?.(activities.length > 0);
  }, [ready, activities, onAvailability]);

  if (!ready || !activities.length) return null;

  return (
    <section id="activities">
      <h2 className="mb-2 text-lg font-semibold">Project Tracks</h2>
      <p className="mb-4 max-w-2xl text-sm text-primary_color/80">
        Explore Our Project Tracks to see the activities of group members during the summer schools
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {activities.map((activity) => (
          <ActivityTypeCard key={activity.id} activity={activity} />
        ))}
      </div>
    </section>
  );
};

export default SchoolActivities;
