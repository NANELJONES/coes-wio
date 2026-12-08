"use client";
import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";

const SECTION_LINKS = [
  { label: "Home", href: "/#home" },
  { label: "About", href: "/#about" },
  { label: "Schools", href: "/schools" },
  { label: "Project Tracks", href: "/activities" },
  { label: "Community Voices", href: "/community-voice" },
  { label: "Testimonials", href: "/testimonials" },
  { label: "Objectives", href: "/#objectives" },
  { label: "Partners", href: "/#partners" },
  { label: "Contact", href: "/#contact" },
];

const Nav = () => {
  const [open, setOpen] = useState(false);

  return (
    <nav className="fixed top-0 z-50 w-full border-b border-primary_color/15 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-4 md:px-8">
        <Link href="/#home" className="flex items-center">
          <Image
            src="/logo.png"
            alt="COES-WIO"
            width={180}
            height={48}
            className="h-10 w-auto object-contain"
            priority
          />
        </Link>

        <ul className="hidden items-center gap-5 xl:flex">
          {SECTION_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="text-sm font-medium text-primary_color transition-opacity hover:opacity-70"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <button
          type="button"
          className="rounded-md border border-primary_color px-3 py-1 text-sm text-primary_color xl:hidden"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <div className="border-t border-primary_color/15 bg-white px-4 py-3 md:px-8 xl:hidden">
          <ul className="flex flex-col gap-3">
            {SECTION_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="block text-base text-primary_color"
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </nav>
  );
};

export default Nav;
