// What Inbox+ does when an attachment can't be opened (PMS-3 / PMS-79), and
// the attachment panel's helpers (PMS-129).
import {
  attachmentErrorAction,
  accountDocumentsPath,
  fileKind,
  formatFileSize,
  threadAttachments,
  base64ToBytes,
  accountWindowUrl,
} from "./inboxPlusAttachments";

describe("fileKind", () => {
  it("names the kind from the type, then the extension", () => {
    expect(fileKind({ mimeType: "application/pdf", filename: "x" })).toBe("pdf");
    expect(fileKind({ filename: "Return 2025.PDF" })).toBe("pdf");
    expect(fileKind({ mimeType: "image/jpeg", filename: "scan" })).toBe("image");
    expect(fileKind({ filename: "w2.heic" })).toBe("image");
    expect(fileKind({ filename: "books.xlsx" })).toBe("sheet");
    expect(fileKind({ filename: "data.csv" })).toBe("sheet");
    expect(fileKind({ filename: "letter.docx" })).toBe("doc");
    expect(fileKind({ filename: "archive.zip" })).toBe("other");
    expect(fileKind({})).toBe("other");
    expect(fileKind(null)).toBe("other");
  });
});

describe("formatFileSize", () => {
  it("reads as people say it", () => {
    expect(formatFileSize(0)).toBe("");
    expect(formatFileSize(undefined)).toBe("");
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2 KB");
    expect(formatFileSize(1536 * 1024)).toBe("1.5 MB");
  });
});

describe("threadAttachments", () => {
  it("collects every message's attachments once, newest message first, with when it came", () => {
    const thread = {
      messages: [
        { messageId: "m1", messageDate: "2026-12-01T10:00:00Z", attachments: [{ attachmentId: "a", filename: "a.pdf" }] },
        { messageId: "m2", messageDate: "2026-12-02T10:00:00Z", attachments: [{ attachmentId: "b", filename: "b.pdf" }, { attachmentId: "a", filename: "a.pdf" }] },
        { messageId: "m3", attachments: [] },
      ],
    };
    const all = threadAttachments(thread);
    expect(all.map((x) => x.attachmentId)).toEqual(["b", "a"]);
    expect(all[0].messageDate).toBe("2026-12-02T10:00:00Z");
  });

  it("is empty for a thread without files", () => {
    expect(threadAttachments({ messages: [{ attachments: [] }] })).toEqual([]);
    expect(threadAttachments(null)).toEqual([]);
  });

  it("skips entries that can't be opened", () => {
    expect(threadAttachments({ messages: [{ attachments: [{ filename: "no-id.pdf" }] }] })).toEqual([]);
  });
});

describe("base64ToBytes", () => {
  it("decodes plain, data-URL and wrapped base64", () => {
    expect(Array.from(base64ToBytes("QUJD"))).toEqual([65, 66, 67]);
    expect(Array.from(base64ToBytes("data:application/pdf;base64,QUJD"))).toEqual([65, 66, 67]);
    expect(Array.from(base64ToBytes("QU\nJD "))).toEqual([65, 66, 67]);
  });
});

describe("accountWindowUrl", () => {
  it("is a full /admin URL for a new window (navigate() paths lack the basename)", () => {
    expect(accountWindowUrl("64f1a2b3c4d5e6f708192a3b")).toBe("/admin/clients/accounts/accountsdash/overview/64f1a2b3c4d5e6f708192a3b");
    expect(accountWindowUrl("nope")).toBeNull();
  });
});

const axiosError = (status, data) => Object.assign(new Error(`Request failed with status code ${status}`), { response: { status, data } });

describe("attachmentErrorAction", () => {
  it("a file from a mailbox no longer connected: says so, and offers the account's Documents", () => {
    const action = attachmentErrorAction(
      axiosError(409, { code: "MAILBOX_NOT_CONNECTED", accountId: "64f1a2b3c4d5e6f708192a3b", message: "server text" }),
    );
    expect(action.accountPath).toBe("/clients/accounts/accountsdash/docs/64f1a2b3c4d5e6f708192a3b/documents");
    expect(action.title).toBe("File no longer in the mailbox");
    expect(action.description).toMatch(/no longer connected/i);
    expect(action.description).toMatch(/Documents/);
  });

  it("the same without an account: explains, offers nothing", () => {
    const action = attachmentErrorAction(axiosError(409, { code: "MAILBOX_NOT_CONNECTED", accountId: null }));
    expect(action.accountPath).toBeNull();
    expect(action.description).toMatch(/no longer connected/i);
  });

  it("any other failure: the server's message when there is one", () => {
    expect(attachmentErrorAction(axiosError(404, { message: "Attachment not found" }))).toEqual({
      title: "Error", description: "Failed to open attachment: Attachment not found", accountPath: null,
    });
    expect(attachmentErrorAction(new Error("boom")).description).toBe("Failed to open attachment: boom");
  });

  it("never builds a path from something that isn't an id", () => {
    expect(accountDocumentsPath("../../settings")).toBeNull();
    expect(accountDocumentsPath(undefined)).toBeNull();
    expect(attachmentErrorAction(axiosError(409, { code: "MAILBOX_NOT_CONNECTED", accountId: "x/y" })).accountPath).toBeNull();
  });
});
