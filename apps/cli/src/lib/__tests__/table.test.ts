import { expect, test } from "bun:test";
import { renderDetail, renderTable } from "../table";

test("pads columns to the widest value", () => {
  const output = renderTable(
    [
      { key: "id", label: "ID" },
      { key: "name", label: "Name" },
    ],
    [
      { id: "a1", name: "Alpha" },
      { id: "b22", name: null },
    ],
  );
  expect(output).toBe(["ID   Name", "a1   Alpha", "b22"].join("\n"));
});

test("prints No results. for empty rows", () => {
  expect(renderTable([{ key: "id", label: "ID" }], [])).toBe("No results.");
});

test("renders detail lines", () => {
  expect(renderDetail({ id: "a1", enabled: true, tags: ["x"] })).toBe(
    ["id: a1", "enabled: true", 'tags: ["x"]'].join("\n"),
  );
});
