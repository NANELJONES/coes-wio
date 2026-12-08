"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

const PAGE_SIZE = 10;

function isVideo(file) {
  const mime = file?.mimeType || "";
  const url = file?.url || "";
  return mime.startsWith("video/") || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);
}

export default function CommunityVoicePage() {
  const [images, setImages] = useState([]);
  const seenIdsRef = useRef(new Set());
  const seenUrlsRef = useRef(new Set());
  const skipRef = useRef(0);
  const loadingRef = useRef(false);
  const hasMoreRef = useRef(true);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const sentinelRef = useRef(null);

  const fetchVoices = useCallback(async () => {
    if (loadingRef.current || !hasMoreRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    const skip = skipRef.current;
    try {
      const res = await fetch(`/api/community-voices?first=${PAGE_SIZE}&skip=${skip}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Failed to fetch community voices");

      const incoming = Array.isArray(json.data) ? json.data : [];
      const batch = [];
      for (const node of incoming) {
        if (!node?.id || seenIdsRef.current.has(node.id)) continue;
        seenIdsRef.current.add(node.id);
        const files = Array.isArray(node.voice) ? node.voice : [];
        files.forEach((file, index) => {
          const url = file?.url;
          if (!url || seenUrlsRef.current.has(url)) return;
          seenUrlsRef.current.add(url);
          batch.push({ url, key: `${node.id}-${index}`, mimeType: file?.mimeType || "" });
        });
      }
      if (batch.length) setImages((prev) => [...prev, ...batch]);
      const more = Boolean(json.pageInfo?.hasNextPage);
      hasMoreRef.current = more;
      setHasMore(more);
      skipRef.current = skip + PAGE_SIZE;
    } catch (error) {
      console.error("Failed to fetch community voices", error);
      hasMoreRef.current = false;
      setHasMore(false);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVoices();
  }, [fetchVoices]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) fetchVoices();
      },
      { rootMargin: "240px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [fetchVoices, images.length, hasMore]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-[2000px] bg-white px-4 pb-20 pt-24 text-primary_color md:px-8 lg:px-12">
      <header className="mb-8 border-b border-primary_color/15 pb-6">
        <h1 className="heading_text">community voices</h1>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {images.map((item) => (
          <a
            key={item.key}
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="block overflow-hidden border border-primary_color/10"
          >
            {isVideo(item) ? (
              <video src={item.url} controls playsInline className="h-auto w-full bg-black" />
            ) : (
              <Image
                src={item.url}
                alt="Community voice"
                width={1200}
                height={800}
                sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="h-auto w-full object-cover"
              />
            )}
          </a>
        ))}
      </div>

      <div ref={sentinelRef} className="h-16" />
      {loading ? <p className="mt-4 text-sm text-primary_color/70">Loading more...</p> : null}
      {!loading && !hasMore && images.length > 0 ? (
        <p className="mt-4 text-sm text-primary_color/50">No more voices.</p>
      ) : null}
      {!loading && !hasMore && images.length === 0 ? (
        <p className="text-sm text-primary_color/70">No community voices yet.</p>
      ) : null}
    </main>
  );
}
