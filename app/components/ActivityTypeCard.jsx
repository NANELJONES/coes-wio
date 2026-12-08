"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import { RichText } from "@graphcms/rich-text-react-renderer";
import { HiX } from "react-icons/hi";
import MediaTiles from "./MediaTiles";

function truncateText(value, max = 40) {
  const text = String(value || "").trim();
  if (!text) return "";
  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}

function linkLabel(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.includes("youtu")) return "YouTube";
    if (host.includes("instagram")) return "Instagram";
    if (host.includes("arcgis") || host.includes("storymaps")) return "StoryMap";
    if (host.includes("drive.google") || host.includes("docs.google")) return "Drive";
    return host;
  } catch {
    return "Link";
  }
}

const overlayType = {
  h1: { fontSize: "1.75rem", lineHeight: 1.25, margin: "1.25rem 0 0.75rem", color: "var(--primary_color)" },
  h2: { fontSize: "1.5rem", lineHeight: 1.3, margin: "1.15rem 0 0.65rem", color: "var(--primary_color)" },
  h3: { fontSize: "1.3rem", lineHeight: 1.35, margin: "1rem 0 0.55rem", color: "var(--primary_color)" },
  h4: { fontSize: "1.15rem", lineHeight: 1.4, margin: "0.9rem 0 0.5rem", color: "var(--primary_color)" },
  h5: { fontSize: "1.05rem", lineHeight: 1.45, margin: "0.8rem 0 0.45rem", color: "var(--primary_color)" },
  h6: { fontSize: "0.95rem", lineHeight: 1.5, margin: "0.7rem 0 0.4rem", color: "var(--primary_color)" },
  body: { fontSize: "0.875rem", lineHeight: 1.7, color: "rgba(16, 63, 86, 0.85)" },
};

const overlayRenderers = {
  p: ({ children }) => <p className="mb-4" style={overlayType.body}>{children}</p>,
  bold: ({ children }) => (
    <strong className="font-semibold" style={{ color: "var(--primary_color)" }}>{children}</strong>
  ),
  italic: ({ children }) => (
    <em className="italic" style={{ color: "rgba(16, 63, 86, 0.75)" }}>
      {children}
    </em>
  ),
  ul: ({ children }) => (
    <ul className="mb-4 list-disc space-y-1 pl-5" style={overlayType.body}>{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-4 list-decimal space-y-1 pl-5" style={overlayType.body}>{children}</ol>
  ),
  li: ({ children }) => <li className="leading-relaxed" style={overlayType.body}>{children}</li>,
  h1: ({ children }) => <h1 style={overlayType.h1}>{children}</h1>,
  h2: ({ children }) => <h2 style={overlayType.h2}>{children}</h2>,
  h3: ({ children }) => <h3 style={overlayType.h3}>{children}</h3>,
  h4: ({ children }) => <h4 style={overlayType.h4}>{children}</h4>,
  h5: ({ children }) => <h5 style={overlayType.h5}>{children}</h5>,
  h6: ({ children }) => <h6 style={overlayType.h6}>{children}</h6>,
  blockquote: ({ children }) => (
    <blockquote
      className="my-4 border-l-4 border-primary_color/40 pl-4 italic"
      style={{ ...overlayType.body, color: "rgba(16, 63, 86, 0.75)" }}
    >
      {children}
    </blockquote>
  ),
  a: ({ children, href, openInNewTab }) => (
    <a
      href={href}
      target={openInNewTab ? "_blank" : "_self"}
      rel={openInNewTab ? "noopener noreferrer" : undefined}
      className="font-semibold text-primary_color underline underline-offset-2"
    >
      {children}
    </a>
  ),
  img: (props) => {
    const src = props?.src || props?.url;
    if (!src) return null;
    return (
      <figure className="my-5 block w-full">
        <img
          src={src}
          alt={props?.altText || props?.title || props?.alt || "Activity image"}
          className="block h-auto w-full object-contain"
          loading="lazy"
        />
      </figure>
    );
  },
  Asset: {
    image: (props) => {
      const src = props?.url || props?.src;
      if (!src) return null;
      return (
        <figure className="my-5 block w-full">
          <img
            src={src}
            alt={props?.altText || props?.title || props?.alt || "Activity image"}
            className="block h-auto w-full object-contain"
            loading="lazy"
          />
        </figure>
      );
    },
  },
};

const ActivityTypeCard = ({ activity }) => {
  const [open, setOpen] = useState(false);
  if (!activity) return null;

  const cover = activity.gallery?.[0];
  const excerpt = truncateText(activity.description, 40);
  const hasDetailed = Boolean(activity.detailedDescription);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openCard = () => setOpen(true);

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={openCard}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openCard();
          }
        }}
        className="group w-full cursor-pointer overflow-hidden border border-primary_color/20 bg-white text-left transition-colors hover:border-primary_color/40"
        style={{ borderRadius: 0 }}
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-primary_color/5">
          {cover?.url ? (
            <Image
              src={cover.url}
              alt={activity.activityName || "Project track"}
              fill
              sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-xs text-primary_color/40">
              No image
            </div>
          )}
        </div>
        <div className="p-3 text-left">
          <p
            className="mb-1 font-medium leading-snug text-primary_color"
            style={{ fontSize: "1.05rem", lineHeight: 1.35 }}
          >
            {activity.activityName}
          </p>
          {excerpt ? (
            <p className="leading-relaxed text-primary_color/65" style={{ fontSize: "0.8em" }}>
              {excerpt}
            </p>
          ) : (
            <p className="text-primary_color/40" style={{ fontSize: "0.8em" }}>
              View details
            </p>
          )}
        </div>
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-[90] bg-black/55 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={activity.activityName || "Project track details"}
        >
          <div
            className="absolute inset-x-0 bottom-0 top-0 mx-auto max-w-4xl overflow-y-auto border border-primary_color/15 bg-white md:inset-4 md:top-6 md:bottom-6"
            onClick={(event) => event.stopPropagation()}
            style={{ borderRadius: 0 }}
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-primary_color/10 bg-white/95 px-4 py-4 backdrop-blur md:px-6">
              <h2 className="pr-4 text-lg font-semibold leading-snug text-primary_color md:text-xl">
                {activity.activityName}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close details"
                className="gallery-lightbox-close !static !inset-auto shrink-0"
              >
                <span className="flex h-10 w-10 items-center justify-center border border-primary_color/40 text-primary_color">
                  <HiX className="h-5 w-5" />
                </span>
              </button>
            </div>

            <div className="space-y-6 px-4 py-5 md:px-6 md:py-6">
              {hasDetailed ? (
                <div className="activity-rich-text">
                  <RichText content={activity.detailedDescription} renderers={overlayRenderers} />
                </div>
              ) : activity.description ? (
                <p className="text-sm leading-relaxed text-primary_color/85 md:text-base">
                  {activity.description}
                </p>
              ) : null}

              {activity.gallery?.length ? (
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-primary_color/50">
                    Gallery
                  </h3>
                  <MediaTiles items={activity.gallery} />
                </div>
              ) : null}

              {activity.link?.length ? (
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-primary_color/50">
                    Explore more
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {activity.link.map((url) => (
                      <a
                        key={url}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center border border-primary_color/25 px-2.5 py-1 text-xs text-primary_color hover:bg-primary_color/5"
                        style={{ borderRadius: 0 }}
                      >
                        {linkLabel(url)}
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
};

export default ActivityTypeCard;
