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
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_18%_12%,rgba(255,255,255,0.95),transparent_65%),radial-gradient(ellipse_75%_55%_at_88%_85%,rgba(241,245,249,0.72),transparent_65%)]" />
    </div>
  );
};
