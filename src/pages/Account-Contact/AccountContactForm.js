import React, { useState, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { resetForm } from "../../redux/accountContactSlice";
import { clearNewDraft } from "../../redux/accountContactDraft";
// import { Box, Stepper, Step, StepLabel } from "@mui/material";
import { Card,CardContent } from "../../components/ui/card";

// import { Button } from "../../components/ui/button";
import AccountForm from "./AccountForm";
import ContactForm from "./ContactForm";
import { useToastContext } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext"; // adjust path
import { accountsAPI, contactsAPI,docAPI } from "../../services/api";
import { useConfirm } from "../../components/ConfirmDialogContext";
import { friendlyError, duplicatePrompt, partialFailureMessage, contactKey } from "./accountCreation";
import { useQueryClient } from "@tanstack/react-query";
import {
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "../../components/ui/sheet";
import { Check } from "lucide-react";
import logger from "../../lib/logger";
import { activationFailuresText } from "../AccountDashboard/contactActivation";

const steps = ["Account Information", "Contact Information"];
export default function AccountContactForm({
  isEditing,
  accountId,
  onCloseDrawer,
  handleDrawerClose,
}) {
  const [activeStep, setActiveStep] = useState(0);
  const queryClient = useQueryClient();
  const {showToast} = useToastContext();
  const confirm = useConfirm();
  const [accountNameError, setAccountNameError] = useState(""); // New state for account name error
  const { accountData, contacts, selectedContacts } = useSelector(
    (state) => state.accountContact,
  );
  const dispatch = useDispatch();
const { user } = useAuth();
logger.log("userData for account",user)
logger.log("selected existing contact",selectedContacts)
  const [isSubmitting, setIsSubmitting] = useState(false);
const assignfoldertemp = async (accountId, foldertempId) => {
  try {
    const payload = {
      accountId: accountId,
      templateId: foldertempId || null,
    };

    logger.log("assignfoldertemp payload:", payload);

    const res = await docAPI.applyTemplateToAccount(payload);

    logger.log("API response:", res.data);
  } catch (error) {
    logger.error("Error applying template:", error);
  }
};
  
  // v1.87.0: one save at a time. A ref, not state - a second click can land
  // before React re-renders the disabled button, and each click used to
  // create every new contact again.
  const submittingRef = useRef(false);
  // Contacts already created by an earlier attempt that then failed, by
  // email, so saving again links them instead of creating them twice.
  const createdContactsRef = useRef(new Map());

  // confirm() as a yes/no question.
  const ask = (prompt) =>
    new Promise((resolve) =>
      confirm({ ...prompt, onConfirm: () => resolve(true), onCancel: () => resolve(false) })
    );

  const handleSubmit = async (event, personalMessage = "") => {
  if (event) event.preventDefault();
  if (submittingRef.current) return;

  if (!accountData.accountName?.trim()) {
    showToast({
      title: "Account Name is required",
      type: "error",
    });
    setActiveStep(0);
    return;
  }

  if (
    accountData.clientType === "Company" &&
    !accountData.companyName?.trim()
  ) {
    showToast({
      title: "Company Name is required",
      type: "error",
    });
    setActiveStep(0);
    return;
  }

  submittingRef.current = true;
  setIsSubmitting(true);

  // Contacts created during this attempt, for the success message.
  const createdNow = [];
  // v1.106.0: contacts whose activation email did not go - { name, reason }.
  const activationFailures = [];

  try {
    // ===== DUPLICATE EMAIL CHECK (within this form) =====
    const allEmails = [
      ...contacts.map((c) => c.email?.toLowerCase().trim()),
      ...selectedContacts.map((c) => c.email?.toLowerCase().trim()),
    ].filter(Boolean);

    const duplicates = allEmails.filter(
      (email, i) => allEmails.indexOf(email) !== i,
    );

    if (duplicates.length > 0) {
      showToast({
        title: `Duplicate emails: ${duplicates.join(", ")}`,
        type: "error",
      });
      return;
    }

    // ===== CHECK ACCOUNT NAME - before anything is created =====
    // (account-contact v1.15.0). A taken name used to be found only when the
    // account was created, after its contacts already had been.
    if (!isEditing) {
      try {
        const { data } = await accountsAPI.checkAccountName(
          accountData.accountName.trim(),
        );

        if (data && data.available === false) {
          const msg = data.error || "Account name already exists";
          setAccountNameError(msg);
          showToast({ title: "Account name already exists", description: msg, type: "error" });
          setActiveStep(0);
          return;
        }
      } catch (err) {
        // The server checks again when the account is created.
        logger.warn("Account name check failed; the server will check on create.");
      }
    }

    // ===== CONTACTS TO CREATE (not already created by an earlier attempt) =====
    const toCreate = contacts.filter(
      (c) => c.email && !createdContactsRef.current.has(contactKey(c)),
    );

    // ===== POSSIBLE DUPLICATES - ask before creating =====
    if (toCreate.length > 0) {
      try {
        const { data } = await contactsAPI.checkDuplicateContacts(
          toCreate.map((c) => ({ contactName: c.contactName, email: c.email })),
        );
        if (data?.duplicates?.length) {
          const goAhead = await ask(duplicatePrompt(data.duplicates));
          if (!goAhead) return;
        }
      } catch (err) {
        // createContact still warns about duplicates after the fact.
        logger.warn("Duplicate check failed; continuing.");
      }
    }

    // ===== CREATE NEW CONTACTS =====
    const createdContacts = [];

    for (let contact of contacts) {
      if (contact.email) {
        const key = contactKey(contact);
        const earlier = createdContactsRef.current.get(key);
        if (earlier) {
          createdContacts.push({
            ...earlier,
            login: contact.login,
            notify: contact.notify,
            emailSync: contact.emailSync,
          });
          continue;
        }

        const payload = {
          ...contact,
          tags: contact.tags?.map((t) => t.value) || [],
          country: contact.country
            ? { name: contact.country.label }
            : {},
          personalMessage:
            contact.login && !contact._id
              ? personalMessage
              : "",
        };

        try {
          const { data } = await contactsAPI.createContact(payload);

          // The person already chose to go ahead with any duplicate, so
          // only a renamed contact is still worth a word.
          (data?.warnings || [])
            .filter((m) => /saved as/.test(m))
            .forEach((message) => {
              showToast({ title: message, type: "warning" });
            });

          createdContactsRef.current.set(key, data);
          createdNow.push(data.contactName || contact.contactName);
          // account-contact v1.22.0 says what became of the activation email.
          if (data?.activationEmail && data.activationEmail.ok === false) {
            activationFailures.push({
              name: data.contactName || contact.contactName,
              reason: data.activationEmail.reason,
            });
          }

          // preserve frontend flags
          createdContacts.push({
            ...data,
            login: contact.login,
            notify: contact.notify,
            emailSync: contact.emailSync,
          });
        } catch (err) {
          const reason = friendlyError(err, `Could not create the contact ${contact.contactName || contact.email}.`);
          if (createdContactsRef.current.size > 0) {
            const names = Array.from(createdContactsRef.current.values()).map((c) => c.contactName);
            showToast({ ...partialFailureMessage(names, reason), type: "error", duration: 12000 });
          } else {
            showToast({ title: "Could not create the contact", description: reason, type: "error" });
          }
          return;
        }
      }
    }

    // ===== MERGE CONTACTS =====
    const allContacts = [
      ...createdContacts,
      ...selectedContacts,
    ];

    // ===== PREPARE ACCOUNT CONTACTS =====
    const accountContacts = allContacts.map((c) => {
      const original = [...contacts, ...selectedContacts].find(
        (x) => x.email === c.email,
      );

      return {
        contact: c._id,
        canLogin: original?.login || false,
        canNotify: original?.notify || false,
        canEmailSync: original?.emailSync || false,
      };
    });

    // ===== ACCOUNT PAYLOAD =====
    const accountPayload = {
      accountName: accountData.accountName,
      clientType: accountData.clientType,
      companyName: accountData.companyName || "",
      teamMember:
        accountData.teamMembers?.map((m) => m.value) || [],
      // Defensive filter: only send tag entries that actually resolved to
      // an id. If accountData.tags ever contains a raw (unhydrated) tag id
      // string instead of a {value,label} option, t.value would be
      // undefined and silently wipe the account's real tags on save.
      tags:
        accountData.tags
          ?.map((t) => t.value)
          .filter((v) => v !== undefined && v !== null) || [],
      country: accountData.country
        ? { name: accountData.country.label }
        : {},
      streetAddress: accountData.streetAddress || "",
      city: accountData.city || "",
      state: accountData.state || "",
      postalCode: accountData.postalCode || "",
      adminUserId: user?.id || "",
      contacts: accountContacts,
      active: true,
    };

    // ===== CREATE / UPDATE ACCOUNT =====
    let finalAccountId;

    if (isEditing && accountId) {
      await accountsAPI.updateAccount(accountId, accountPayload);
      finalAccountId = accountId;
    } else {
      try {
        const { data } = await accountsAPI.createAccount(accountPayload);
        finalAccountId = data._id;
      } catch (err) {
        const reason = friendlyError(err, "The account could not be saved.");
        if (err?.response?.status === 409) {
          setAccountNameError(reason); // inline, on the name field
          setActiveStep(0);
        }

        // Say plainly when contacts exist but the account does not.
        if (createdContactsRef.current.size > 0) {
          const names = Array.from(createdContactsRef.current.values()).map((c) => c.contactName);
          showToast({ ...partialFailureMessage(names, reason), type: "error", duration: 12000 });
        } else {
          showToast({ title: "Could not create the account", description: reason, type: "error" });
        }
        return;
      }
    }

    // The account exists now; nothing left to reuse on a later save.
    createdContactsRef.current = new Map();

    // ===== UPDATE CONTACT ACCOUNT IDS =====
    for (let c of allContacts) {
      try {
        await contactsAPI.updateContact(c._id, {
          accountId: finalAccountId,
        });
      } catch (err) {
        logger.error("Update contact failed", err);
      }
    }

    // ===== VERIFY ACCOUNT CONTACTS =====
    try {
      const res =
        await accountsAPI.getAccountById(finalAccountId);

      if (!res.data.contacts?.length) {
        await accountsAPI.updateAccount(finalAccountId, {
          contacts: accountContacts,
        });
      }
    } catch (err) {
      logger.error("Verify failed", err);
    }

    // ===== SEND ACTIVATION EMAILS =====

    // v1.106.0: awaited, so a failure reaches the admin (it was fire-and-
    // forget: logged only, behind "Account saved successfully!").
    await Promise.all(
      selectedContacts
        .filter((contact) => contact?.login && contact.isNewlySelected)
        .map((contact) =>
          contactsAPI
            .resendActivationEmail(contact._id, { personalMessage })
            .then(() => {
              logger.log("Activation email sent");
            })
            .catch((err) => {
              logger.error("Activation email send failed", err);
              activationFailures.push({
                name: contact.contactName || contact.email,
                reason: err?.response?.data?.error,
              });
            }),
        ),
    );
    // ===== APPLY FOLDER TEMPLATE =====
    if (
      accountData.folderTemp &&
      accountData.folderTemp.value
    ) {
      await assignfoldertemp(
        finalAccountId,
        accountData.folderTemp.value,
      );
    }

    showToast({
      title: "Account saved successfully!",
      description: createdNow.length
        ? `Created with ${createdNow.length === 1 ? "contact" : "contacts"} ${createdNow.join(", ")}.`
        : undefined,
      type: "success",
    });

    // v1.106.0: the account is saved either way; say which activation
    // emails did not go and how to resend them.
    if (activationFailures.length) {
      showToast({
        title:
          activationFailures.length === 1
            ? "Activation email not sent"
            : `${activationFailures.length} activation emails not sent`,
        description: activationFailuresText(activationFailures),
        type: "warning",
        duration: 15000,
      });
    }

    // The drawer no longer clears on close (so an accidental Back keeps the
    // draft) - clearing happens here instead, once the work is safely saved.
    // The stashed copy goes too, otherwise the next "Create Account" would
    // reopen on the account that was just created.
    clearNewDraft();
    dispatch(resetForm());

    // ===== REFRESH ACCOUNT TABLE =====
    queryClient.invalidateQueries({
      queryKey: ["accounts"],
    });

    if (onCloseDrawer) onCloseDrawer();
    if (handleDrawerClose) handleDrawerClose();
  } catch (err) {
    logger.error(err);
    showToast({
      title: "Something went wrong",
      description: friendlyError(err),
      type: "error",
    });
  } finally {
    submittingRef.current = false;
    setIsSubmitting(false);
  }
};
  const stepDescription = activeStep === 0
    ? "Fill in the account details to continue"
    : "Add or link contacts for this account";
 
   return (
    <div className="max-w-3xl mx-auto mt-4">
      {/* Stepper */}

<SheetHeader
  className="
    relative
    px-5
    py-5
    rounded-2xl
    border
    border-border/60
    bg-card/80
    backdrop-blur-xl
    shadow-sm
    space-y-4
    overflow-hidden
  "
>
  {/* Soft gradient glow */}
  <div
    className="
      absolute
      inset-0
      bg-gradient-to-r
      from-primary/5
      via-transparent
      to-primary/5
      pointer-events-none
    "
  />

  {/* Step breadcrumb */}
  <div className="relative flex items-center gap-2">
    {steps.map((label, index) => (
      <React.Fragment key={label}>
        <div className="flex items-center gap-2 shrink-0">
          {/* Step Circle */}
          <div
            className={[
              `
              relative
              flex items-center justify-center
              rounded-full
              text-xs font-semibold
              transition-all duration-300
              border
              shadow-sm
            `,
              index < activeStep
                ? `
                  bg-primary
                  text-primary-foreground
                  border-primary
                `
                : index === activeStep
                ? `
                  bg-primary
                  text-primary-foreground
                  border-primary
                  ring-4 ring-primary/20
                  scale-105
                `
                : `
                  bg-muted
                  text-muted-foreground
                  border-border
                `,
            ].join(" ")}
            style={{
              width:
                "calc(1.9rem * parseFloat(var(--font-scale)) / 100)",
              height:
                "calc(1.9rem * parseFloat(var(--font-scale)) / 100)",
              fontFamily: "var(--font-family)",
            }}
          >
            {index < activeStep ? (
              <Check
                className="w-3.5 h-3.5"
                strokeWidth={2.5}
              />
            ) : (
              index + 1
            )}
          </div>

          {/* Step Label */}
          <SheetTitle
            className={[
              `
              text-sm
              font-medium
              leading-none
              transition-colors duration-200
              `,
              index <= activeStep
                ? "text-foreground"
                : "text-muted-foreground",
            ].join(" ")}
            style={{
              fontFamily: "var(--font-family)",
              fontSize:
                "calc(0.9rem * parseFloat(var(--font-scale)) / 100)",
            }}
          >
            {label}
          </SheetTitle>
        </div>

        {/* Connector */}
        {index < steps.length - 1 && (
          <div
            className={[
              `
              flex-1
              h-[2px]
              rounded-full
              transition-all duration-300
            `,
              index < activeStep
                ? "bg-primary"
                : "bg-border",
            ].join(" ")}
          />
        )}
      </React.Fragment>
    ))}
  </div>

  {/* Description */}
  <SheetDescription
    className="
      relative
      text-xs
      leading-relaxed
      text-muted-foreground
    "
    style={{
      fontFamily: "var(--font-family)",
      fontSize:
        "calc(0.75rem * parseFloat(var(--font-scale)) / 100)",
    }}
  >
    {stepDescription}
  </SheetDescription>
</SheetHeader>
      {/* Content */}
      <Card className="border rounded-lg mt-6">
        <CardContent className="p-6">
          {activeStep === 0 && (
            <AccountForm
              onContinue={() => setActiveStep(1)}
              isEditing={isEditing}
              accountNameError={accountNameError} // Pass the error state to AccountForm
            />
          )}

          {activeStep === 1 && (
            <ContactForm
              onBack={() => setActiveStep(0)}
              onSubmit={handleSubmit}
              isEditing={isEditing}
              isSubmitting={isSubmitting}
              setIsSubmitting={setIsSubmitting}
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
