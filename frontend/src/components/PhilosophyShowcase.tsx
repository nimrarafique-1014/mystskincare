"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export function PhilosophyShowcase() {
  const [inView, setInView] = useState(false);
  const [runId, setRunId] = useState(0);
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const wasIntersectingRef = useRef(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const intersecting = entry.isIntersecting;
        if (intersecting && !wasIntersectingRef.current) {
          setInView(true);
          setRunId((n) => n + 1);
        } else if (!intersecting && wasIntersectingRef.current) {
          setInView(false);
        }
        wasIntersectingRef.current = intersecting;
      },
      { threshold: 0.18 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="sp" ref={sectionRef}>
      <div className="v">
        <div
          key={runId}
          className={inView ? "sp-stage play" : "sp-stage"}
          aria-label="MYST three-step skincare animation"
        >
          <svg
            className="sp-rings"
            viewBox="0 0 400 400"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="200"
              cy="200"
              r="138"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="16"
              strokeDasharray="240 42 120 34"
              strokeLinecap="round"
            />
            <circle
              cx="200"
              cy="200"
              r="108"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="10"
              strokeDasharray="170 46 95 40"
              strokeLinecap="round"
            />
            <circle
              cx="200"
              cy="200"
              r="164"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="4"
              strokeDasharray="90 36"
            />
          </svg>

          <div className="sp-txt sp-b1">
            <small>Your skin&apos;s new best friend</small>
            <strong>JUST DROPPED!</strong>
          </div>

          <div className="sp-txt sp-b2">
            <strong>READY TO GLOW UP?</strong>
            <small>Say goodbye to dull, tired skin</small>
          </div>

          <div className="sp-txt sp-b3">
            <small>Cleanse · Treat · Moisturize</small>
            <strong>Three steps, one calm routine.</strong>
          </div>

          <div className="sp-bot sp-wash">
            <img
              src="/images/wash-cutout.png"
              alt="MYST Gentle Face Wash"
            />
          </div>

          <div className="sp-bot sp-serum">
            <img
              src="/images/serum-cutout.png"
              alt="MYST Vitamin C Serum"
            />
          </div>

          <div className="sp-bot sp-cream">
            <img
              src="/images/cream-cutout.png"
              alt="MYST Hydrating Moisturizer"
            />
          </div>
        </div>
      </div>

      <div className="t">
        <span className="eb">Our philosophy</span>
        <h2>Skincare that feels like self-care.</h2>
        <p>
          We believe skincare should be simple, honest and restorative. Each
          formula pairs concentrated botanical actives with an unhurried daily
          ritual.
        </p>
        <div>
          <Link className="btn o" href="/about">
            Discover More
          </Link>
        </div>
      </div>
    </div>
  );
}
