import React from "react";
import type { StudioTab } from "../types";

interface PageBusinessBackdropProps {
  activeTab?: StudioTab;
}

export const PageBusinessBackdrop: React.FC<PageBusinessBackdropProps> = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 select-none overflow-hidden bg-[#fafafa]"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_75%_at_50%_0%,rgba(255,255,255,0.65),rgba(250,250,250,0.40)_55%,rgba(226,232,240,0.28)_100%)]" />
    </div>
  );
};
