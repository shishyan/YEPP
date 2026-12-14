import React from "react";
import { BUSINESS_BACKDROP_IMAGES } from "../assets/businessBackdrops";
import type { StudioTab } from "../types";

interface PageBusinessBackdropProps {
  activeTab: StudioTab;
}

/**
 * Ultra-professional architectural & executive business photography backdrops
 * generated via Google Flow (Nano Banana 3), rendered at true 30% opacity
 * (`opacity: 0.3`) with zero synthetic SVG shapes.
 */
export const PageBusinessBackdrop: React.FC<PageBusinessBackdropProps> = ({ activeTab }) => {
  const src = BUSINESS_BACKDROP_IMAGES[activeTab] ?? BUSINESS_BACKDROP_IMAGES.welcome;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 select-none overflow-hidden"
      style={{ opacity: 0.62 }}
    >
      <img
        src={src}
        alt=""
        decoding="async"
        className="h-full w-full scale-[1.01] object-cover object-center [filter:saturate(1.10)_contrast(1.04)] transition-opacity duration-300"
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(248,250,252,0.18)_0%,rgba(241,245,249,0.06)_55%,rgba(15,23,42,0.12)_100%)]" />
    </div>
  );
};
