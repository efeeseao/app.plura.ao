import { ImageResponse } from "next/og";

import { MARK_PATHS } from "@/components/brand/logo";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The app icon for iOS home screens: the mark in Soft Ivory on Midnight Blue. */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#17243A",
      }}
    >
      <svg width="116" height="116" viewBox="0 0 64 64">
        <path d={MARK_PATHS.first} fill="#F4F1EA" />
        <path d={MARK_PATHS.second} fill="#F4F1EA" />
        <path d={MARK_PATHS.link} fill="#B9E769" />
      </svg>
    </div>,
    size,
  );
}
