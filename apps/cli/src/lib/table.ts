import { padEnd, terminalColumns, truncate, visibleWidth } from "@/lib/terminal";

/** One table column. */
export interface TableColumn {
  /** Row field to read. */
  key: string;
  /** Header text. */
  label: string;
}

const GAP = "  ";

const cell = (value: unknown) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value).replace(/\s*\n\s*/g, " ");
};

// Truncate only on a TTY so piped output keeps full values.
const fit = (line: string) => (process.stdout.isTTY ? truncate(line, terminalColumns()) : line).trimEnd();

/** Render rows as padded columns, or "No results." when empty. */
export const renderTable = (columns: TableColumn[], rows: Record<string, unknown>[]) => {
  if (!rows.length) return "No results.";
  const cells = rows.map((row) => columns.map((column) => cell(row[column.key])));
  const widths = columns.map((column, index) =>
    Math.max(visibleWidth(column.label), ...cells.map((values) => visibleWidth(values[index] ?? ""))),
  );
  const line = (values: string[]) => fit(values.map((value, index) => padEnd(value, widths[index] ?? 0)).join(GAP));
  return [line(columns.map((column) => column.label)), ...cells.map(line)].join("\n");
};

/** Render a record as `key: value` lines. */
export const renderDetail = (record: Record<string, unknown>) =>
  Object.entries(record)
    .map(([key, value]) => `${key}: ${cell(value)}`)
    .join("\n");
