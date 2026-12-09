// Go/No-Go #1 "Remove PMS restrictions (Activation, Notifications, Email
// Sync)": the Login / Notify / Email Sync controls were put on hold on
// 2026-09-03 (CONTACT_LOGIN_FEATURES_ENABLED = false, commit c620ca1), which
// left them visible but unclickable. They are live again.
import React from "react";
import fs from "fs";
import path from "path";
import { render, screen, fireEvent } from "@testing-library/react";
import SelectedContactsDisplay from "./SelectedContactsDisplay";

jest.mock("../../lib/logger", () => ({ __esModule: true, default: { log: jest.fn(), error: jest.fn() } }));

it("the three controls can be ticked and report the change", () => {
  const onUpdateField = jest.fn();
  render(
    <SelectedContactsDisplay
      contacts={[{ contactName: "Test Contact", email: "t@example.test", login: false, notify: false, emailSync: true }]}
      onRemove={jest.fn()}
      onUpdateField={onUpdateField}
    />,
  );
  const boxes = screen.getAllByRole("checkbox");
  expect(boxes).toHaveLength(3);
  boxes.forEach((box) => expect(box).toBeEnabled());

  fireEvent.click(boxes[1]); // Notify
  expect(onUpdateField).toHaveBeenCalledWith(0, "notify", true);
  fireEvent.click(boxes[2]); // Email Sync, currently on
  expect(onUpdateField).toHaveBeenCalledWith(0, "emailSync", false);
});

// The account page's Contacts card (Info.js) and the contact form
// (ContactForm.js) are too large to render here; the flag that greyed them
// out must stay on in every file that has it.
it.each([
  "src/pages/AccountDashboard/Info.js",
  "src/pages/Account-Contact/ContactForm.js",
  "src/pages/Account-Contact/SelectedContactsDisplay.js",
])("%s keeps the controls enabled", (file) => {
  const live = fs
    .readFileSync(path.join(process.cwd(), file), "utf8")
    .split("\n")
    .filter((line) => !line.trim().startsWith("//"))
    .join("\n");
  expect(live).toMatch(/const CONTACT_LOGIN_FEATURES_ENABLED = true;/);
  expect(live).not.toMatch(/CONTACT_LOGIN_FEATURES_ENABLED = false/);
});
