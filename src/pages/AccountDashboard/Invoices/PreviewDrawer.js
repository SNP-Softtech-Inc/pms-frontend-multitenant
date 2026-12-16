

import { formatUSDate } from "../../../lib/usDate";
import React from "react";
import { X, Download, Printer, Send, ChevronLeft, } from "lucide-react";
import { Button } from "../../../components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../../components/ui/table";
import { Badge } from "../../../components/ui/badge";
import { Separator } from "../../../components/ui/separator";
import { formatPhone } from "../contactPhones";
import { isNewInvoiceRenderer } from "../../../lib/invoiceDocument";
import ServerInvoicePreview from "./ServerInvoicePreview";

const PreviewDrawer = ({
  open,
  onClose,
  rows = [],
  description,
  clientNote,
  subtotal = 0,
  taxRate = 0,
  taxTotal = 0,
  totalAmount = 0,
  onSave,
  invoiceNumber = "INV-2024-001",
  invoiceDate = formatUSDate(),
  dueDate = formatUSDate(Date.now() + 30 * 24 * 60 * 60 * 1000),
  companyInfo = {
    name: "Your Company Name",
    address: "123 Business Street",
    city: "City, State 12345",
    email: "contact@company.com",
    phone: "+1 (555) 123-4567"
  },
  clientInfo = {
    name: "Client Name",
    address: "456 Client Avenue",
    city: "Client City, State 67890",
    email: "client@example.com",
    phone: "+1 (555) 987-6543"
  },
  currency = "$",
  serverPreview = null, // PMS-116: the invoice as it would be saved
}) => {
  if (!open) return null;

  // PMS-116: the one server template instead of this drawer's own design.
  if (isNewInvoiceRenderer() && serverPreview) {
    return <ServerInvoicePreview data={serverPreview} onClose={onClose} onSave={onSave} />;
  }

  const formatCurrency = (amount) => {
    return `${currency}${parseFloat(amount || 0).toFixed(2)}`;
  };

return (
  <div className="fixed inset-0 z-50 overflow-hidden">
    {/* Backdrop */}
    <div
      className="absolute inset-0 bg-foreground/20 backdrop-blur-sm"
      onClick={onClose}
    />

    {/* Drawer */}
    <div
      className="
        absolute right-0 top-0
        h-full w-full
        sm:w-[900px]
        lg:w-[1000px]
        bg-background
        border-l border-border
        shadow-2xl
        flex flex-col
      "
    >
      {/* Header */}
      <div
        className="
          flex items-center justify-between
          px-6 py-4
          border-b border-border
          bg-background/95 backdrop-blur
          shrink-0
        "
      >
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="
              p-2 rounded-xl
              text-muted-foreground
              hover:text-foreground
              hover:bg-accent
              transition-colors
            "
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Invoice Preview
            </h2>
            <p className="text-sm text-muted-foreground">
              Review invoice before sending
            </p>
          </div>

          <Badge
            variant="secondary"
            className="
              ml-2
              bg-primary/10
              text-primary
              border border-primary/20
            "
          >
            DRAFT
          </Badge>
        </div>

        <button
          onClick={onClose}
          className="
            p-2 rounded-xl
            text-muted-foreground
            hover:text-foreground
            hover:bg-accent
            transition-colors
          "
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto bg-muted/30 p-6">
        <div
          className="
            max-w-4xl mx-auto
            bg-card text-card-foreground
            border border-border
            rounded-3xl
            shadow-xl
            overflow-hidden
          "
        >
          {/* Header */}
          <div className="bg-primary px-8 py-8 text-primary-foreground">
            <div className="flex flex-col md:flex-row md:justify-between gap-6">
              <div>
                <h1 className="text-4xl font-bold tracking-tight">
                  INVOICE
                </h1>
                <p className="mt-2 text-primary-foreground/80">
                  Payment Receipt
                </p>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/10 px-5 py-3 text-right backdrop-blur-sm">
                <p className="text-sm font-semibold">{invoiceNumber}</p>
                <p className="text-xs text-primary-foreground/70">
                  Invoice Number
                </p>
              </div>
            </div>
          </div>

          {/* Company + Client */}
          <div className="px-8 py-8 border-b border-border">
            <div className="grid md:grid-cols-2 gap-10">
              {/* From */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">From</h3>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <p className="text-foreground font-medium">
                    {companyInfo.name}
                  </p>
                  <p>{companyInfo.address}</p>
                  <p>{companyInfo.city}</p>
                  <p className="pt-2">{companyInfo.email}</p>
                  <p>{companyInfo.phone}</p>
                </div>
              </div>

              {/* To */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">To</h3>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <p className="text-foreground font-medium">
                    {clientInfo.name}
                  </p>
                  <p>{clientInfo.address}</p>
                  <p>{clientInfo.city}</p>
                  <p className="pt-2">{clientInfo.email}</p>
                  <p>{formatPhone(clientInfo.phone)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="grid md:grid-cols-4 gap-6 px-8 py-6 bg-muted/40 border-b border-border text-sm">
            <div>
              <p className="text-muted-foreground uppercase text-xs">
                Invoice Date
              </p>
              <p className="font-medium">{invoiceDate}</p>
            </div>

            <div>
              <p className="text-muted-foreground uppercase text-xs">
                Due Date
              </p>
              <p className="font-medium">{dueDate}</p>
            </div>

            <div>
              <p className="text-muted-foreground uppercase text-xs">
                Payment Terms
              </p>
              <p className="font-medium">Net 30</p>
            </div>

            <div>
              <p className="text-muted-foreground uppercase text-xs">
                Currency
              </p>
              <p className="font-medium">{currency} USD</p>
            </div>
          </div>

          {/* Description */}
          {description && (
            <div className="px-8 py-5 border-b border-border text-sm text-muted-foreground">
              <span className="text-foreground font-medium">
                Description:
              </span>{" "}
              {description}
            </div>
          )}

          {/* Table */}
          <div className="px-8 py-8">
            <h3 className="text-xl font-semibold mb-4">Order Summary</h3>

            <div className="rounded-2xl border border-border overflow-hidden">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Product/Service</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Rate</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {rows.length > 0 ? (
                    rows.map((row, i) => (
                      <TableRow
                        key={i}
                        className="hover:bg-muted/40 transition-colors"
                      >
                        <TableCell className="font-medium">
                          {row.productName}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {row.description || "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          {row.rate || "$0.00"}
                        </TableCell>
                        <TableCell className="text-right">
                          {row.qty || "1"}
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {row.amount ||
                            row.rate * (row.qty || 1)}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="text-center py-10 text-muted-foreground"
                      >
                        No items in this invoice
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Totals */}
          {rows.length > 0 && (
            <div className="px-8 py-8 bg-muted/30 border-t border-border flex justify-end">
              <div className="w-full max-w-sm border border-border bg-background rounded-2xl p-6 space-y-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Tax ({taxRate}%)
                  </span>
                  <span>{formatCurrency(taxTotal)}</span>
                </div>

                <Separator />

                <div className="flex justify-between text-lg font-semibold">
                  <span>Total</span>
                  <span className="text-primary">
                    {formatCurrency(totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          {clientNote && (
            <div className="px-8 py-6 border-t border-border">
              <h4 className="font-semibold mb-2">Notes</h4>
              <p className="text-sm text-muted-foreground">
                {clientNote}
              </p>
            </div>
          )}

          {/* Footer */}
          <div className="px-8 py-6 border-t border-border text-center text-sm text-muted-foreground bg-muted/20">
            Thank you for your business! Payment is due within 30 days.
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 px-6 py-4 border-t border-border bg-background shrink-0">
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>

        <Button onClick={onSave} className="gap-2">
          <Send className="h-4 w-4" />
          Send Invoice
        </Button>
      </div>
    </div>
  </div>
);

  // return (
  //   <div className="fixed inset-0 z-50 overflow-hidden">
  //     {/* Backdrop */}
  //     <div 
  //       className="absolute inset-0 bg-black/50 backdrop-blur-sm" 
  //       onClick={onClose} 
  //     />
      
  //     {/* Drawer */}
  //     <div className="absolute right-0 top-0 h-full w-full sm:w-[900px] lg:w-[1000px] bg-muted/50 shadow-2xl flex flex-col">
  //       {/* Drawer Header */}
  //       <div className="flex items-center justify-between px-6 py-4 bg-card border-b border-border shrink-0">
  //         <div className="flex items-center gap-3">
  //           <button 
  //             onClick={onClose} 
  //             className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
  //           >
  //             <ChevronLeft className="h-5 w-5" />
  //           </button>
  //           <h2 className="text-lg font-semibold text-foreground">Invoice Preview</h2>
  //           <Badge variant="secondary" className="ml-2">DRAFT</Badge>
  //         </div>
  //         <div className="flex items-center gap-2">
            
  //           <button 
  //             onClick={onClose} 
  //             className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
  //           >
  //             <X className="h-5 w-5" />
  //           </button>
  //         </div>
  //       </div>

  //       {/* Scrollable Content */}
  //       <div className="flex-1 overflow-y-auto p-6 bg-muted/50">
  //         {/* Invoice Container */}
  //         <div className="max-w-4xl mx-auto bg-card rounded-xl shadow-lg overflow-hidden">
  //           {/* Invoice Header with Gradient */}
  //           <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-8 py-6">
  //             <div className="flex justify-between items-start">
  //               <div>
  //                 <h1 className="text-4xl font-bold text-white mb-2">INVOICE</h1>
  //                 <p className="text-orange-100">Payment Receipt</p>
  //               </div>
  //               <div className="text-right">
  //                 <div className="bg-white/20 backdrop-blur-sm rounded-lg px-4 py-2">
  //                   <p className="text-white text-sm font-medium">{invoiceNumber}</p>
  //                   <p className="text-orange-100 text-xs">Invoice Number</p>
  //                 </div>
  //               </div>
  //             </div>
  //           </div>

  //           {/* Company & Client Info */}
  //           <div className="px-8 py-6 border-b border-border">
  //             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
  //               {/* From Section */}
  //               <div>
  //                 <div className="flex items-center gap-2 mb-3">
  //                   <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
  //                     <svg className="w-4 h-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
  //                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  //                     </svg>
  //                   </div>
  //                   <h3 className="font-semibold text-foreground">From</h3>
  //                 </div>
  //                 <div className="ml-10">
  //                   <p className="font-medium text-foreground">{companyInfo.name}</p>
  //                   <p className="text-sm text-muted-foreground mt-1">{companyInfo.address}</p>
  //                   <p className="text-sm text-muted-foreground">{companyInfo.city}</p>
  //                   <p className="text-sm text-muted-foreground mt-2">{companyInfo.email}</p>
  //                   <p className="text-sm text-muted-foreground">{companyInfo.phone}</p>
  //                 </div>
  //               </div>

  //               {/* To Section */}
  //               <div>
  //                 <div className="flex items-center gap-2 mb-3">
  //                   <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
  //                     <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
  //                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  //                     </svg>
  //                   </div>
  //                   <h3 className="font-semibold text-foreground">To</h3>
  //                 </div>
  //                 <div className="ml-10">
  //                   <p className="font-medium text-foreground">{clientInfo.name}</p>
  //                   <p className="text-sm text-muted-foreground mt-1">{clientInfo.address}</p>
  //                   <p className="text-sm text-muted-foreground">{clientInfo.city}</p>
  //                   <p className="text-sm text-muted-foreground mt-2">{clientInfo.email}</p>
  //                   <p className="text-sm text-muted-foreground">{clientInfo.phone}</p>
  //                 </div>
  //               </div>
  //             </div>
  //           </div>

  //           {/* Invoice Details */}
  //           <div className="px-8 py-6 bg-muted/50 border-b border-border">
  //             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
  //               <div>
  //                 <p className="text-xs text-muted-foreground uppercase tracking-wide">Invoice Date</p>
  //                 <p className="text-sm font-medium text-foreground mt-1">{invoiceDate}</p>
  //               </div>
  //               <div>
  //                 <p className="text-xs text-muted-foreground uppercase tracking-wide">Due Date</p>
  //                 <p className="text-sm font-medium text-foreground mt-1">{dueDate}</p>
  //               </div>
  //               <div>
  //                 <p className="text-xs text-muted-foreground uppercase tracking-wide">Payment Terms</p>
  //                 <p className="text-sm font-medium text-foreground mt-1">Net 30</p>
  //               </div>
  //               <div>
  //                 <p className="text-xs text-muted-foreground uppercase tracking-wide">Currency</p>
  //                 <p className="text-sm font-medium text-foreground mt-1">{currency} USD</p>
  //               </div>
  //             </div>
  //           </div>

  //           {/* Description */}
  //           {description && (
  //             <div className="px-8 py-4 border-b border-border">
  //               <p className="text-sm text-muted-foreground">
  //                 <span className="font-medium">Description:</span> {description}
  //               </p>
  //             </div>
  //           )}

  //           {/* Items Table */}
  //           <div className="px-8 py-6">
  //             <h3 className="text-lg font-semibold text-foreground mb-4">Order Summary</h3>
  //             <div className="rounded-lg border border-border overflow-hidden">
  //               <Table>
  //                 <TableHeader className="bg-muted/50">
  //                   <TableRow>
  //                     <TableHead className="font-semibold text-foreground">Product/Service</TableHead>
  //                     <TableHead className="font-semibold text-foreground">Description</TableHead>
  //                     <TableHead className="font-semibold text-foreground text-right">Rate</TableHead>
  //                     <TableHead className="font-semibold text-foreground text-right">Qty</TableHead>
  //                     <TableHead className="font-semibold text-foreground text-right">Amount</TableHead>
  //                   </TableRow>
  //                 </TableHeader>
  //                 <TableBody>
  //                   {rows.length > 0 ? (
  //                     rows.map((row, index) => (
  //                       <TableRow key={index} className="hover:bg-accent/60 transition-colors">
  //                         <TableCell className="font-medium text-foreground">{row.productName}</TableCell>
  //                         <TableCell className="text-muted-foreground">{row.description || "-"}</TableCell>
  //                         <TableCell className="text-right text-foreground">{row.rate || "$0.00"}</TableCell>
  //                         <TableCell className="text-right text-foreground">{row.qty || "1"}</TableCell>
  //                         <TableCell className="text-right font-medium text-foreground">
  //                           {row.amount || (row.rate * (row.qty || 1))}
  //                         </TableCell>
  //                       </TableRow>
  //                     ))
  //                   ) : (
  //                     <TableRow>
  //                       <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
  //                         No items in this invoice
  //                       </TableCell>
  //                     </TableRow>
  //                   )}
  //                 </TableBody>
  //               </Table>
  //             </div>
  //           </div>

  //           {/* Totals Section */}
  //           {rows.length > 0 && (
  //             <div className="px-8 py-6 bg-muted/50 border-t border-border">
  //               <div className="flex justify-end">
  //                 <div className="w-80">
  //                   <div className="space-y-3">
  //                     <div className="flex justify-between py-2">
  //                       <span className="text-muted-foreground">Subtotal:</span>
  //                       <span className="font-medium text-foreground">{formatCurrency(subtotal)}</span>
  //                     </div>
  //                     <div className="flex justify-between py-2">
  //                       <span className="text-muted-foreground">Tax Rate ({taxRate}%):</span>
  //                       <span className="font-medium text-foreground">{formatCurrency(taxTotal)}</span>
  //                     </div>
  //                     <Separator />
  //                     <div className="flex justify-between pt-2">
  //                       <span className="text-lg font-semibold text-foreground">Total Amount:</span>
  //                       <span className="text-2xl font-bold text-orange-600">{formatCurrency(totalAmount)}</span>
  //                     </div>
  //                   </div>
  //                 </div>
  //               </div>
  //             </div>
  //           )}

  //           {/* Client Note */}
  //           {clientNote && (
  //             <div className="px-8 py-6 border-t border-border bg-card">
  //               <h4 className="font-semibold text-foreground mb-2">Notes</h4>
  //               <p className="text-sm text-muted-foreground">{clientNote}</p>
  //             </div>
  //           )}

  //           {/* Footer */}
  //           <div className="px-8 py-6 bg-muted/50 border-t border-border">
  //             <div className="text-center">
  //               <p className="text-xs text-muted-foreground">
  //                 Thank you for your business! Payment is due within 30 days.
  //               </p>
  //               <p className="text-xs text-muted-foreground/70 mt-2">
  //                 For any questions regarding this invoice, please contact our support team.
  //               </p>
  //             </div>
  //           </div>
  //         </div>
  //       </div>

  //       {/* Footer Buttons */}
  //       <div className="flex items-center justify-end gap-3 px-6 py-4 bg-card border-t border-border shrink-0">
  //         <Button
  //           variant="outline"
  //           onClick={onClose}
  //           className="gap-2"
  //         >
  //           Close
  //         </Button>
  //         <Button
  //           onClick={onSave}
  //           className="bg-orange-600 hover:bg-orange-700 text-white gap-2"
  //         >
  //           <Send className="h-4 w-4" />
  //           Send Invoice
  //         </Button>
  //       </div>
  //     </div>
  //   </div>
  // );
};

export default PreviewDrawer;