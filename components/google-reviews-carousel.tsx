"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { prefixInternalHref, translateUiLabel, type SiteLocale } from "@/lib/i18n-shared";
import "./google-reviews.css";

export interface CarouselReviewItem {
  id: string;
  author: string;
  rating: number;
  content: string;
  country?: string;
  trip?: string;
  vehicle?: string;
}

interface GoogleReviewsCarouselProps {
  reviews: CarouselReviewItem[];
  googleRating: number;
  totalReviews: number;
  googleMapsUrl: string;
  isReviewsPage?: boolean;
  lang?: SiteLocale;
}

const AVATAR_COLORS = [
  "#1a73e8",
  "#0f9d58",
  "#e37400",
  "#9334e6",
  "#d93025",
  "#00897b",
];

function GoogleLogoSvg({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      style={{ flexShrink: 0, display: "block" }}
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9.1 3.2l6.8-6.8C35.8 2.2 30.2 0 24 0 14.7 0 6.7 5.4 2.9 13.3l7.9 6.1C12.6 13.1 17.9 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8C43.5 37.5 46.5 31.4 46.5 24.5z"
      />
      <path
        fill="#FBBC05"
        d="M10.8 28.6A14.4 14.4 0 0 1 9.5 24c0-1.6.3-3.2.8-4.6l-7.9-6.1A23.9 23.9 0 0 0 0 24c0 3.9.9 7.5 2.5 10.8l8.3-6.2z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.2 0 11.4-2 15.2-5.5l-7.5-5.8c-2 1.4-4.6 2.2-7.7 2.2-6.1 0-11.3-3.6-13.2-9l-8.3 6.2C6.7 42.6 14.7 48 24 48z"
      />
    </svg>
  );
}

function VerifiedBadgeSvg() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="12" cy="12" r="10" fill="#1a73e8" />
      <path
        d="M9.5 15.3L6.4 12.2l1.4-1.4 1.7 1.7 4.7-4.7 1.4 1.4-6.1 6.1z"
        fill="#ffffff"
      />
    </svg>
  );
}

function GoogleGoldStars({ count, size = 17, label }: { count: number; size?: number; label?: string }) {
  return (
    <div className="gr-stars-svg-row" aria-label={label || `${count} out of 5 stars`}>
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#FBBC04"
            d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
          />
        </svg>
      ))}
    </div>
  );
}

export function GoogleReviewsCarousel({
  reviews,
  googleRating,
  totalReviews,
  googleMapsUrl,
  isReviewsPage = false,
  lang = "en",
}: GoogleReviewsCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingTargetRef = useRef<number | null>(null);
  const settledIndexRef = useRef<number>(0);
  const userInteractedRef = useRef<boolean>(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [liveStatus, setLiveStatus] = useState("");
  const [isPaused, setIsPaused] = useState(false);
  const [isHoveredOrFocused, setIsHoveredOrFocused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const total = reviews.length;
  const ratingLabel = Number.isFinite(googleRating) && googleRating > 0 ? googleRating.toFixed(1) : "5.0";

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const getNearestSlideIndex = useCallback((): number => {
    const track = trackRef.current;
    if (!track) return 0;
    const slides = Array.from(track.children) as HTMLElement[];
    if (slides.length === 0) return 0;
    const trackLeft = track.scrollLeft;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < slides.length; i++) {
      const dist = Math.abs(slides[i].offsetLeft - trackLeft);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  }, []);

  const getVisibleStep = useCallback((): number => {
    const track = trackRef.current;
    if (!track) return 1;
    const first = track.children[0] as HTMLElement | undefined;
    if (!first || first.offsetWidth <= 0) return 1;
    return Math.max(1, Math.round(track.clientWidth / first.offsetWidth));
  }, []);

  const scrollToSlide = useCallback(
    (targetIdx: number, announce = true) => {
      const track = trackRef.current;
      if (!track || total === 0) return;
      const wrapped = ((targetIdx % total) + total) % total;
      const slide = track.children[wrapped] as HTMLElement | undefined;
      if (!slide) return;
      if (announce) userInteractedRef.current = true;
      pendingTargetRef.current = wrapped;
      setActiveIndex(wrapped);
      track.scrollTo({
        left: slide.offsetLeft,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    },
    [prefersReducedMotion, total]
  );

  const handleStep = useCallback(
    (direction: -1 | 1) => {
      const baseIdx = pendingTargetRef.current ?? getNearestSlideIndex();
      const step = Math.min(getVisibleStep(), Math.max(1, total - 1));
      const maxStart = Math.max(0, total - step);
      let nextIdx: number;
      if (direction > 0 && baseIdx >= maxStart && total > step) {
        nextIdx = 0;
      } else if (direction < 0 && baseIdx <= 0 && total > step) {
        nextIdx = maxStart;
      } else {
        nextIdx = Math.max(0, Math.min(total - 1, baseIdx + direction));
      }
      scrollToSlide(nextIdx, true);
    },
    [getNearestSlideIndex, getVisibleStep, scrollToSlide, total]
  );

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const onSettle = () => {
      const current = getNearestSlideIndex();
      pendingTargetRef.current = null;
      setActiveIndex(current);
      if (userInteractedRef.current && current !== settledIndexRef.current) {
        settledIndexRef.current = current;
        setLiveStatus(`${translateUiLabel("Showing review", lang)} ${current + 1} ${translateUiLabel("of", lang)} ${total}`);
      }
    };

    const onScroll = () => {
      if (pendingTargetRef.current === null && rafRef.current === null) {
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          const idx = getNearestSlideIndex();
          setActiveIndex((prev) => (prev === idx ? prev : idx));
        });
      }
      if (!("onscrollend" in window)) {
        if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = setTimeout(onSettle, 140);
      }
    };

    const onPointerOrKey = () => {
      userInteractedRef.current = true;
    };

    track.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("pointerdown", onPointerOrKey, { passive: true });
    track.addEventListener("keydown", onPointerOrKey);
    if ("onscrollend" in window) {
      track.addEventListener("scrollend", onSettle);
    }

    return () => {
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("pointerdown", onPointerOrKey);
      track.removeEventListener("keydown", onPointerOrKey);
      if ("onscrollend" in window) {
        track.removeEventListener("scrollend", onSettle);
      }
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, [getNearestSlideIndex, total]);

  useEffect(() => {
    if (prefersReducedMotion || isPaused || isHoveredOrFocused || total <= 1) return;
    const timer = setInterval(() => {
      const track = trackRef.current;
      if (!track) return;
      const step = getVisibleStep();
      const maxStart = Math.max(0, total - step);
      const current = getNearestSlideIndex();
      const next = current >= maxStart ? 0 : current + 1;
      const slide = track.children[next] as HTMLElement | undefined;
      if (!slide) return;
      setActiveIndex(next);
      track.scrollTo({ left: slide.offsetLeft, behavior: "smooth" });
    }, 5200);
    return () => clearInterval(timer);
  }, [getNearestSlideIndex, getVisibleStep, isHoveredOrFocused, isPaused, prefersReducedMotion, total]);

  const dotIndices = useMemo(() => {
    const maxDots = Math.min(total, 8);
    if (total <= maxDots) return reviews.map((_, i) => i);
    const step = (total - 1) / (maxDots - 1);
    return Array.from({ length: maxDots }, (_, i) => Math.round(i * step));
  }, [reviews, total]);

  const activeDotIndex = useMemo(() => {
    let closest = dotIndices[0] ?? 0;
    let bestDiff = Infinity;
    for (const idx of dotIndices) {
      const diff = Math.abs(idx - activeIndex);
      if (diff < bestDiff) {
        bestDiff = diff;
        closest = idx;
      }
    }
    return closest;
  }, [activeIndex, dotIndices]);

  if (total === 0) return null;

  return (
    <section
      className="gr-section"
      id="google-reviews"
      aria-roledescription="carousel"
      aria-label={translateUiLabel("Google Customer Reviews", lang)}
      onMouseEnter={() => setIsHoveredOrFocused(true)}
      onMouseLeave={() => setIsHoveredOrFocused(false)}
      onFocusCapture={() => setIsHoveredOrFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsHoveredOrFocused(false);
        }
      }}
    >
      <div className="wrap">
        <div className="gr-summary-bar">
          <div className="gr-brand-block">
            <div className="gr-title-wrap">
              <div className="gr-google-wordmark-row">
                <GoogleLogoSvg size={20} />
                <span className="gr-google-word">
                  <span style={{ color: "#4285F4" }}>G</span>
                  <span style={{ color: "#EA4335" }}>o</span>
                  <span style={{ color: "#FBBC05" }}>o</span>
                  <span style={{ color: "#4285F4" }}>g</span>
                  <span style={{ color: "#34A853" }}>l</span>
                  <span style={{ color: "#EA4335" }}>e</span>
                </span>
                <span>{translateUiLabel("Reviews", lang)}</span>
              </div>
              <h2>{translateUiLabel("What our customers say", lang)}</h2>
              <div className="gr-rating-inline">
                <span className="gr-score-num">{ratingLabel}</span>
                <GoogleGoldStars count={5} size={20} label={`5 ${translateUiLabel("out of 5 stars", lang)}`} />
                <span className="gr-rating-count">
                  {lang === "en"
                    ? `Based on ${totalReviews}+ Google reviews`
                    : translateUiLabel("Based on 100+ Google reviews", lang)}
                </span>
              </div>
            </div>
          </div>

          <div className="gr-bar-right">
            <div className="gr-controls">
              <button
                type="button"
                className="gr-ctrl-btn"
                aria-label={translateUiLabel("Previous review", lang)}
                onClick={() => handleStep(-1)}
              >
                <span aria-hidden="true">&#8592;</span>
              </button>
              <button
                type="button"
                className="gr-ctrl-btn"
                aria-label={translateUiLabel("Next review", lang)}
                onClick={() => handleStep(1)}
              >
                <span aria-hidden="true">&#8594;</span>
              </button>
              {!prefersReducedMotion && (
                <button
                  type="button"
                  className="gr-ctrl-btn gr-pause-btn"
                  onClick={() => setIsPaused((p) => !p)}
                >
                  {translateUiLabel(isPaused ? "Play" : "Pause", lang)}
                </button>
              )}
            </div>

            {isReviewsPage ? (
              <a
                className="gr-google-btn"
                href={googleMapsUrl || "https://search.google.com/local/reviews?placeid=ChIJN1Nh9ywHbUcREWzoYFhzXNA"}
                target="_blank"
                rel="noopener noreferrer"
              >
                {translateUiLabel("View on Google", lang)}
              </a>
            ) : (
              <a className="gr-google-btn" href={prefixInternalHref("/reviews/", lang)}>
                {translateUiLabel("Read All Reviews", lang)}
              </a>
            )}
          </div>
        </div>

        <div
          ref={trackRef}
          className="gr-track"
          tabIndex={0}
          role="group"
          aria-label={translateUiLabel("Customer review slides", lang)}
        >
          {reviews.map((rev, idx) => {
            const starsCount = Math.max(1, Math.min(5, Number(rev.rating || 5)));
            const initial = rev.author.trim().charAt(0).toUpperCase() || "T";
            const avatarBg = AVATAR_COLORS[idx % AVATAR_COLORS.length];
            const isTranslated = /\(translated\)/i.test(rev.author);
            const metaParts = [rev.country, rev.trip, rev.vehicle].filter(Boolean).join(" · ");
            return (
              <article
                key={rev.id}
                className="gr-card"
                role="group"
                aria-roledescription="slide"
                aria-label={`${idx + 1} ${translateUiLabel("of", lang)} ${total}`}
              >
                <div className="gr-card-top">
                  <div
                    className="gr-avatar"
                    style={{ backgroundColor: avatarBg }}
                    aria-hidden="true"
                  >
                    {initial}
                  </div>
                  <div className="gr-author-wrap">
                    <div className="gr-author-row">
                      <strong>{rev.author}</strong>
                      <VerifiedBadgeSvg />
                    </div>
                    <small>
                      {isTranslated
                        ? translateUiLabel("Translated by Google", lang)
                        : translateUiLabel("Verified Google Review", lang)}
                    </small>
                  </div>
                  <span className="gr-card-g-corner" title={translateUiLabel("Google Review", lang)}>
                    <GoogleLogoSvg size={20} />
                  </span>
                </div>

                <GoogleGoldStars count={starsCount} size={17} label={`${starsCount} ${translateUiLabel("out of 5 stars", lang)}`} />

                <p className="gr-quote">“{rev.content}”</p>

                <div className="gr-card-footer">
                  <span>{metaParts || translateUiLabel("TourlyTransfer Chauffeur Service", lang)}</span>
                  <span>Google</span>
                </div>
              </article>
            );
          })}
        </div>

        <p className="gr-sr-only" role="status" aria-live="polite">
          {liveStatus}
        </p>

        <div className="gr-footer-row">
          <nav className="gr-dots" aria-label={translateUiLabel("Choose a review slide", lang)}>
            {dotIndices.map((idx) => (
              <button
                key={idx}
                type="button"
                className="gr-dot"
                aria-label={`${translateUiLabel("Go to review", lang)} ${idx + 1}`}
                aria-current={activeDotIndex === idx ? "true" : undefined}
                onClick={() => scrollToSlide(idx, true)}
              />
            ))}
          </nav>

          <div className="gr-actions">
            {!isReviewsPage && (
              <a className="gr-google-btn" href={prefixInternalHref("/reviews/", lang)}>
                {translateUiLabel("Read All Reviews", lang)}
              </a>
            )}
            <a className="gr-outline-btn" href={prefixInternalHref("/booking/", lang)}>
              {translateUiLabel("Book your transfer", lang)}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
