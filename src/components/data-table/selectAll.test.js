// PMS-108 (v1.95.0): "Select all" across pages, opt-in (selectAllPages).
// QA: there was no Select All - the header checkbox has no visible label and
// ticks only the page on screen (10 rows on Teams & Plans).
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { DataTable } from "./data-table";

const rows = Array.from({ length: 25 }, (_, i) => ({ id: `r${i + 1}`, name: `Member ${i + 1}` }));
const columns = [{ accessorKey: "name", header: "Name" }];

const setup = (props = {}) => {
  const onRowSelectionChange = jest.fn();
  render(
    <DataTable
      columns={columns}
      data={rows}
      getRowId={(r) => r.id}
      pageSize={10}
      onRowSelectionChange={onRowSelectionChange}
      {...props}
    />
  );
  const lastSelection = () => {
    const calls = onRowSelectionChange.mock.calls;
    const sel = calls.length ? calls[calls.length - 1][0] : {};
    return Object.keys(sel).filter((k) => sel[k]);
  };
  return { lastSelection };
};

beforeEach(() => localStorage.clear());

describe("selectAllPages", () => {
  it("shows a visible Select all button for every row, before anything is ticked", () => {
    const { lastSelection } = setup({ selectAllPages: true });
    fireEvent.click(screen.getByRole("button", { name: "Select all 25" }));
    expect(lastSelection()).toHaveLength(25);
    expect(screen.getByText("All 25 rows selected")).toBeInTheDocument();
  });

  it("after ticking the page, offers the rest of the rows", () => {
    const { lastSelection } = setup({ selectAllPages: true });
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    expect(lastSelection()).toHaveLength(10);
    expect(screen.getByText("10 rows selected")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Select all 25" }));
    expect(lastSelection()).toHaveLength(25);
  });

  it("Clear unticks everything, on every page", () => {
    const { lastSelection } = setup({ selectAllPages: true });
    fireEvent.click(screen.getByRole("button", { name: "Select all 25" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(lastSelection()).toHaveLength(0);
  });

  it("selects only the rows the search leaves", () => {
    const { lastSelection } = setup({ selectAllPages: true, globalFilter: "Member 1" });
    // Member 1, 10-19 = 11 rows
    fireEvent.click(screen.getByRole("button", { name: "Select all 11" }));
    expect(lastSelection().sort()).toEqual(
      ["r1", "r10", "r11", "r12", "r13", "r14", "r15", "r16", "r17", "r18", "r19"].sort()
    );
  });
});

describe("without selectAllPages (every other table)", () => {
  it("is unchanged: no Select all button, header ticks only the page", () => {
    const { lastSelection } = setup();
    expect(screen.queryByRole("button", { name: /Select all/ })).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all on this page" }));
    expect(lastSelection()).toHaveLength(10);
    expect(screen.queryByRole("button", { name: /Select all/ })).toBeNull();
  });
});

describe("Teams & Plans tabs turn it on", () => {
  const fs = require("fs");
  const path = require("path");
  it.each(["ActiveTeammembers.js", "Deactivatemember.js", "ActiveGroups.js"])("%s", (f) => {
    const src = fs.readFileSync(path.join(__dirname, "../../pages/Teammembers", f), "utf8");
    const live = src.split(/\r?\n/).filter((l) => !l.trim().startsWith("//")).join("\n");
    expect(live).toMatch(/<DataTable[\s\S]*?selectAllPages[\s\S]*?\/>/);
  });
});
