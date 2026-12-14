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
      style={{ opacity: 0.3 }}
    >
      <img
        src={src}
        alt=""
        decoding="async"
        className="h-full w-full scale-[1.01] object-cover object-center transition-opacity duration-300"
      />
    </div>
  );
};
