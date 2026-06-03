import type { ReactNode } from "react";

type BadgeColor = "indigo" | "green" | "amber" | "slate" | "red";

const COLOR_CLASSES: Record<BadgeColor, string> = {
  indigo: "bg-brand-100 text-brand-700",
  green: "bg-green-100 text-green-700",
  amber: "bg-amber-100 text-amber-700",
  slate: "bg-slate-100 text-slate-700",
  red: "bg-red-100 text-red-700",
};

/** Kleiner farbiger Status-/Kategorie-Marker. */
export function Badge({
  children,
  color = "slate",
}: {
  children: ReactNode;
  color?: BadgeColor;
}) {
  return <span className={`badge ${COLOR_CLASSES[color]}`}>{children}</span>;
}
