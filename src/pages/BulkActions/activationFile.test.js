import * as XLSX from "xlsx";
import {
  MAX_FILE_EMAILS,
  SEND_GROUP,
  extractEmails,
  emailsFromFile,
  groups,
  previewParts,
  resultParts,
  reportCsv,
  listProblem,
} from "./activationFile";

describe("extractEmails", () => {
  test("finds emails in any column of a CSV, in order, with headers and other text ignored", () => {
    const csv = 'Name,Email,Phone\nAnn Lee,ann@client.test,555\n"Bob, Jr",BOB@Client.Test,\n,,\nCarol,"carol@client.test",1';
    expect(extractEmails(csv)).toEqual(["ann@client.test", "BOB@Client.Test", "carol@client.test"]);
  });
  test("works on a pasted list separated by new lines, commas, semicolons or spaces", () => {
    expect(extractEmails("a@x.test\nb@x.test, c@x.test; d@x.test e@x.test")).toEqual([
      "a@x.test", "b@x.test", "c@x.test", "d@x.test", "e@x.test",
    ]);
  });
  test("keeps duplicates (the server counts them) and copes with empty input", () => {
    expect(extractEmails("a@x.test a@x.test")).toEqual(["a@x.test", "a@x.test"]);
    expect(extractEmails("")).toEqual([]);
    expect(extractEmails(undefined)).toEqual([]);
  });
  test("strips the mailto: and angle brackets from 'Name <email>' forms", () => {
    expect(extractEmails("Ann <ann@x.test>, mailto:bob@x.test")).toEqual(["ann@x.test", "bob@x.test"]);
  });
});

describe("emailsFromFile", () => {
  const fileOf = (content, name, type) => {
    const f = new Blob([content], { type });
    f.name = name;
    return f;
  };

  test("reads a CSV / text file", async () => {
    const f = fileOf("email\nann@x.test\nbob@x.test\n", "list.csv", "text/csv");
    expect(await emailsFromFile(f)).toEqual(["ann@x.test", "bob@x.test"]);
  });

  test("reads every sheet of an Excel file", async () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["Name", "Email"], ["Ann", "ann@x.test"]]), "One");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["bob@x.test"]]), "Two");
    const data = XLSX.write(wb, { type: "array", bookType: "xlsx" });
    const f = fileOf(data, "list.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    expect(await emailsFromFile(f)).toEqual(["ann@x.test", "bob@x.test"]);
  });
});

describe("listProblem", () => {
  test("none found / too many / fine", () => {
    expect(listProblem([])).toMatch(/No email addresses found/);
    expect(MAX_FILE_EMAILS).toBe(200);
    expect(listProblem(Array(201).fill("a@x.test"))).toMatch(/at most 200/);
    expect(listProblem(["a@x.test"])).toBeNull();
  });
});

test("groups splits the list into sends of 15", () => {
  expect(SEND_GROUP).toBe(15);
  const g = groups(Array.from({ length: 32 }, (_, i) => i), SEND_GROUP);
  expect(g.map((x) => x.length)).toEqual([15, 15, 2]);
});

test("previewParts and resultParts list only non-zero counts", () => {
  expect(previewParts({ ready: 5, alreadyActivated: 2, notFound: 1, multiple: 0, invalid: 0, duplicates: 1, noAccounts: 0 })).toEqual([
    "Ready to send 5", "Already activated 2", "Not found 1", "Duplicates 1",
  ]);
  expect(resultParts([{ outcome: "sent" }, { outcome: "sent" }, { outcome: "failed" }, { outcome: "not_found" }])).toEqual([
    "Sent 2", "Failed 1", "Not found 1",
  ]);
});

test("reportCsv quotes values and neutralises spreadsheet formulas", () => {
  const csv = reportCsv([
    { email: "a@x.test", contactName: 'Ann "A" Lee', outcome: "sent", accounts: ["Acme", "Beta"] },
    { email: "b@x.test", contactName: "=HYPERLINK(1)", outcome: "not_found", reason: "No contact in your firm has this email." },
  ]);
  const lines = csv.trim().split("\n");
  expect(lines[0]).toBe("Email,Contact,Result,Accounts,Details");
  expect(lines[1]).toBe('"a@x.test","Ann ""A"" Lee","Sent","Acme; Beta",""');
  expect(lines[2]).toContain("\"'=HYPERLINK(1)\"");
});
