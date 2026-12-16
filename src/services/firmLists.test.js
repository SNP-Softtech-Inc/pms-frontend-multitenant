// v1.111.0: All Proposals, All Invoices, Jobs and Pipelines no longer send
// every account id in the address. With 2,235 accounts the address was about
// 56,000 characters and production answered 414 (Request-URI Too Large). The
// firm's accounts are now found on the server; the pages send one short
// request. axios is mocked as in api.test.js (plain functions: CRA's
// resetMocks strips jest.fn implementations).
import fs from "fs";
import path from "path";

const mockRecorded = [];

jest.mock("axios", () => {
  const record = (method) => (url, arg, config) => {
    mockRecorded.push({ method, url, arg, config });
    return Promise.resolve({ data: {} });
  };
  const instance = {
    get: record("get"),
    post: record("post"),
    put: record("put"),
    patch: record("patch"),
    delete: record("delete"),
    interceptors: {
      request: { use: () => {}, eject: () => {} },
      response: { use: () => {}, eject: () => {} },
    },
    defaults: { headers: { common: {} } },
  };
  const api = { ...instance, create: () => instance };
  api.__esModule = true;
  api.default = api;
  return api;
});

const { proposalAPI, invoiceAPI, jobAPI } = require("./api");

const lastUrl = () => mockRecorded[mockRecorded.length - 1].url;

beforeEach(() => {
  mockRecorded.length = 0;
});

describe("firm-wide list calls (one short address, whatever the number of accounts)", () => {
  it.each([
    [() => proposalAPI.getFirmProposals(true), "/account/proposals/firm?active=true"],
    [() => proposalAPI.getFirmProposals(false), "/account/proposals/firm?active=false"],
    [() => invoiceAPI.getFirmInvoices(true), "/account/invoicelist/invoice/invoicelist/firm?active=true"],
    [() => invoiceAPI.getFirmInvoices(false), "/account/invoicelist/invoice/invoicelist/firm?active=false"],
    [() => jobAPI.getFirmJobs(true), "/workflow/jobs/jobs/list/firm?active=true"],
    [() => jobAPI.getFirmJobs(false), "/workflow/jobs/jobs/list/firm?active=false"],
    [() => jobAPI.getFirmPipelineJobs(true), "/workflow/jobs/pipeline-jobs/firm?active=true"],
    [() => jobAPI.getFirmPipelineJobs(false), "/workflow/jobs/pipeline-jobs/firm?active=false"],
  ])("%#: GET %s", async (call, url) => {
    await call();
    expect(mockRecorded).toHaveLength(1);
    expect(mockRecorded[0].method).toBe("get");
    expect(lastUrl()).toBe(url);
  });

  it("the by-account calls the client portal and account dashboard use are unchanged", async () => {
    await proposalAPI.getAccountProposalsByAccountIds(["a1"]);
    expect(lastUrl()).toBe("/account/proposals/byaccount/a1");
    await invoiceAPI.getInvoiceListByAccountId("a1");
    expect(lastUrl()).toBe("/account/invoicelist/invoice/invoicelistby/accountid/a1");
    await jobAPI.getJobsByAccountIds("a1", true);
    expect(lastUrl()).toBe("/workflow/jobs/jobs/list/account/a1/true");
    await jobAPI.pipelineJoblist("a1", false);
    expect(lastUrl()).toBe("/workflow/jobs/pipeline-jobs/false/a1");
  });
});

// The pages carry commented-out copies of themselves; only live lines count.
const liveCode = (file) =>
  fs
    .readFileSync(path.join(__dirname, "..", file), "utf8")
    .split(/\r?\n/)
    .filter((line) => !/^\s*\/\//.test(line))
    .join("\n");

describe("the four pages use the firm-wide calls", () => {
  it.each([
    ["pages/AllProposalList.js", "proposalAPI.getFirmProposals("],
    ["pages/AllInvoices.js", "invoiceAPI.getFirmInvoices("],
    ["pages/Workflow/JobList.js", "jobAPI.getFirmJobs("],
    ["pages/Workflow/KanbanBoard.js", "jobAPI.getFirmPipelineJobs("],
  ])("%s calls %s and no longer fetches every account to send their ids", (file, call) => {
    const code = liveCode(file);
    expect(code).toContain(call);
    expect(code).not.toMatch(/accountsAPI\.getAccountsList\(/);
    expect(code).not.toMatch(/_id\)\s*\.join\(","\)|_id\)\.join\(","\)/);
    expect(code).not.toMatch(/getAccountProposalsByAccountIds\(accountIds\)|getInvoiceListByAccountId\(accountIds\)/);
  });
});
