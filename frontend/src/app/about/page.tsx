import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Our Story",
  description:
    "MYST is a skincare brand built on a simple idea: skin looks its best when it is cared for gently and consistently.",
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    url: "/about",
    title: "Our Story · MYST Skin Care",
    description:
      "MYST is a skincare brand built on a simple idea: skin looks its best when it is cared for gently and consistently.",
  },
};

const PRODUCT_STANDARDS = [
  {
    label: "Organic",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path
          d="M16 26V14M16 14C16 9.5 19.5 6 25 6C25 11.5 21.5 15 16 14ZM16 17C16 13 12.5 10 7 10C7 14.5 10.5 18 16 17Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    label: "No SLS",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path
          d="M16 5.5C16 5.5 9.5 13 9.5 18.2C9.5 21.8 12.4 24.8 16 24.8C19.6 24.8 22.5 21.8 22.5 18.2C22.5 13 16 5.5 16 5.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8 24L24 8"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    label: "Cruelty Free",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path
          d="M16 25.5C16 25.5 8 20.4 8 14.5C8 11.8 10.1 9.8 12.7 9.8C14.2 9.8 15.4 10.6 16 11.7C16.6 10.6 17.8 9.8 19.3 9.8C21.9 9.8 24 11.8 24 14.5C24 20.4 16 25.5 16 25.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="11" cy="7" r="1.2" fill="currentColor" />
        <circle cx="16" cy="5.8" r="1.2" fill="currentColor" />
        <circle cx="21" cy="7" r="1.2" fill="currentColor" />
      </svg>
    ),
  },
  {
    label: "Sulfate Free",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="3" stroke="currentColor" strokeWidth="1.5" />
        <ellipse
          cx="16"
          cy="16"
          rx="10"
          ry="4.4"
          transform="rotate(45 16 16)"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <ellipse
          cx="16"
          cy="16"
          rx="10"
          ry="4.4"
          transform="rotate(-45 16 16)"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      </svg>
    ),
  },
  {
    label: "Lab Tested",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path
          d="M13 6H19M14 6V12.5L9.2 21.8C8.6 23 9.5 24.5 10.9 24.5H21.1C22.5 24.5 23.4 23 22.8 21.8L18 12.5V6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 19H21"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    label: "No Silicone",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path
          d="M16 5.5L23.5 10V22L16 26.5L8.5 22V10L16 5.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 10L23.5 22"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    label: "No Alcohol",
    icon: (
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="9.5" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M16 11C16 11 12.8 14.8 12.8 17.4C12.8 19.2 14.2 20.6 16 20.6C17.8 20.6 19.2 19.2 19.2 17.4C19.2 14.8 16 11 16 11Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 22.5L22.5 9.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="ab-hero">
        <div className="w">
          <div className="ab-top-grid">
            <div className="ab-note">
              <div className="ab-swatches" aria-hidden="true">
                <img src="/images/wash-detail.jpg" alt="" />
                <img src="/images/cream-detail.jpg" alt="" />
              </div>
              <span>Botanical actives · Gentle care</span>
            </div>

            <div className="ab-head">
              <span className="eb">Our story</span>
              <h1>
                Mindful care, <em>every</em> day.
              </h1>
              <p>
                Pure botanical essentials formulated to care for your skin
                gently and consistently—without clutter.
              </p>
              <Link className="btn ab-cta-btn" href="/shop">
                Shop Now
              </Link>
            </div>

            <div className="ab-note">
              <div className="ab-swatches" aria-hidden="true">
                <img src="/images/serum-detail.jpg" alt="" />
              </div>
              <span>Combination, oily &amp; dry skin</span>
            </div>
          </div>

          <div className="ab-collage">
            <figure className="ab-c l">
              <img
                src="/images/cream-detail.jpg"
                alt="Botanical moisturizer cream texture"
              />
            </figure>
            <figure className="ab-c m">
              <img
                src="/images/face.jpg"
                alt="Daily serum application on radiant skin"
              />
            </figure>
            <figure className="ab-c r">
              <img
                src="/images/cream.jpg"
                alt="MYST Skin Care botanical collection"
              />
            </figure>
          </div>
        </div>
      </section>

      <section className="ab-story">
        <div className="w ab-split">
          <div className="ab-media-wrap">
            <div className="ab-media">
              <img
                src="/images/body.jpg"
                alt="MYST botanical skincare ritual on travertine stone"
              />
            </div>
          </div>

          <div className="ab-copy">
            <span className="eb">Who we are</span>
            <h2>Beauty in simplicity.</h2>
            <p>
              MYST is a skincare brand built on a simple idea: skin looks its
              best when it is cared for gently and consistently. Our products
              use carefully selected botanical ingredients and fit easily into
              everyday life.
            </p>
            <p>
              Instead of overwhelming routines, each formula focuses on what
              skin genuinely needs—a soft cleanse, antioxidant radiance, and
              lasting barrier hydration crafted with quiet restraint.
            </p>

            <div className="ab-facts">
              <div>
                <b>Botanical Actives</b>
                <span>Aloe, chamomile, squalane &amp; vitamin C</span>
              </div>
              <div>
                <b>Everyday Balance</b>
                <span>Thoughtful care across morning and night</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="ab-standards">
        <div className="w">
          <div className="hd">
            <span className="eb">Clean formulation</span>
            <h2>What’s in our product</h2>
            <p>
              Our formulas are pure, balanced, and crafted without harsh
              fillers—everything your skin needs, nothing it doesn’t.
            </p>
          </div>

          <div className="ab-badges">
            {PRODUCT_STANDARDS.map((item) => (
              <div key={item.label} className="ab-badge">
                <div className="ab-bicon">{item.icon}</div>
                <span>{item.label}</span>
              </div>
            ))}
          </div>

          <p style={{ textAlign: "center", marginTop: 42 }}>
            <Link className="btn o" href="/shop">
              Shop the Collection
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
