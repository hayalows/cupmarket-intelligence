import { NextResponse } from "next/server";
import { getDownloadRows, type DownloadDataset } from "@/lib/cupmarket";

const DATASETS = new Set<DownloadDataset>(["teams", "groups", "bracket", "matches", "predictions"]);

function csvCell(value: string | number | boolean | null): string {
  const text = value == null ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function toCsv(rows: Record<string, string | number | boolean | null>[]): string {
  if (!rows.length) return "";
  const columns = Object.keys(rows[0]);
  return [
    columns.map(csvCell).join(","),
    ...rows.map((row) => columns.map((column) => csvCell(row[column] ?? null)).join(",")),
  ].join("\n");
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const requested = searchParams.get("dataset") as DownloadDataset | null;
  const dataset = requested && DATASETS.has(requested) ? requested : "teams";
  const format = searchParams.get("format") === "json" ? "json" : "csv";
  const rows = await getDownloadRows(dataset);
  const body = format === "json" ? JSON.stringify(rows, null, 2) : toCsv(rows);
  return new NextResponse(body, {
    headers: {
      "Content-Type": format === "json" ? "application/json; charset=utf-8" : "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cupmarket-${dataset}.${format}"`,
    },
  });
}
