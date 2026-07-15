"use client";

import type { ReactNode } from "react";
import { DatabaseIcon } from "@phosphor-icons/react";

export const compactNumber = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
export const decimal = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
export const percent = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });

export function shortDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(value));
}

export function timelineDate(value: string): string {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(value));
}

export function statusLabel(value: string): string {
  return value.replaceAll("_", " ").toLowerCase();
}

export function HeroMetric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <div className="hero-metric"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>;
}

export function Delta({ value, suffix = "" }: { value: number; suffix?: string }) {
  const className = value > 0 ? "delta positive" : value < 0 ? "delta negative" : "delta neutral";
  return <span className={className}>{value > 0 ? "+" : ""}{decimal.format(value)}{suffix}</span>;
}

export function PanelHeading({ title, description, icon }: { title: string; description: string; icon?: ReactNode }) {
  return <div className="panel-heading"><div><h2>{title}</h2><p>{description}</p></div>{icon}</div>;
}

export function ChartTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip">
    {label ? <strong>{label}</strong> : null}
    {payload.map((item) => <span key={item.name}><i style={{ backgroundColor: item.color }} />{item.name}: {decimal.format(item.value)}</span>)}
  </div>;
}

export function LoadingView({ label }: { label: string }) {
  return <div className="inline-loading" role="status"><span className="loading-dot" />{label}</div>;
}

export function ErrorNotice({ message }: { message: string }) {
  return <div className="inline-error" role="alert">{message}</div>;
}

export function DataFooter({ commit }: { commit: string }) {
  return <div className="data-footnote"><DatabaseIcon size={16} weight="duotone" /><span>Source commit <strong>{commit.slice(0, 12)}</strong></span></div>;
}
