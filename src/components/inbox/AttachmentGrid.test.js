// The Inbox+ attachment panel (PMS-129): files as cards, click to open,
// right-click for Open / Download / Open client's Documents.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import AttachmentGrid from "./AttachmentGrid";

const files = [
  { attachmentId: "a1", filename: "1040 return.pdf", mimeType: "application/pdf", size: 2048 },
  { attachmentId: "a2", filename: "w2.jpg", mimeType: "image/jpeg", size: 1536 * 1024 },
];

const setup = (props = {}) => {
  const handlers = { onOpen: jest.fn(), onDownload: jest.fn(), onOpenDocuments: jest.fn() };
  render(<AttachmentGrid attachments={files} {...handlers} {...props} />);
  return handlers;
};

it("shows each file with its size, and nothing for no files", () => {
  setup();
  expect(screen.getByText("1040 return.pdf")).toBeInTheDocument();
  expect(screen.getByText("2 KB")).toBeInTheDocument();
  expect(screen.getByText("1.5 MB")).toBeInTheDocument();

  const { container } = render(<AttachmentGrid attachments={[]} onOpen={jest.fn()} />);
  expect(container).toBeEmptyDOMElement();
});

it("opens a file on click", () => {
  const { onOpen } = setup();
  fireEvent.click(screen.getByText("w2.jpg"));
  expect(onOpen).toHaveBeenCalledWith(files[1]);
});

it("right-click shows the menu for that file, and each item acts on it", () => {
  const { onOpen, onDownload, onOpenDocuments } = setup();

  fireEvent.contextMenu(screen.getByText("1040 return.pdf"));
  expect(screen.getByRole("menu")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("menuitem", { name: /download/i }));
  expect(onDownload).toHaveBeenCalledWith(files[0]);
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();

  fireEvent.contextMenu(screen.getByText("w2.jpg"));
  fireEvent.click(screen.getByRole("menuitem", { name: /^open$/i }));
  expect(onOpen).toHaveBeenCalledWith(files[1]);

  fireEvent.contextMenu(screen.getByText("w2.jpg"));
  fireEvent.click(screen.getByRole("menuitem", { name: /documents/i }));
  expect(onOpenDocuments).toHaveBeenCalledWith(files[1]);
});

it("leaves out Open client's Documents when there is no account to go to", () => {
  setup({ onOpenDocuments: undefined });
  fireEvent.contextMenu(screen.getByText("w2.jpg"));
  expect(screen.queryByRole("menuitem", { name: /documents/i })).not.toBeInTheDocument();
});

it("Escape and a click elsewhere close the menu", () => {
  setup();
  fireEvent.contextMenu(screen.getByText("w2.jpg"));
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();

  fireEvent.contextMenu(screen.getByText("w2.jpg"));
  fireEvent.mouseDown(document.body);
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

it("the keyboard opens the menu too (Shift+F10 / context-menu key)", () => {
  setup();
  fireEvent.keyDown(screen.getByText("w2.jpg"), { key: "F10", shiftKey: true });
  expect(screen.getByRole("menu")).toBeInTheDocument();
});

it("shows a title when given one", () => {
  setup({ title: "All attachments" });
  expect(screen.getByText(/All attachments \(2\)/)).toBeInTheDocument();
});
