// v1.105.0 - dark-mode text visibility in the admin Proposals and Organizers
// screens. Source-level checks: these files carry commented-out copies of
// old code, so only live (uncommented) lines are inspected.
import fs from "fs";
import path from "path";

const read = (rel) => fs.readFileSync(path.join(__dirname, rel), "utf8");

// Drop `//` line comments and `{/* ... */}` / `/* ... */` blocks.
const liveCode = (src) =>
  src
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split(/\r?\n/)
    .filter((l) => !l.trim().startsWith("//"))
    .join("\n");

const PROPOSAL_ORGANIZER_FILES = [
  "AccountDashboard/Proposals/ProposalDialog.js",
  "AccountDashboard/Proposals/Steps/ServicesComponent.js",
  "AccountDashboard/Proposals/Steps/IntroductionStep.js",
  "AccountDashboard/Proposals/Steps/TermsStep.js",
  "AccountDashboard/Proposals/Steps/InvoiceComponent.js",
  "AccountDashboard/Proposals/Steps/PaymentStep.js",
  "AccountDashboard/Organizer/OrganizerDialog.js",
  "AccountDashboard/Organizer/OrganizerUpdate.js",
  "AccountDashboard/Organizer/AccountOrganizer.js",
  "Templates/ProposalTemp/Steps/ServicesComponent.js",
  "Templates/ProposalTemp/Steps/IntroductionStep.js",
  "Templates/ProposalTemp/Steps/TermsStep.js",
  "Templates/ProposalTemp/Steps/InvoiceComponent.js",
  "Templates/ProposalTemp/Steps/PaymentStep.js",
  "Templates/OrganizerTemp/organizertempSection.js",
  "Templates/OrganizerTemp/OrganizerPreview.js",
];

describe("dark mode - pale alerts in proposal/organizer screens", () => {
  // An <Alert> inherits text-foreground, which is near-white in dark mode.
  // On a pale bg-*-50 surface that text vanishes unless a dark: variant is set.
  test.each(PROPOSAL_ORGANIZER_FILES)("%s: no pale <Alert> without dark: variants", (rel) => {
    const code = liveCode(read(rel));
    const alerts = code.match(/<Alert\b[^>]*className="[^"]*"/g) || [];
    const offenders = alerts.filter(
      (a) => /\bbg-(?:white|[a-z]+-(?:50|100|200))\b/.test(a) && !/dark:/.test(a)
    );
    expect(offenders).toEqual([]);
  });

  test.each([
    "AccountDashboard/Proposals/Steps/ServicesComponent.js",
    "Templates/ProposalTemp/Steps/ServicesComponent.js",
  ])("%s: itemized-services warning is readable in dark mode", (rel) => {
    const code = liveCode(read(rel));
    expect(code).toContain(
      '<Alert className="mt-2 bg-yellow-50 border-yellow-200 dark:bg-yellow-950/30 dark:border-yellow-800 dark:text-yellow-100">'
    );
  });
});

describe("dark mode - user rich text keeps black inline colours readable", () => {
  test.each([
    ["AccountDashboard/Proposals/ProposalDialog.js", 2],
    ["AccountDashboard/Proposals/Steps/IntroductionStep.js", 1],
    ["AccountDashboard/Proposals/Steps/TermsStep.js", 1],
    ["AccountDashboard/Proposals/Steps/InvoiceComponent.js", 1],
    ["AccountDashboard/Organizer/OrganizerDialog.js", 1],
    ["AccountDashboard/Organizer/OrganizerUpdate.js", 1],
    ["Templates/ProposalTemp/Steps/IntroductionStep.js", 1],
    ["Templates/ProposalTemp/Steps/TermsStep.js", 1],
    ["Templates/ProposalTemp/Steps/InvoiceComponent.js", 1],
    ["Templates/OrganizerTemp/organizertempSection.js", 1],
  ])("%s wraps its rich text in .rich-text-dark-safe (%i)", (rel, count) => {
    const code = liveCode(read(rel));
    expect((code.match(/rich-text-dark-safe/g) || []).length).toBe(count);
  });

  const css = read("../index.css");
  const start = css.indexOf(".dark .rich-text-dark-safe :is(");
  const rule = css.slice(start, css.indexOf("{", start));

  test("the override exists and only applies under .dark", () => {
    expect(start).toBeGreaterThan(-1);
    expect(rule.startsWith(".dark ")).toBe(true);
    expect(css.slice(start, css.indexOf("}", start))).toMatch(
      /color: hsl\(var\(--foreground\)\) !important;/
    );
  });

  test("it targets black / near-black only, never coloured text", () => {
    expect(rule).toContain('[style*=" color: rgb(0, 0, 0)"]');
    expect(rule).toContain('[style*=";color:#000000"]');
    expect(rule).toContain('[style^="color: black"]');
    // a bare "#000" prefix would also catch #0000ff (blue)
    expect(rule).not.toMatch(/color: ?#000"/);
    // "border-color: rgb(0,0,0)" must not count as a text colour
    expect(rule).not.toMatch(/\[style\*="color/);
  });

  test("text on a pasted (non-transparent) background highlight is left alone", () => {
    const flat = rule.replace(/\s+/g, " ");
    const H = '[style^="background"], [style*=" background"], [style*=";background"]';
    expect(flat).toContain(`:not(:is(${H}):not([style*="transparent"]))`);
    expect(flat).toContain(`:not(.rich-text-dark-safe :is( ${H} ):not([style*="transparent"]) *)`);
  });

  test('the theme\'s inline "--background:" variable on <html> does not count as a highlight', () => {
    // a bare [style*="background"] matched <html style="--background: ...">
    // and switched the whole rule off (seen in the headless check)
    expect(rule).not.toMatch(/\[style\*="background"\]/);
  });
});
