// // FolderTreeView.tsx (Separate Component File)
// import React, { useState, useEffect } from "react";
// import {
//   Button,
//   Typography,
//   Box,
//   Paper,
//   IconButton,
//   Menu,
//   MenuItem,
//   Alert,
//   Dialog,
//   DialogTitle,
//   DialogContent,
//   TextField,
//   DialogActions,
//   Chip,
//   Tooltip,
//   Checkbox,
//   TableCell,
//   TableHead,
//   TableRow,
//   TableBody,
//   Table,
//   TableContainer,
// } from "@mui/material";
// import CloseIcon from "@mui/icons-material/Close";
// import customCss from "./docuseal-dark-theme.css";
// import { DocusealBuilder } from "@docuseal/react";
// import MoreVertIcon from "@mui/icons-material/MoreVert";
// import DeleteIcon from "@mui/icons-material/Delete";
// import DriveFileMoveIcon from "@mui/icons-material/DriveFileMove";
// import FileUploadDrawer from "./drawers/FileUploadDrawer";
// import CreteFolderDrawer from "./drawers/CreteFolderDrawer";
// import FolderUploadDrawer from "./drawers/FolderUploadDrawer";
// import RenameDrawer from "./drawers/RenameDrawer";
// import MoveDrawer from "./drawers/MoveDrawer";
// import {
//   Folder as FolderIcon,
//   InsertDriveFile as FileIcon,
//   Lock as LockIcon,
//   LockOpen as LockOpenIcon,
// } from "@mui/icons-material";
// import axios from "axios";
// import UploadFileIcon from "@mui/icons-material/UploadFile";
// import DriveFolderUploadIcon from "@mui/icons-material/DriveFolderUpload";
// import { Eye, PenTool, Stamp, Lock } from "lucide-react";
// import {
//   Folder as FolderClosedIcon,
//   FolderOpen as FolderOpenIcon,
// } from "lucide-react";
// import CheckCircleIcon from "@mui/icons-material/CheckCircle";
// import HighlightOffIcon from "@mui/icons-material/HighlightOff";
// import CancelIcon from "@mui/icons-material/Cancel";
// import DownloadIcon from "@mui/icons-material/Download";
// import { toast } from "react-toastify";
// import {
//   FaFilePdf,
//   FaFileWord,
//   FaFileExcel,
//   FaFileImage,
//   FaFileAlt,
// } from "react-icons/fa";
// import { AiFillFileUnknown } from "react-icons/ai";
// import * as XLSX from "xlsx";

// import {
//   accountDocsAPI,
//   folderManagementAPI,
//   accountsAPI,
//   docAPI,
//   invoiceAPI,
// } from "../../../services/api";

// export const FolderTreeView = ({ accountId }) => {
//   const [clientEmail, setClientEmail] = useState("");
//   const [expandedFolders, setExpandedFolders] = useState({});
//   const [menuAnchorEl, setMenuAnchorEl] = useState(null);
//   const [selectedFolderForMenu, setSelectedFolderForMenu] = useState(null);
//   const [newFolderDrawerOpen, setNewFolderDrawerOpen] = useState(null);
//   const [folderUploaDrawerOpen, setFolderUploaDrawerOpen] = useState(null);
//   const [renameDrawer, SetRenameDrawer] = useState(null);
//   const [fileUploadDrawerOpen, setFileUploadDrawerOpen] = useState(null);
//   const [moveDrawerOpen, setMoveDrawerOpen] = useState(null);
//   const [description, setDescription] = useState("");
//   const [openApprovalDialog, setOpenApprovalDialog] = useState(false);
//   const [folderTree, setFolderTree] = useState([]);
//   const [selectedItem, setSelectedItem] = useState("");
//   const [token, setToken] = useState("");
//   const [showBuilderFor, setShowBuilderFor] = useState(null);
//   const [openDialog, setOpenDialog] = useState(false);
//   const [selectedItems, setSelectedItems] = useState(new Set());
//   const [selectAll, setSelectAll] = useState(false);
//   const [bulkMoveDrawerOpen, setBulkMoveDrawerOpen] = useState(false);
//   const [bulkLockDialogOpen, setBulkLockDialogOpen] = useState(false);
//   const [bulkOperationLoading, setBulkOperationLoading] = useState(false);
//   const [openTemplateDialog, setOpenTemplateDialog] = useState(false);
//   const [selectedFileUrl, setSelectedFileUrl] = useState("");
//   const [selectedFileName, setSelectedFileName] = useState("");
//   const [openFileViewer, setOpenFileViewer] = useState(false);
//   const [openExcelDialog, setOpenExcelDialog] = useState(false);
//   const [openWordDialog, setOpenWordDialog] = useState(false);
//   const [openTextDialog, setOpenTextDialog] = useState(false);
//   const [textContent, setTextContent] = useState("");
//   const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
//   const [selectedDoc, setSelectedDoc] = useState(null);
//   const [invoiceList, setInvoiceList] = useState([]);
//   const [selectedInvoices, setSelectedInvoices] = useState([]);
//   const [emails, setEmails] = useState([]);
//   const [sending, setSending] = useState(false);
//   const [error, setError] = useState("");

//   const SIGN_STATUSES = [
//     "sendForSignature",
//     "pendingSignature",
//     "signatureCompleted",
//   ];

//   const statusTextMap = {
//     sendForSignature: "Send for Sign",
//     pendingSignature: "Waiting for Signature",
//     signatureCompleted: "Signature Received",
//   };

//   const INVOICE_LOCK_STATUSES = ["pendingpayment", "paymentcompleted"];

//   const invoiceStatusTextMap = {
//     pendingpayment: "Pending Payment",
//     paymentcompleted: "Payment Completed",
//   };

//   const APPROVAL_STATUSES = [
//     "sendForApproval",
//     "pendingApproval",
//     "canceledApproval",
//     "approvalCompleted",
//   ];

//   const approvalStatusTextMap = {
//     sendForApproval: "Send for Approval",
//     pendingApproval: "Waiting for Approval",
//     canceledApproval: "Canceled Approval",
//     approvalCompleted: "Approval Completed",
//   };

//   const SIGNATURE_API = process.env.REACT_APP_ESIGNATURE_API;

//   // Fetch account details - Using accountsAPI
//   const fetchAccountDetails = async () => {
//     try {
//       const res = await accountsAPI.getAccountById(accountId);
//       console.log("accounts details", res.data);
//       const email = res.data?.contacts?.[0]?.contact?.email;
//       setClientEmail(email);
//       console.log("Client Email:", email);
//     } catch (err) {
//       console.error("Error fetching account details:", err);
//     }
//   };

//   // Fetch folder tree - Using accountDocsAPI
//   const fetchFolderTree = async () => {
//     try {
//       const res = await accountDocsAPI.listFoldersAndFiles(accountId);
//       console.log("Folder tree data:", res?.data?.contents);
//       setFolderTree(res?.data?.contents || []);
//     } catch (err) {
//       console.error(err);
//       console.log("error list", err);
//       setError("Error fetching folder tree");
//     }
//   };

//   // Fetch emails - Using accountsAPI
//   const fetchEmails = async () => {
//     try {
//       const res = await accountsAPI.getAccountContactEmails(accountId);
//       setEmails(res.data.emails);
//       console.log("Fetched emails:", res.data.emails);
//     } catch (err) {
//       console.error("Error fetching emails:", err);
//     }
//   };

//   // Fetch invoices - Using API call (if you have an invoice API, use that)
//   const fetchInvoices = async () => {
//     try {
//       const res = await invoiceAPI.getPendingInvoicesByAccountId(accountId);

//       const invoices = res.data?.invoice || [];

//       setInvoiceList(invoices);
//     } catch (err) {
//       console.error("Error fetching invoices", err);
//     }
//   };

//   useEffect(() => {
//     if (accountId) {
//       fetchAccountDetails();
//       fetchFolderTree();
//       fetchEmails();
//     }
//   }, [accountId]);

//   useEffect(() => {
//     if (invoiceDialogOpen) fetchInvoices();
//   }, [invoiceDialogOpen]);

//   // Helper functions
//   const getAllChildrenPaths = (item) => {
//     const paths = [item.path];
//     if (item.children && item.children.length > 0) {
//       item.children.forEach((child) => {
//         paths.push(...getAllChildrenPaths(child));
//       });
//     }
//     return paths;
//   };

//   const handleSelectItem = (path) => {
//     setSelectedItems((prev) => {
//       const newSet = new Set(prev);
//       if (newSet.has(path)) {
//         newSet.delete(path);
//       } else {
//         newSet.add(path);
//       }
//       return newSet;
//     });
//   };

//   const handleFolderSelect = (item) => {
//     const allChildPaths = getAllChildrenPaths(item);
//     setSelectedItems((prev) => {
//       const newSet = new Set(prev);
//       const allSelected = allChildPaths.every((path) => newSet.has(path));
//       if (allSelected) {
//         allChildPaths.forEach((path) => newSet.delete(path));
//       } else {
//         allChildPaths.forEach((path) => newSet.add(path));
//       }
//       return newSet;
//     });
//   };

//   const isFolderPartiallySelected = (item) => {
//     const allChildPaths = getAllChildrenPaths(item);
//     const selectedCount = allChildPaths.filter((path) =>
//       selectedItems.has(path),
//     ).length;
//     return selectedCount > 0 && selectedCount < allChildPaths.length;
//   };

//   const handleSelectAll = () => {
//     if (selectAll) {
//       setSelectedItems(new Set());
//     } else {
//       const allPaths = new Set();
//       const collectPaths = (items) => {
//         items.forEach((item) => {
//           allPaths.add(item.path);
//           if (item.children && item.children.length > 0) {
//             collectPaths(item.children);
//           }
//         });
//       };
//       collectPaths(folderTree);
//       setSelectedItems(allPaths);
//     }
//     setSelectAll(!selectAll);
//   };

//   const toggleFolder = (path, isReadOnly) => {
//     setExpandedFolders((prev) => ({
//       ...prev,
//       [path]: !prev[path],
//     }));
//   };

//   const handleMenuOpen = (event, folder) => {
//     event.stopPropagation();
//     setMenuAnchorEl(event.currentTarget);
//     setSelectedFolderForMenu(folder);
//   };

//   const handleMenuClose = () => {
//     setMenuAnchorEl(null);
//   };

//   // Update status - Using accountDocsAPI
//   const updateStatus = async (
//     item,
//     statusType,
//     newValue,
//     approvalId = null,
//     esignRequestId = null,
//   ) => {
//     try {
//       if (!item?.path) return alert("Invalid item selected");

//       const body = {
//         targetPath: item.path,
//         status: {
//           [statusType]: newValue,
//           ...(approvalId && { approvalId }),
//           ...(esignRequestId && { esignRequestId }),
//         },
//       };

//       const res = await accountDocsAPI.updateStatus(body);

//       if (res.status === 200 || res.status === 201) {
//         toast.success(res.data.message || "Status updated successfully");
//         fetchFolderTree();
//       } else {
//         toast.error(res.data.error || "Failed to update status");
//       }
//     } catch (err) {
//       console.error("Error updating status:", err);
//       toast.error("Error updating status");
//     }
//   };

//   // Toggle read-only - Using accountDocsAPI
//   const toggleReadOnly = async (item) => {
//     try {
//       const newStatus = !item.meta.readOnly;

//       const body =
//         item.type === "folder"
//           ? { folderPath: item.path, readOnly: newStatus }
//           : { filePath: item.path, readOnly: newStatus };

//       const res =
//         item.type === "folder"
//           ? await accountDocsAPI.setFolderReadOnly(body)
//           : await accountDocsAPI.setFileReadOnly(body);

//       if (res.status === 200 || res.status === 201) {
//         fetchFolderTree();
//         if (item.type === "folder" && newStatus) {
//           setExpandedFolders((prev) => {
//             const updated = { ...prev };
//             delete updated[item.path];
//             return updated;
//           });
//         }
//         handleMenuClose();
//         toast.success(res.data.message || "Updated successfully");
//       } else {
//         toast.error("Error: " + (res.data.error || "Failed to update"));
//       }
//     } catch (err) {
//       console.error(err);
//       toast.error("Failed to update read-only status");
//     }
//   };

//   // Trash item - Using accountDocsAPI
//   const trashItem = async (item) => {
//     if (!item?.path) return alert("Invalid path");
//     const confirmTrash = window.confirm(
//       `Are you sure you want to move "${item.name}" to Trash?`,
//     );
//     if (!confirmTrash) return;

//     try {
//       const response = await accountDocsAPI.trashItem({
//         targetPath: item.path,
//         trashedBy: "Admin",
//       });

//       if (response.data?.success) {
//         toast.success(response.data.message || "Moved to trash");
//         setTimeout(() => {
//           fetchFolderTree();
//         }, 500);
//       } else {
//         toast.error(response.data?.message || "Failed to move to trash");
//       }
//     } catch (err) {
//       console.error("Error trashing item:", err);
//       toast.error("Error moving item to trash");
//     }
//     handleMenuClose();
//   };

//   // Delete item - Using accountDocsAPI
//   const deleteItem = async (item) => {
//     if (!item?.path) return alert("Invalid path");
//     const confirmDelete = window.confirm(
//       `Are you sure you want to delete "${item.name}"? This cannot be undone!`,
//     );
//     if (!confirmDelete) return;

//     try {
//       const response = await accountDocsAPI.deleteItem({
//         targetPath: item.path,
//       });

//       if (response.data?.success) {
//         toast.success(response.data.message);
//         setTimeout(() => {
//           fetchFolderTree();
//         }, 800);
//       } else {
//         toast.error(response.data?.message || "Failed to delete");
//       }
//     } catch (err) {
//       console.error("Error deleting item:", err);
//       toast.error("Error deleting file or folder");
//     }
//     handleMenuClose();
//   };

//   // Bulk trash - Using accountDocsAPI
//   const handleBulkTrash = async () => {
//     if (selectedItems.size === 0) {
//       toast.warning("Please select items to move to trash");
//       return;
//     }

//     const confirmTrash = window.confirm(
//       `Are you sure you want to move ${selectedItems.size} item(s) to trash?`,
//     );
//     if (!confirmTrash) return;

//     setBulkOperationLoading(true);
//     try {
//       const paths = Array.from(selectedItems);
//       const response = await accountDocsAPI.bulkTrashItems({
//         targetPaths: paths,
//         trashedBy: "Admin",
//       });

//       if (response.data?.success) {
//         toast.success(
//           `${response.data.trashedItems?.length || selectedItems.size} item(s) moved to trash successfully`,
//         );
//         if (response.data.failedItems?.length > 0) {
//           toast.warning(`${response.data.failedItems.length} item(s) failed`);
//         }
//         setSelectedItems(new Set());
//         fetchFolderTree();
//       } else {
//         toast.error(response.data?.message || "Failed to trash items");
//       }
//     } catch (err) {
//       console.error("Bulk trash error:", err);
//       toast.error("Error moving items to trash: " + err.message);
//     } finally {
//       setBulkOperationLoading(false);
//     }
//   };

//   // Bulk delete - Using accountDocsAPI
//   const handleBulkDelete = async () => {
//     if (selectedItems.size === 0) {
//       toast.warning("Please select items to delete");
//       return;
//     }

//     const confirmDelete = window.confirm(
//       `Are you sure you want to delete ${selectedItems.size} item(s)? This cannot be undone!`,
//     );
//     if (!confirmDelete) return;

//     setBulkOperationLoading(true);
//     try {
//       const paths = Array.from(selectedItems);
//       const response = await accountDocsAPI.bulkDeleteItems({ paths });

//       if (response.data?.success) {
//         toast.success(
//           `${response.data.summary?.success || selectedItems.size} item(s) deleted successfully`,
//         );
//         if (response.data.errors?.length > 0) {
//           toast.warning(
//             `${response.data.errors.length} item(s) failed to delete`,
//           );
//         }
//         setSelectedItems(new Set());
//         fetchFolderTree();
//       } else {
//         toast.error(response.data?.message || "Failed to delete items");
//       }
//     } catch (err) {
//       console.error("Bulk delete error:", err);
//       toast.error("Error deleting items: " + err.message);
//     } finally {
//       setBulkOperationLoading(false);
//     }
//   };

//   // Bulk lock/unlock - Using accountDocsAPI
//   const handleBulkLock = async (lockStatus) => {
//     if (selectedItems.size === 0) {
//       toast.warning("Please select items to lock/unlock");
//       return;
//     }

//     setBulkOperationLoading(true);
//     try {
//       const paths = Array.from(selectedItems);
//       const response = await accountDocsAPI.bulkSetReadOnly({
//         paths,
//         readOnly: lockStatus === "lock",
//       });

//       if (response.data?.success) {
//         toast.success(
//           `${response.data.summary?.success || selectedItems.size} item(s) ${lockStatus === "lock" ? "locked" : "unlocked"} successfully`,
//         );
//         setSelectedItems(new Set());
//         fetchFolderTree();
//         setBulkLockDialogOpen(false);
//       } else {
//         toast.error(
//           response.data?.message || `Failed to ${lockStatus} items`,
//         );
//       }
//     } catch (err) {
//       console.error("Bulk lock error:", err);
//       toast.error(`Error ${lockStatus}ing items`);
//     } finally {
//       setBulkOperationLoading(false);
//     }
//   };

//   // Bulk download - Using accountDocsAPI
//   const handleBulkDownload = async () => {
//     if (selectedItems.size === 0) {
//       toast.warning("Please select items to download");
//       return;
//     }

//     setBulkOperationLoading(true);
//     try {
//       const paths = Array.from(selectedItems);
//       const response = await accountDocsAPI.downloadItems({ paths });

//       // Handle blob response
//       const blob = response.data;
//       const url = window.URL.createObjectURL(blob);
//       const a = document.createElement("a");
//       a.href = url;
//       a.download = `selected_items_${new Date().getTime()}.zip`;
//       document.body.appendChild(a);
//       a.click();
//       a.remove();
//       window.URL.revokeObjectURL(url);
//       toast.success("Download started");
//     } catch (err) {
//       console.error("Bulk download error:", err);
//       toast.error("Failed to download items");
//     } finally {
//       setBulkOperationLoading(false);
//     }
//   };

//   // Handle file click - Using accountDocsAPI to remove new tag
//   const handleFileClick = async (fullPath, fileName, meta = {}) => {
//     try {
//       if (meta.readOnly) {
//         alert("This file is locked and cannot be opened.");
//         return;
//       }

//       // Remove "New" tag if present
//       if (
//         meta.tags?.some((tag) => tag.isSystemTag && tag.tagName === "New")
//       ) {
//         await accountDocsAPI.removeNewTag({ filePath: fullPath });
//         await fetchFolderTree();
//       }

//       const fileUrl = `${process.env.REACT_APP_FOLDER_MANAGEMENT}uploads/accounts/${fullPath}`;
//       const extension = fileName.split(".").pop().toLowerCase();

//       if (extension === "xls" || extension === "xlsx") {
//         setSelectedFileUrl(fileUrl);
//         setSelectedFileName(fileName);
//         setOpenExcelDialog(true);
//         return;
//       }

//       if (extension === "doc" || extension === "docx") {
//         setSelectedFileUrl(fileUrl);
//         setSelectedFileName(fileName);
//         setOpenWordDialog(true);
//         return;
//       }

//       if (extension === "txt") {
//         const res = await fetch(fileUrl);
//         const text = await res.text();
//         setTextContent(text);
//         setSelectedFileName(fileName);
//         setOpenTextDialog(true);
//         return;
//       }

//       setSelectedFileUrl(fileUrl);
//       setSelectedFileName(fileName);
//       setOpenFileViewer(true);
//     } catch (error) {
//       console.error("Error opening/downloading file:", error);
//     }
//   };

//   // Toggle sign status
//   const toggleSignStatus = async (item) => {
//     try {
//       const fileUrl = `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${item.path}`;
//       const fileName = item.name;
//       const res = await fetch(
//         `${SIGNATURE_API}api/generate-token?url=${encodeURIComponent(fileUrl)}&name=${encodeURIComponent(fileName)}&accountId=${accountId}`,
//       );
//       const data = await res.json();
//       console.log("token data", data);
//       setToken(data.token);
//       setShowBuilderFor(item);
//       setOpenDialog(true);
//     } catch (err) {
//       console.error(err);
//     }
//   };

//   // Cancel signature
//   const cancelSignature = async (item) => {
//     try {
//       await axios.delete(
//         `${SIGNATURE_API}signature/cancel/${item.meta.esignRequestId}`,
//         {
//           data: {
//             folder: item.meta.folder,
//             name: item.meta.name,
//           },
//         },
//       );
//       alert("Signature request cancelled.");
//       fetchFolderTree();
//     } catch (err) {
//       console.error(err);
//       alert("Failed to cancel signature");
//     }
//   };

//   // Toggle approval status
//   const toggleApprovalStatus = (item) => {
//     handleMenuClose();
//     setSelectedItem(item);
//     setOpenApprovalDialog(true);
//   };

//   // Handle cancel approval
//   const handleCancelApproval = async (item) => {
//     try {
//       const res = await accountDocsAPI.toggleApproval({
//         approvalId: item.meta?.approvalId,
//         filePath: item.path,
//         action: "cancel",
//       });

//       if (res.status === 200 || res.status === 201) {
//         alert("Approval Request Cancelled");
//         fetchFolderTree();
//       } else {
//         throw new Error("Cancel failed");
//       }
//     } catch (err) {
//       alert("Cancel request failed");
//     }
//   };
//   const FILE_URL = process.env.REACT_APP_FOLDER_MANAGEMENT;
//   // Handle request approval
//   const handleRequestApproval = async () => {
//     if (!selectedItem) return;

//     try {
//       setSending(true);
//       const fileUrl = `${FILE_URL}/uploads/accounts/${selectedItem.path}`;

//       const payload = {
//         filePath: selectedItem.path,
//         action: "send",
//         accountId,
//         filename: selectedItem.name,
//         fileUrl,
//         clientEmail,
//         description,
//       };

//       const res = await accountDocsAPI.toggleApproval(payload);

//       if (res.status === 200 || res.status === 201) {
//         alert(`Approval request sent to ${clientEmail}`);
//         handleCloseDialog();
//         fetchFolderTree();
//       } else {
//         throw new Error(res.data?.error || "Failed to send approval");
//       }
//     } catch (error) {
//       console.error("Approval request failed:", error);
//       alert("Failed to send approval.");
//     } finally {
//       setSending(false);
//     }
//   };

//   // Handle invoice lock
//   const toggleInvoiceLock = async (item) => {
//     const filePath = item.path;
//     const invoiceIds = item.meta?.invoiceLock || [];
//     const isLocked = item.meta?.lockInvoiceStatus === "pendingpayment";

//     if (isLocked) {
//       if (!invoiceIds.length) {
//         toast.error("No invoice mapped!");
//         return;
//       }

//       try {
//         await accountDocsAPI.lockUnlockInvoice({
//           filePath,
//           invoiceIds,
//           action: "unlock",
//         });
//         toast.success("Invoice unlocked");
//         fetchFolderTree();
//       } catch (err) {
//         toast.error("Unlock failed");
//       }
//       return;
//     }

//     try {
//       const res = await invoiceAPI.getPendingInvoicesByAccountId(accountId);

//       const pendingInvoices = res.data?.invoice || [];

//       if (pendingInvoices.length === 0) {
//         toast.info("No pending invoices available");
//         return;
//       }

//       setInvoiceList(pendingInvoices);
//       setSelectedDoc(item);
//       setInvoiceDialogOpen(true);
//     } catch (error) {
//       toast.error("Failed to fetch invoices");
//       console.error(error);
//     }
//   };

//   const handleSubmit = () => {
//     if (selectedInvoices.length === 0) {
//       toast.warning("Select at least one invoice");
//       return;
//     }
//     confirmInvoiceLock(selectedInvoices);
//   };

//   const confirmInvoiceLock = async (invoiceIds) => {
//     try {
//       await accountDocsAPI.lockUnlockInvoice({
//         filePath: selectedDoc.path,
//         invoiceIds,
//         action: "lock",
//       });
//       toast.success("Invoice locked successfully");
//       setInvoiceDialogOpen(false);
//       fetchFolderTree();
//     } catch (err) {
//       toast.error("Lock failed");
//       console.log(err);
//     }
//   };

//   const handleCloseDialog = () => {
//     setOpenApprovalDialog(false);
//     setDescription("");
//     setSelectedItem(null);
//   };

//   const handleDownload = async (item) => {
//     try {
//       const response = await accountDocsAPI.downloadItems({
//         paths: item.path,
//       });
//       const blob = response.data;
//       const url = window.URL.createObjectURL(blob);
//       const a = document.createElement("a");
//       a.href = url;
//       a.download = item.name || "download";
//       document.body.appendChild(a);
//       a.click();
//       a.remove();
//       window.URL.revokeObjectURL(url);
//     } catch (err) {
//       console.error("Download error:", err);
//     }
//   };

//   const getFileIcon = (fileName) => {
//     const ext = fileName.split(".").pop().toLowerCase();
//     switch (ext) {
//       case "pdf":
//         return <FaFilePdf color="#d32f2f" size={18} />;
//       case "jpg":
//       case "jpeg":
//       case "png":
//       case "gif":
//         return <FaFileImage color="#1976d2" size={18} />;
//       case "doc":
//       case "docx":
//         return <FaFileWord color="#1565c0" size={18} />;
//       case "xls":
//       case "xlsx":
//         return <FaFileExcel color="#2e7d32" size={18} />;
//       case "txt":
//       case "md":
//         return <FaFileAlt color="#616161" size={18} />;
//       default:
//         return <AiFillFileUnknown color="#757575" size={18} />;
//     }
//   };

//   const formatUploadedAt = (dateValue) => {
//     if (!dateValue) return "";
//     if (
//       typeof dateValue === "string" &&
//       /^[A-Z]{3}-\d{2} \d{4}$/.test(dateValue)
//     ) {
//       return dateValue;
//     }
//     const date = new Date(dateValue);
//     if (isNaN(date)) return dateValue;
//     return date
//       .toLocaleDateString("en-US", {
//         month: "short",
//         day: "2-digit",
//         year: "numeric",
//       })
//       .toUpperCase()
//       .replace(",", "")
//       .replace(" ", "-");
//   };

//   const getStatusChip = (meta, isFolder) => {
//     if (isFolder) return null;
//     const chips = [];

//     if (SIGN_STATUSES.includes(meta.signStatus)) {
//       let color = "default";
//       if (meta.signStatus === "pendingSignature") color = "warning";
//       if (meta.signStatus === "signatureCompleted") color = "success";
//       chips.push(
//         <Chip
//           key="signChip"
//           label={statusTextMap[meta.signStatus]}
//           size="small"
//           variant="outlined"
//           color={color}
//         />,
//       );
//     }

//     if (APPROVAL_STATUSES.includes(meta.authStatus)) {
//       let color = "default";
//       if (meta.authStatus === "pendingApproval") color = "warning";
//       if (meta.authStatus === "approvalCompleted") color = "success";
//       if (meta.authStatus === "canceledApproval") color = "error";

//       if (meta.authStatus === "canceledApproval" && meta.cancelReason) {
//         chips.push(
//           <Tooltip
//             key="approvalCanceledChip"
//             title={meta.cancelReason}
//             placement="top-end"
//           >
//             <Chip
//               label="Approval Canceled"
//               size="small"
//               variant="outlined"
//               color="error"
//               sx={{ cursor: "pointer" }}
//             />
//           </Tooltip>,
//         );
//       } else {
//         chips.push(
//           <Chip
//             key="approvalChip"
//             label={approvalStatusTextMap[meta.authStatus]}
//             size="small"
//             variant="outlined"
//             color={color}
//           />,
//         );
//       }
//     }

//     if (INVOICE_LOCK_STATUSES.includes(meta.lockInvoiceStatus)) {
//       let color = "default";
//       if (meta.lockInvoiceStatus === "pendingpayment") color = "warning";
//       if (meta.lockInvoiceStatus === "paymentcompleted") color = "success";
//       chips.push(
//         <Chip
//           key="invoiceLockChip"
//           label={invoiceStatusTextMap[meta.lockInvoiceStatus]}
//           size="small"
//           variant="outlined"
//           color={color}
//         />,
//       );
//     }

//     if (chips.length === 0) return null;
//     return <Box sx={{ display: "flex", gap: 1 }}>{chips}</Box>;
//   };

//   const getFolderCounts = (folder) => {
//     let fileCount = 0;
//     let folderCount = 0;

//     if (folder.children && folder.children.length > 0) {
//       folder.children.forEach((child) => {
//         if (child.type === "folder") {
//           folderCount += 1;
//           const subCounts = getFolderCounts(child);
//           fileCount += subCounts.fileCount;
//           folderCount += subCounts.folderCount;
//         } else {
//           fileCount += 1;
//         }
//       });
//     }
//     return { fileCount, folderCount };
//   };

//   const findNewSystemTag = (item) => {
//     const newTag = item.meta?.tags?.find(
//       (tag) => tag.isSystemTag && tag.tagName === "New",
//     );
//     if (newTag) return newTag;

//     if (item.children && item.children.length > 0) {
//       for (const child of item.children) {
//         const childTag = findNewSystemTag(child);
//         if (childTag) return childTag;
//       }
//     }
//     return null;
//   };

//   const renderTableRows = (items, level = 0, parentPath = "") => {
//     const sortedItems = [...items].sort((a, b) => {
//       if (a.type === "folder" && b.type !== "folder") return -1;
//       if (a.type !== "folder" && b.type === "folder") return 1;
//       return a.name.localeCompare(b.name);
//     });

//     return sortedItems.map((item) => {
//       const fullPath = item.path;
//       const meta = item.meta || {};
//       const isFolder = item.type === "folder";
//       const { folderCount, fileCount } = isFolder
//         ? getFolderCounts(item)
//         : { folderCount: 0, fileCount: 0 };
//       const isSelected = selectedItems.has(fullPath);
//       const isPartiallySelected = isFolder
//         ? isFolderPartiallySelected(item)
//         : false;
//       const inheritedNewTag = isFolder ? findNewSystemTag(item) : null;

//       const handleSafeFileClick = () => {
//         if (meta.readOnly) {
//           alert("This file is locked and cannot be opened.");
//           return;
//         }
//         if (!isFolder) {
//           handleFileClick(fullPath, item.name, meta);
//         }
//       };

//       return (
//         <React.Fragment key={fullPath}>
//           <TableRow
//             sx={{
//               backgroundColor: level % 2 === 0 ? "#fafafa" : "white",
//               "&:hover": { backgroundColor: "#f5f5f5" },
//             }}
//           >
//             <TableCell sx={{ width: "50px", paddingLeft: 2 }}>
//               {isFolder ? (
//                 <Checkbox
//                   size="small"
//                   checked={isSelected}
//                   indeterminate={isPartiallySelected}
//                   onChange={() => handleFolderSelect(item)}
//                 />
//               ) : (
//                 <Checkbox
//                   size="small"
//                   checked={isSelected}
//                   onChange={() => handleSelectItem(fullPath)}
//                 />
//               )}
//             </TableCell>

//             <TableCell sx={{ paddingLeft: level * 4 + 2 }}>
//               <Box sx={{ display: "flex", alignItems: "center" }}>
//                 {isFolder ? (
//                   <>
//                     <IconButton
//                       size="small"
//                       onClick={() => toggleFolder(fullPath, meta.readOnly)}
//                       disabled={meta.readOnly}
//                       sx={{ mr: 0.5 }}
//                     >
//                       {expandedFolders[fullPath] ? (
//                         <FolderOpenIcon color="#1976d2" />
//                       ) : (
//                         <FolderClosedIcon color="#757575" />
//                       )}
//                     </IconButton>
//                     <Typography
//                       variant="body2"
//                       sx={{
//                         ml: 0.5,
//                         fontWeight: "medium",
//                         color: meta.readOnly ? "#999" : "inherit",
//                         cursor: "pointer",
//                       }}
//                       onClick={() => toggleFolder(fullPath, meta.readOnly)}
//                     >
//                       {item.name}
//                       {inheritedNewTag && (
//                         <Chip
//                           label={inheritedNewTag.tagName}
//                           size="small"
//                           sx={{
//                             backgroundColor: inheritedNewTag.tagColour,
//                             color: "#fff",
//                             height: 18,
//                             fontSize: "0.7rem",
//                             ml: 0.8,
//                           }}
//                         />
//                       )}
//                       {meta.readOnly && (
//                         <Typography
//                           component="span"
//                           variant="caption"
//                           sx={{ color: "error.main", ml: 1 }}
//                         >
//                           (Locked)
//                         </Typography>
//                       )}
//                     </Typography>
//                   </>
//                 ) : (
//                   <>
//                     <Box sx={{ mr: 1 }}>{getFileIcon(item.name)}</Box>
//                     <Box sx={{ display: "flex", flexDirection: "column" }}>
//                       <Typography
//                         variant="body2"
//                         sx={{
//                           color: meta.readOnly ? "#999" : "#1976d2",
//                           textDecoration: meta.readOnly
//                             ? "none"
//                             : "underline",
//                           cursor: meta.readOnly ? "not-allowed" : "pointer",
//                         }}
//                         onClick={handleSafeFileClick}
//                       >
//                         {item.name}
//                         {meta.readOnly && (
//                           <Typography
//                             component="span"
//                             variant="caption"
//                             sx={{ color: "error.main", ml: 1 }}
//                           >
//                             (Locked)
//                           </Typography>
//                         )}
//                         {meta.tags?.map((tag, index) => (
//                           <Chip
//                             key={index}
//                             label={tag.tagName}
//                             size="small"
//                             sx={{
//                               backgroundColor: tag.tagColour || "#e0e0e0",
//                               color: "#fff",
//                               height: 18,
//                               fontSize: "0.7rem",
//                               ml: 0.5,
//                             }}
//                           />
//                         ))}
//                       </Typography>
//                     </Box>
//                   </>
//                 )}
//               </Box>
//             </TableCell>
//             <TableCell>
//               <Typography variant="caption" sx={{ ml: 1, color: "gray" }}>
//                 ({folderCount} folders, {fileCount} files)
//               </Typography>
//             </TableCell>
//             <TableCell>
//               <Box sx={{ mt: 0.5 }}>{getStatusChip(meta, isFolder)}</Box>
//             </TableCell>
//             <TableCell>
//               <Typography variant="caption" sx={{ fontWeight: "bold" }}>
//                 {formatUploadedAt(meta.uploadedAt)}
//               </Typography>
//             </TableCell>
//             <TableCell>
//               <Typography variant="caption" sx={{ fontWeight: "bold" }}>
//                 {meta.uploadedBy}
//               </Typography>
//             </TableCell>
//             <TableCell align="right">
//               <IconButton
//                 size="small"
//                 onClick={(e) => handleMenuOpen(e, { ...item, fullPath })}
//               >
//                 <MoreVertIcon />
//               </IconButton>
//             </TableCell>
//           </TableRow>

//           {isFolder &&
//             expandedFolders[fullPath] &&
//             item.children &&
//             item.children.length > 0 &&
//             renderTableRows(item.children, level + 1, fullPath)}
//         </React.Fragment>
//       );
//     });
//   };

//   return (
//     <Box sx={{ margin: "auto", p: 3 }}>
//       {/* Action Buttons */}
//       <Box sx={{ p: 3, maxWidth: "1000px", mx: "auto" }}>
//         <Box
//           sx={{
//             display: "flex",
//             flexDirection: { xs: "column", sm: "row" },
//             gap: 1,
//             maxWidth: "600px",
//             width: "100%",
//             mx: "auto",
//             my: 3,
//           }}
//         >
//           <Button
//             variant="contained"
//             fullWidth
//             startIcon={<FolderIcon />}
//             onClick={() => {
//               setNewFolderDrawerOpen(true);
//               handleMenuClose();
//             }}
//           >
//             Create Folder
//           </Button>

//           <Button
//             variant="contained"
//             fullWidth
//             startIcon={<UploadFileIcon />}
//             onClick={() => setFileUploadDrawerOpen(true)}
//           >
//             Upload File
//           </Button>

//           <Button
//             variant="contained"
//             fullWidth
//             startIcon={<DriveFolderUploadIcon />}
//             onClick={() => setFolderUploaDrawerOpen(true)}
//           >
//             Upload Folder
//           </Button>
//         </Box>

//         {/* Bulk Operations Toolbar */}
//         {selectedItems.size > 0 && (
//           <Paper
//             elevation={2}
//             sx={{
//               p: 2,
//               mb: 3,
//               bgcolor: "#e3f2fd",
//               display: "flex",
//               alignItems: "center",
//               justifyContent: "space-between",
//               flexWrap: "wrap",
//               gap: 1,
//             }}
//           >
//             <Typography variant="subtitle1" fontWeight="bold">
//               {selectedItems.size} item(s) selected
//             </Typography>

//             <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
//               <Button
//                 variant="contained"
//                 size="small"
//                 startIcon={<DriveFileMoveIcon />}
//                 onClick={() => setBulkMoveDrawerOpen(true)}
//                 disabled={bulkOperationLoading}
//               >
//                 Move
//               </Button>

//               <Button
//                 variant="contained"
//                 size="small"
//                 startIcon={<LockIcon />}
//                 onClick={() => setBulkLockDialogOpen(true)}
//                 disabled={bulkOperationLoading}
//               >
//                 Lock/Unlock
//               </Button>

//               <Button
//                 variant="contained"
//                 color="secondary"
//                 size="small"
//                 startIcon={<DeleteIcon />}
//                 onClick={handleBulkTrash}
//                 disabled={bulkOperationLoading}
//               >
//                 Delete
//               </Button>

//               <Button
//                 variant="contained"
//                 color="primary"
//                 size="small"
//                 startIcon={<DownloadIcon />}
//                 onClick={handleBulkDownload}
//                 disabled={bulkOperationLoading}
//               >
//                 Download
//               </Button>

//               <Button
//                 variant="outlined"
//                 size="small"
//                 onClick={() => setSelectedItems(new Set())}
//                 disabled={bulkOperationLoading}
//               >
//                 Clear Selection
//               </Button>
//             </Box>
//           </Paper>
//         )}

//         {/* Drawers */}
//         <FileUploadDrawer
//           isOpen={fileUploadDrawerOpen}
//           onClose={() => setFileUploadDrawerOpen(false)}
//           folderTree={folderTree}
//           fetchFolderTree={() => fetchFolderTree(accountId)}
//           accountId={accountId}
//           selectedFolderForMenu={selectedFolderForMenu}
//         />

//         <CreteFolderDrawer
//           isOpen={newFolderDrawerOpen}
//           onClose={() => {
//             setNewFolderDrawerOpen(false);
//           }}
//           folderTree={folderTree}
//           fetchFolderTree={() => fetchFolderTree(accountId)}
//           accountId={accountId}
//           selectedFolderForMenu={selectedFolderForMenu}
//         />

//         <FolderUploadDrawer
//           isOpen={folderUploaDrawerOpen}
//           onClose={() => setFolderUploaDrawerOpen(false)}
//           folderTree={folderTree}
//           fetchFolderTree={() => fetchFolderTree(accountId)}
//           selectedFolderForMenu={selectedFolderForMenu}
//         />

//         <MoveDrawer
//           isOpen={moveDrawerOpen}
//           onClose={() => {
//             setMoveDrawerOpen(false);
//           }}
//           folderTree={folderTree}
//           fetchFolderTree={() => fetchFolderTree(accountId)}
//           selectedFolderForMenu={selectedFolderForMenu}
//         />

//         <RenameDrawer
//           isOpen={renameDrawer}
//           onClose={() => {
//             SetRenameDrawer(false);
//           }}
//           folderTree={folderTree}
//           fetchFolderTree={() => fetchFolderTree(accountId)}
//           selectedFolderForMenu={selectedFolderForMenu}
//         />
//         {/* 🔴 Bulk Move Drawer */}
//         <MoveDrawer
//           isOpen={bulkMoveDrawerOpen}
//           onClose={() => setBulkMoveDrawerOpen(false)}
//           folderTree={folderTree}
//           fetchFolderTree={fetchFolderTree}
//           // Bulk mode props
//           isBulkOperation={true}
//           selectedPaths={Array.from(selectedItems)} // Array of selected paths
//           onMoveComplete={(targetPath) => {
//             // Optional callback after successful move
//             console.log("Bulk move completed to:", targetPath);
//             setSelectedItems(new Set()); // Clear selection
//           }}
//         />
//       </Box>

//       {/* Folder Explorer */}

//       <Paper elevation={3} sx={{ p: 2, mt: 3 }}>
//         <Typography variant="h6" gutterBottom>
//           📜 Folder Explorer
//         </Typography>

//         {folderTree && folderTree.length > 0 ? (
//           <>
//             <TableContainer>
//               <Table size="small">
//                 <TableHead>
//                   <TableRow>
//                     <TableCell sx={{ width: "50px" }}>
//                       <Checkbox
//                         checked={selectAll}
//                         indeterminate={selectedItems.size > 0 && !selectAll}
//                         onChange={handleSelectAll}
//                       />
//                     </TableCell>
//                     <TableCell>Name</TableCell>
//                     <TableCell>Content</TableCell>
//                     <TableCell>Status</TableCell>
//                     <TableCell>Uploaded</TableCell>
//                     <TableCell>User</TableCell>
//                     <TableCell align="right">Actions</TableCell>
//                   </TableRow>
//                 </TableHead>
//                 <TableBody>{renderTableRows(folderTree)}</TableBody>
//               </Table>
//             </TableContainer>
//           </>
//         ) : (
//           <Typography sx={{ p: 2, textAlign: "center" }}>
//             {/* Loading folder data... */}
//           </Typography>
//         )}
//       </Paper>
//       {/* 🔴 Bulk Lock Dialog */}
//       <Dialog
//         open={bulkLockDialogOpen}
//         onClose={() => setBulkLockDialogOpen(false)}
//       >
//         <DialogTitle>Lock/Unlock Selected Items</DialogTitle>
//         <DialogContent>
//           <Typography>
//             Do you want to lock or unlock the {selectedItems.size} selected
//             item(s)?
//           </Typography>
//         </DialogContent>
//         <DialogActions>
//           <Button onClick={() => setBulkLockDialogOpen(false)}>Cancel</Button>
//           <Button
//             onClick={() => handleBulkLock("unlock")}
//             color="primary"
//             disabled={bulkOperationLoading}
//           >
//             Unlock
//           </Button>
//           <Button
//             onClick={() => handleBulkLock("lock")}
//             color="warning"
//             variant="contained"
//             disabled={bulkOperationLoading}
//           >
//             Lock
//           </Button>
//         </DialogActions>
//       </Dialog>

//       <Dialog
//         open={openDialog}
//         onClose={() => setOpenDialog(false)}
//         fullWidth
//         maxWidth="lg"
//       >
//         <DialogTitle>
//           {/* {items.name} */}
//           {selectedFolderForMenu?.name || "Document"}
//           <IconButton
//             aria-label="close"
//             onClick={() => setOpenDialog(false)}
//             style={{ position: "absolute", right: 8, top: 8 }}
//           >
//             <CloseIcon />
//           </IconButton>
//         </DialogTitle>

//         <DialogContent dividers>
//           {token && showBuilderFor && (
//             <DocusealBuilder
//               token={token}
//               customCss={customCss}
//               onComplete={() => {
//                 console.log("DocuSeal finished sending document");
//                 setShowBuilderFor(null);
//                 setOpenDialog(false);
//               }}
//             />
//           )}
//         </DialogContent>
//       </Dialog>

//       <Dialog
//         open={openApprovalDialog}
//         onClose={handleCloseDialog}
//         fullWidth
//         maxWidth="sm"
//       >
//         <DialogTitle>Request Approval</DialogTitle>
//         <DialogContent>
//           <TextField
//             multiline
//             rows={4}
//             fullWidth
//             value={description}
//             onChange={(e) => setDescription(e.target.value)}
//             placeholder="Type a short description or note..."
//           />
//         </DialogContent>
//         <DialogActions>
//           <Button onClick={handleCloseDialog}>Cancel</Button>
//           <Button
//             variant="contained"
//             color="primary"
//             onClick={handleRequestApproval}
//             // disabled={!description.trim()}
//             disabled={!description.trim() || sending}
//           >
//             Send
//           </Button>
//         </DialogActions>
//       </Dialog>
//       <Menu
//         anchorEl={menuAnchorEl}
//         open={Boolean(menuAnchorEl)}
//         onClose={handleMenuClose}
//         anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
//         transformOrigin={{ vertical: "top", horizontal: "right" }}
//       >
//         {(() => {
//           if (!selectedFolderForMenu) return null;

//           const item = selectedFolderForMenu;
//           const isFolder = item.type === "folder";
//           const isLocked = item?.meta?.readOnly === true;

//           // Determine doc category (adjust this logic if needed)
//           const path = item.path.toLowerCase();
//           let docType = "client"; // default
//           if (path.includes("firm")) docType = "firm";
//           if (path.includes("private")) docType = "private";
//           const PROTECTED_FOLDERS = [
//             "Client Uploaded Documents",
//             "Firm Documents Shared with Client",
//             "Private",
//           ];
//           const isProtectedFolder =
//             isFolder && PROTECTED_FOLDERS.includes(item.name);

//           const menuItems = [];

//           // -------------------------------
//           // 📁 FOLDER TYPE
//           // -------------------------------
//           if (isFolder) {
//             if (docType === "client") {
//               menuItems.push(
//                 {
//                   icon: <FolderIcon />,
//                   label: "New Folder",
//                   action: () => setNewFolderDrawerOpen(true),
//                 },
//                 {
//                   icon: <DriveFileMoveIcon />,
//                   label: "Edit",
//                   action: () => SetRenameDrawer(true),
//                 },
//                 {
//                   icon: <DriveFileMoveIcon />,
//                   label: "Move",
//                   action: () => setMoveDrawerOpen(true),
//                 },
//                 {
//                   icon: <DeleteIcon />,
//                   label: "Delete",
//                   // action: () => deleteItem(item),
//                   action: () => trashItem(item),
//                   disabled: isProtectedFolder,
//                 },
//                 {
//                   icon: <DownloadIcon />,
//                   label: "Download",
//                   action: () => handleDownload(item),
//                 },
//                 {
//                   icon: <UploadFileIcon />,
//                   label: "New File",
//                   action: () => setFileUploadDrawerOpen(true),
//                 },
//                 {
//                   icon: <DriveFolderUploadIcon />,
//                   label: "Upload Folder",
//                   action: () => setFolderUploaDrawerOpen(true),
//                 },
//                 {
//                   icon: <LockIcon />,
//                   label: isLocked ? "Unlock" : "Lock",
//                   action: () => toggleReadOnly(item),
//                 },
//               );
//             } else if (docType === "firm") {
//               menuItems.push(
//                 {
//                   icon: <FolderIcon />,
//                   label: "New Folder",
//                   action: () => setNewFolderDrawerOpen(true),
//                 },
//                 {
//                   icon: <DriveFileMoveIcon />,
//                   label: "Edit",
//                   action: () => SetRenameDrawer(true),
//                 },
//                 {
//                   icon: <DriveFileMoveIcon />,
//                   label: "Move",
//                   action: () => setMoveDrawerOpen(true),
//                 },
//                 {
//                   icon: <UploadFileIcon />,
//                   label: "New File",
//                   action: () => setFileUploadDrawerOpen(true),
//                 },
//                 {
//                   icon: <DownloadIcon />,
//                   label: "Download",
//                   action: () => handleDownload(item),
//                 },
//                 {
//                   icon: <DriveFolderUploadIcon />,
//                   label: "Upload Folder",
//                   action: () => setFolderUploaDrawerOpen(true),
//                 },
//                 {
//                   icon: <DeleteIcon />,
//                   label: "Delete",
//                   // action: () => deleteItem(item),
//                   action: () => trashItem(item),
//                   disabled: isProtectedFolder,
//                 },
//               );
//             } else if (docType === "private") {
//               menuItems.push(
//                 {
//                   icon: <FolderIcon />,
//                   label: "New Folder",
//                   action: () => setNewFolderDrawerOpen(true),
//                 },
//                 {
//                   icon: <UploadFileIcon />,
//                   label: "New File",
//                   action: () => setFileUploadDrawerOpen(true),
//                 },
//                 {
//                   icon: <DriveFileMoveIcon />,
//                   label: "Move",
//                   action: () => setMoveDrawerOpen(true),
//                 },
//                 {
//                   icon: <DriveFileMoveIcon />,
//                   label: "Edit",
//                   action: () => SetRenameDrawer(true),
//                 },
//                 {
//                   icon: <DeleteIcon />,
//                   label: "Delete",
//                   //action: () => deleteItem(item),
//                   action: () => trashItem(item),
//                   disabled: isProtectedFolder,
//                 },
//                 {
//                   icon: <DownloadIcon />,
//                   label: "Download",
//                   action: () => handleDownload(item),
//                 },
//               );
//             }
//           }

//           // -------------------------------
//           // 📄 FILE TYPE
//           // -------------------------------
//           else {
//             if (docType === "client") {
//               menuItems.push(
//                 {
//                   icon: <DriveFileMoveIcon />,
//                   label: "Edit",
//                   action: () => SetRenameDrawer(true),
//                 },
//                 {
//                   icon: <DriveFileMoveIcon />,
//                   label: "Move",
//                   action: () => setMoveDrawerOpen(true),
//                 },
//                 {
//                   icon: <LockIcon />,
//                   label: isLocked ? "Unlock" : "Lock",
//                   action: () => toggleReadOnly(item),
//                 },
//                 {
//                   icon: <DeleteIcon />,
//                   label: "Delete",
//                   //action: () => deleteItem(item),
//                   action: () => trashItem(item),
//                 },
//                 {
//                   icon: <DownloadIcon />,
//                   label: "Download",
//                   action: () => handleDownload(item),
//                 },
//               );
//             } else if (docType === "firm") {
//               const currentStatus =
//                 item.meta?.signStatus || "sendForSignature";
//               const approvalStatus =
//                 item.meta?.authStatus || "sendForApproval";
//               const invoiceStatus = item.meta?.lockInvoiceStatus;

//               const isSignatureDisabled =
//                 currentStatus === "pendingSignature" ||
//                 currentStatus === "signatureCompleted";

//               const isApprovalCompleted =
//                 approvalStatus === "approvalCompleted";
//               // const isApprovalPending = approvalStatus === "pendingApproval";
//               const isApprovalCanceled =
//                 approvalStatus === "canceledApproval";

//               let invoiceLabel = "Lock Invoice";
//               if (invoiceStatus === "pendingpayment")
//                 invoiceLabel = "Unlock Invoice";
//               if (invoiceStatus === "paymentcompleted" || !invoiceStatus)
//                 invoiceLabel = "Lock Invoice";

//               menuItems.push(
//                 {
//                   icon: <DriveFileMoveIcon />,
//                   label: "Edit",
//                   action: () => SetRenameDrawer(true),
//                 },
//                 {
//                   icon: <DriveFileMoveIcon />,
//                   label: "Move",
//                   action: () => setMoveDrawerOpen(true),
//                 },
//               );
//               // SIGNATURE MENU
//               if (currentStatus === "pendingSignature") {
//                 menuItems.push({
//                   icon: <CancelIcon />,
//                   label: "Cancel Signature Request",
//                   action: () => cancelSignature(item),
//                 });
//               } else {
//                 menuItems.push({
//                   icon: <PenTool size={16} />,
//                   label: statusTextMap[currentStatus],
//                   action: () => toggleSignStatus(item),
//                   disabled: isSignatureDisabled,
//                 });
//               }

//               // ---------------- APPROVAL MENU LOGIC ----------------
//               if (approvalStatus === "sendForApproval") {
//                 menuItems.push({
//                   icon: <Stamp size={16} />,
//                   label: "Send For Approval",
//                   action: () => toggleApprovalStatus(item),
//                   // action: () => handleOpenApprovalDialog(item),
//                 });
//               }

//               if (approvalStatus === "pendingApproval") {
//                 menuItems.push({
//                   icon: <CancelIcon />,
//                   label: "Cancel Approval Request",
//                   action: () => handleCancelApproval(item),
//                 });
//               }

//               if (isApprovalCompleted) {
//                 menuItems.push({
//                   icon: <Stamp size={16} />,
//                   label: "Approved",
//                   disabled: true,
//                 });
//               }

//               if (isApprovalCanceled) {
//                 menuItems.push({
//                   icon: <Stamp size={16} />,
//                   label: "Approval Canceled",
//                   disabled: true,
//                 });
//               }

//               // ---------------- INVOICE LOCK ----------------
//               menuItems.push({
//                 icon:
//                   invoiceStatus === "pendingpayment" ? (
//                     <LockOpenIcon />
//                   ) : (
//                     <LockIcon />
//                   ),
//                 label: invoiceLabel,
//                 action: () => toggleInvoiceLock(item),
//               });

//               // ---------------- DELETE ----------------
//               menuItems.push({
//                 icon: <DeleteIcon />,
//                 label: "Delete",
//                 //action: () => deleteItem(item),
//                 action: () => trashItem(item),
//               });
//               menuItems.push({
//                 icon: <DownloadIcon />,
//                 label: "Download",
//                 action: () => handleDownload(item),
//               });
//             } else if (docType === "private") {
//               menuItems.push(
//                 {
//                   icon: <DriveFileMoveIcon />,
//                   label: "Edit",
//                   action: () => SetRenameDrawer(true),
//                 },
//                 {
//                   icon: <DeleteIcon />,
//                   label: "Delete",
//                   // action: () => deleteItem(item),
//                   action: () => trashItem(item),
//                 },
//                 {
//                   icon: <DownloadIcon />,
//                   label: "Download",
//                   action: () => handleDownload(item),
//                 },
//                 {
//                   icon: <DriveFileMoveIcon />,
//                   label: "Move",
//                   action: () => setMoveDrawerOpen(true),
//                 },
//               );
//             }
//           }

//           return menuItems.map(({ icon, label, action, disabled }) => (
//             <MenuItem
//               key={label}
//               disabled={(label !== "Unlock" && isLocked) || disabled}
//               // disabled={label !== "Unlock" && isLocked} // allow unlock even if locked
//               onClick={() => {
//                 action();
//                 handleMenuClose();
//               }}
//               sx={{ fontSize: "0.8rem", py: 0.5 }}
//             >
//               {React.cloneElement(icon, { sx: { mr: 0.5, fontSize: 16 } })}
//               {label}
//             </MenuItem>
//           ));
//         })()}
//       </Menu>
//       <Dialog
//         open={invoiceDialogOpen}
//         onClose={() => setInvoiceDialogOpen(false)}
//         fullWidth
//         maxWidth="md"
//       >
//         <DialogTitle>Select Invoices To Lock</DialogTitle>

//         <DialogContent dividers>
//           {invoiceList.length === 0 && (
//             <Typography textAlign="center" color="text.secondary" p={2}>
//               No invoices found
//             </Typography>
//           )}

//           <Box sx={{ overflowX: "auto", mt: 1 }}>
//             <Table sx={{ minWidth: 650 }}>
//               <TableHead>
//                 <TableRow>
//                   <TableCell>Select</TableCell>
//                   <TableCell>Invoice #</TableCell>
//                   <TableCell>Description</TableCell>
//                   <TableCell>Created At</TableCell>
//                   <TableCell>Amount</TableCell>
//                 </TableRow>
//               </TableHead>

//               <TableBody>
//                 {invoiceList.length === 0 ? (
//                   <TableRow>
//                     <TableCell colSpan={5}>No invoices found.</TableCell>
//                   </TableRow>
//                 ) : (
//                   invoiceList.map((inv) => {
//                     const id = inv._id;
//                     const checked = selectedInvoices.includes(id);

//                     return (
//                       <TableRow
//                         key={id}
//                         hover
//                         sx={{
//                           cursor: "pointer",
//                           bgcolor: checked ? "#e3f2fd" : "inherit",
//                         }} // optional: highlight selected
//                         onClick={() => {
//                           setSelectedInvoices((prev) => {
//                             const updated = prev.includes(id)
//                               ? prev.filter((x) => x !== id)
//                               : [...prev, id];

//                             console.log("Selected invoices:", updated); // <-- log here
//                             return updated;
//                           });
//                         }}
//                       >
//                         <TableCell>
//                           <Checkbox checked={checked} />
//                         </TableCell>
//                         <TableCell>{inv.invoicenumber}</TableCell>
//                         <TableCell>{inv.description || "—"}</TableCell>
//                         <TableCell>
//                           {new Date(inv.createdAt).toLocaleDateString()}
//                         </TableCell>
//                         <TableCell>₹{inv.summary?.total}</TableCell>
//                       </TableRow>
//                     );
//                   })
//                 )}
//               </TableBody>
//             </Table>
//           </Box>
//         </DialogContent>

//         <DialogActions>
//           <Button onClick={() => setInvoiceDialogOpen(false)}>Cancel</Button>
//           <Button variant="contained" onClick={handleSubmit}>
//             Lock Invoice
//           </Button>
//         </DialogActions>
//       </Dialog>
//       <Dialog
//         open={openFileViewer}
//         onClose={() => setOpenFileViewer(false)}
//         fullWidth
//         maxWidth="lg" // Adjust size as needed (sm, md, lg, xl)
//       >
//         <DialogTitle
//           sx={{
//             m: 0,
//             p: 2,
//             display: "flex",
//             justifyContent: "space-between",
//             alignItems: "center",
//           }}
//         >
//           <Typography variant="h6" component="div">
//             {selectedFileName}
//           </Typography>
//           <IconButton
//             aria-label="close"
//             onClick={() => setOpenFileViewer(false)}
//             sx={{ color: (theme) => theme.palette.grey[500] }}
//           >
//             <CloseIcon />
//           </IconButton>
//         </DialogTitle>

//         <DialogContent
//           dividers
//           sx={{ p: 0, height: "80vh", overflow: "hidden" }}
//         >
//           <Box
//             sx={{
//               width: "100%",
//               height: "100%",
//               display: "flex",
//               justifyContent: "center",
//               alignItems: "center",
//               bgcolor: "#f5f5f5",
//             }}
//           >
//             {/* The iframe will handle PDFs, Images, and Text files.
//           Browsers will automatically use their built-in viewers.
//       */}
//             <iframe
//               src={selectedFileUrl}
//               title="File Preview"
//               width="100%"
//               height="100%"
//               style={{ border: "none" }}
//             />
//           </Box>
//         </DialogContent>
//       </Dialog>
//       <Dialog
//         open={openWordDialog}
//         onClose={() => setOpenWordDialog(false)}
//         maxWidth="lg"
//         fullWidth
//       >
//         {/* <DialogTitle>{selectedFileName}</DialogTitle> */}
//         <DialogTitle
//           sx={{
//             m: 0,
//             p: 2,
//             display: "flex",
//             justifyContent: "space-between",
//             alignItems: "center",
//           }}
//         >
//           <Typography variant="h6" component="div">
//             {selectedFileName}
//           </Typography>
//           <IconButton
//             aria-label="close"
//             onClick={() => setOpenWordDialog(false)}
//             sx={{ color: (theme) => theme.palette.grey[500] }}
//           >
//             <CloseIcon />
//           </IconButton>
//         </DialogTitle>
//         <DialogContent>
//           <iframe
//             src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(selectedFileUrl)}`}
//             width="100%"
//             height="600px"
//             title="Word Viewer"
//           />
//         </DialogContent>
//       </Dialog>

//       <Dialog
//         open={openTextDialog}
//         onClose={() => setOpenTextDialog(false)}
//         maxWidth="md"
//         fullWidth
//       >
//         {/* <DialogTitle>{selectedFileName}</DialogTitle> */}
//         <DialogTitle
//           sx={{
//             m: 0,
//             p: 2,
//             display: "flex",
//             justifyContent: "space-between",
//             alignItems: "center",
//           }}
//         >
//           <Typography variant="h6" component="div">
//             {selectedFileName}
//           </Typography>
//           <IconButton
//             aria-label="close"
//             onClick={() => setOpenTextDialog(false)}
//             sx={{ color: (theme) => theme.palette.grey[500] }}
//           >
//             <CloseIcon />
//           </IconButton>
//         </DialogTitle>
//         <DialogContent>
//           <pre style={{ whiteSpace: "pre-wrap" }}>{textContent}</pre>
//         </DialogContent>
//       </Dialog>
//       <Dialog
//         open={openExcelDialog}
//         onClose={() => setOpenExcelDialog(false)}
//         maxWidth="lg"
//         fullWidth
//       >
//         <DialogTitle
//           sx={{
//             display: "flex",
//             alignItems: "center",
//             justifyContent: "space-between",
//           }}
//         >
//           <Typography>{selectedFileName}</Typography>
//           <IconButton
//             aria-label="close"
//             onClick={() => setOpenExcelDialog(false)}
//             sx={{ color: (theme) => theme.palette.grey[500] }}
//           >
//             <CloseIcon />
//           </IconButton>
//         </DialogTitle>
//         <DialogContent>
//           <iframe
//             src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(selectedFileUrl)}`}
//             width="100%"
//             height="600px"
//             title="Excel Viewer"
//           />
//         </DialogContent>
//       </Dialog>
//       <Dialog
//         open={openTemplateDialog}
//         onClose={() => setOpenTemplateDialog(false)}
//         maxWidth="lg"
//         fullWidth
//       >
//         <DialogTitle>
//           {/* {items.name} */}
//           <IconButton
//             aria-label="close"
//             onClick={() => setOpenTemplateDialog(false)}
//             style={{ position: "absolute", right: 8, top: 8 }}
//           >
//             <CloseIcon />
//           </IconButton>
//         </DialogTitle>
//         <DialogContent sx={{ height: "80vh" }}>
//           {token ? (
//             <DocusealBuilder
//               token={token}
//               onComplete={() => {
//                 console.log("Template edited");
//                 setOpenTemplateDialog(false);
//               }}
//             />
//           ) : (
//             <p>Loading template...</p>
//           )}
//         </DialogContent>
//       </Dialog>
//     </Box>
//   );
// };

// FolderTreeView.jsx
import React, { useState, useEffect, useMemo, useRef } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import RecordLink from "../../../components/RecordLink";
import { ancestorPaths, withQuery } from "../../../lib/recordLinks";
import customCss from "./docuseal-dark-theme.css";
import { DocusealBuilder } from "@docuseal/react";
import {
  MoreVertical,
  Folder as FolderIcon,
  Lock,
  Unlock,
  Upload,
  FolderUp,
  Trash2,
  Move,
  Download,
  CheckCircle,
  XCircle,
  CancelCircle,
  Eye,
  PenTool,
  Stamp,
  X,
  ChevronRight,
  ChevronDown,
  Pencil,
  FileText,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { History } from "lucide-react";
import {
  FaFilePdf,
  FaFileWord,
  FaFileExcel,
  FaFileImage,
  FaFileAlt,
} from "react-icons/fa";
import { AiFillFileUnknown } from "react-icons/ai";
import { useToastContext } from "../../../context/ToastContext";

// shadcn/ui imports
import { Button } from "../../../components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import { Checkbox } from "../../../components/ui/checkbox";

import { Label } from "../../../components/ui/label";
import { Badge } from "../../../components/ui/badge";
import { Textarea } from "../../../components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../../components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../../components/ui/table";
import { ScrollArea } from "../../../components/ui/scroll-area";
import { Separator } from "../../../components/ui/separator";
import { useNavigate } from "react-router-dom"; // add to your existing react-router-dom import
import { useCallback } from "react";           // add to your existing react import
import { useDownloadTask } from "../../../hooks/useDownloadTask";
import { useLeaveGuard } from "../../../hooks/useLeaveGuard";
import { DownloadProgressPanel } from "./DownloadProgressPanel";
// Custom Drawers (keep as is)
import FileUploadDrawer from "./drawers/FileUploadDrawer";
import CreateFolderDrawer from "./drawers/CreteFolderDrawer";
import FolderUploadDrawer from "./drawers/FolderUploadDrawer";
import { sendResultToast } from "./sendResult";
import { signStartErrorToast } from "./signStartError";
import { cancelRequest, cancelResultToast } from "./cancelSignature";
import { signerFields, DATE_FORMAT } from "./signerFields";
import RenameDrawer from "./drawers/RenameDrawer";
import MoveDrawer from "./drawers/MoveDrawer";

// API imports
import {
  accountDocsAPI,
  accountsAPI,
  invoiceAPI,
  esignAPI,
} from "../../../services/api";
import { useAutoRefresh } from "../../../hooks/useAutoRefresh";
import { keepIfSame, QUICK_INTERVAL_MS } from "../../../lib/autoRefresh";
import axios from "axios";
// Custom CSS
import "./docuseal-dark-theme.css";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../../components/ui/dropdown-menu";
import { useConfirm } from "../../../components/ConfirmDialogContext";
import { Avatar, AvatarFallback } from "../../../components/ui/avatar";
import { useAuth } from "../../../context/AuthContext";
import {
  Search,
  RefreshCw,
  Settings,
  Monitor,
  Globe,
  Loader2,
} from "lucide-react";
import DocumentViewer from "./DocumentViewer";
import { ActionInProgressDialog } from "./drawers/useActionGuard";
import { StickyNote } from "lucide-react";
import FileDescriptionDialog from "./FileNotesDialog"; // adjust path
// import FileNotesDialog from "./FileNotesDialog"; // adjust path
// import { Avatar, AvatarFallback } from "../../../components/ui/avatar";
// import { Badge } from "../../../components/ui/badge";
export const FolderTreeView = ({ accountId, templateAction = null }) => {
  const confirm = useConfirm();
  const { tenantId } = useAuth();
  const { showToast } = useToastContext();
  const {user}=useAuth();
  const [clientEmail, setClientEmail] = useState("");
  const [expandedFolders, setExpandedFolders] = useState({});
  const [menuAnchorEl, setMenuAnchorEl] = useState(null);
  const [selectedFolderForMenu, setSelectedFolderForMenu] = useState(null);
  const [newFolderDrawerOpen, setNewFolderDrawerOpen] = useState(null);
  const [folderUploaDrawerOpen, setFolderUploaDrawerOpen] = useState(null);
  const [renameDrawer, SetRenameDrawer] = useState(null);
  const [fileUploadDrawerOpen, setFileUploadDrawerOpen] = useState(null);
  const [moveDrawerOpen, setMoveDrawerOpen] = useState(null);
  const [bulkMoveDrawerOpen, setBulkMoveDrawerOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [openApprovalDialog, setOpenApprovalDialog] = useState(false);
  const [folderTree, setFolderTree] = useState([]);
  const [descriptionFile, setDescriptionFile] = useState(null);
// const [notesFile, setNotesFile] = useState(null);

// // Notes are for internal staff only. The backend enforces this as well.
// const NOTE_ROLES = ["admin", "team_member"];
// const canManageNotes = NOTE_ROLES.includes(String(user?.role || "").toLowerCase());
  // v1.85.0: a folder opened from a link (right-click → new tab on its name)
  // arrives as ?folder=<path>; once the tree has loaded it is shown expanded,
  // with every folder above it, and scrolled into view.
  const location = useLocation();
  const [searchParams] = useSearchParams();
    const navigate = useNavigate();

  // Bulk and single downloads both go through this - see useDownloadTask.js.
  const download = useDownloadTask((paths, config) =>
    accountDocsAPI.downloadItems({ paths }, config),
  );

  // The confirmation shown when something would interrupt a download:
  // { title, description, terminateLabel, onStop }. null = not showing.
  const [downloadInterrupt, setDownloadInterrupt] = useState(null);

  // Runs `action` straight away when nothing is downloading. Otherwise asks
  // first: "Continue downloading" drops the action, "Stop download" cancels
  // the download and then carries the action out.
  const guardDuringDownload = useCallback(
    (label, action) => {
      if (!download.isBusy()) {
        action();
        return;
      }
      setDownloadInterrupt({
        title: "Download in progress",
        description: `Your documents are still downloading. ${label} will stop the download, and the file will not be saved.`,
        terminateLabel: "Stop download",
        onStop: () => {
          download.cancel();
          action();
        },
      });
    },
    [download],
  );

  // Tab close / reload gets the browser's prompt; in-app links get ours.
  useLeaveGuard(download.isActive, (to) => {
    setDownloadInterrupt({
      title: "Leave while downloading?",
      description:
        "Your documents are still downloading. Leaving this page will stop the download.",
      terminateLabel: "Stop and leave",
      onStop: () => {
        download.cancel();
        navigate(to);
      },
    });
  });

  // Closing the panel mid-download asks; closing a finished one just closes.
  const handleCloseDownloadPanel = () => {
    if (!download.isBusy()) {
      download.dismiss();
      return;
    }
    setDownloadInterrupt({
      title: "Close the download?",
      description:
        "Your documents are still downloading. Closing this panel will stop the download.",
      terminateLabel: "Stop download",
      onStop: () => {
        download.cancel();
        download.dismiss();
      },
    });
  };
  const linkedFolder = searchParams.get("folder");
  const openedFolderRef = useRef(null);

  useEffect(() => {
    if (!linkedFolder || folderTree.length === 0) return;
    if (openedFolderRef.current === linkedFolder) return;
    openedFolderRef.current = linkedFolder;

    setExpandedFolders((prev) => {
      const next = { ...prev };
      ancestorPaths(linkedFolder).forEach((p) => {
        next[p] = true;
      });
      return next;
    });

    setTimeout(() => {
      const target = Array.from(document.querySelectorAll("[data-folder-path]")).find(
        (el) => el.getAttribute("data-folder-path") === linkedFolder
      );
      if (target) target.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 150);
  }, [linkedFolder, folderTree]);
  const [selectedItem, setSelectedItem] = useState("");
  const [token, setToken] = useState("");

const [submitters, setSubmitters] = useState([]);

// DocuSeal draws a placed field with the FIELD's own name, not the party's
// role - which is why setting the role to "Name (email)" did not put the
// signer on the box. Predefining a Signature and a Date field per signer,
// named for them, is what makes the assignment visible once the field is
// dropped on the page. Additive: without onlyDefinedFields the admin can
// still drag any other field type.
// const builderFields = useMemo(
//   () =>
//     (submitters || []).flatMap((signer, index) => {
//       const who = signer?.name || `Signer ${index + 1}`;
//       const label = signer?.email ? `${who} (${signer.email})` : who;
//       const role = signer?.role || label;

//       return [
//         {
//           name: `Signature - ${label}`,
//           title: label,
//           type: "signature",
//           role,
//         },
//         {
//           name: `Date - ${label}`,
//           title: label,
//           type: "date",
//           role,
//         },
//       ];
//     }),
//   [submitters],
// );
// One set of fields per recipient, Date signed included - signerFields.js.
const builderFields = useMemo(() => signerFields(submitters), [submitters]);
  const [showBuilderFor, setShowBuilderFor] = useState(null);

  // The builder saves its work as a DocuSeal template and hands the template
  // back on load and on every save. We need its id to create the submission
  // ourselves - see handleSendForSignature.
  const [builderTemplateId, setBuilderTemplateId] = useState(null);
  const [isSendingSignature, setIsSendingSignature] = useState(false);

  // Off by default, so an ordinary send emails everyone at once without
  // anyone having to remember anything. Sequential is the deliberate
  // exception - the reverse of DocuSeal's own dialog, where the sequential
  // behaviour was the default and had to be unticked every time.
  const [signInOrder, setSignInOrder] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [bulkLockDialogOpen, setBulkLockDialogOpen] = useState(false);
  const [bulkOperationLoading, setBulkOperationLoading] = useState(false);
  const [openTemplateDialog, setOpenTemplateDialog] = useState(false);
  const [selectedFileUrl, setSelectedFileUrl] = useState("");
  const [selectedFileName, setSelectedFileName] = useState("");
  const [openFileViewer, setOpenFileViewer] = useState(false);
  const [openExcelDialog, setOpenExcelDialog] = useState(false);
  const [openWordDialog, setOpenWordDialog] = useState(false);
  const [wordZoom, setWordZoom] = useState(1);
  const [openTextDialog, setOpenTextDialog] = useState(false);
  const [textContent, setTextContent] = useState("");
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [invoiceList, setInvoiceList] = useState([]);
  const [selectedInvoices, setSelectedInvoices] = useState([]);
  const [emails, setEmails] = useState([]);
  const [sending, setSending] = useState(false);
  // Clicking outside these two dialogs dismissed them outright. On the
  // approval dialog that meant losing a request mid-send; on the signature
  // builder it meant discarding every field placed on the document, with
  // nothing asked and nothing said.
  const [confirmLeaveApproval, setConfirmLeaveApproval] = useState(false);
  const [confirmLeaveSignature, setConfirmLeaveSignature] = useState(false);
  const [error, setError] = useState("");

  const SIGN_STATUSES = [
    "sendForSignature",
    "pendingSignature",
    "partiallySigned",
    "signatureCompleted",
  ];

  const statusTextMap = {
    sendForSignature: "Send for Sign",
    pendingSignature: "Waiting for Signature",
    partiallySigned: "Partially Signed",
    signatureCompleted: "Signature Received",
  };

  const INVOICE_LOCK_STATUSES = ["pendingpayment", "paymentcompleted"];

  const invoiceStatusTextMap = {
    pendingpayment: "Pending Payment",
    paymentcompleted: "Payment Completed",
  };

  const APPROVAL_STATUSES = [
    "sendForApproval",
    "pendingApproval",
    "canceledApproval",
    "approvalCompleted",
  ];

  const approvalStatusTextMap = {
    sendForApproval: "Send for Approval",
    pendingApproval: "Waiting for Approval",
    canceledApproval: "Canceled Approval",
    approvalCompleted: "Approval Completed",
  };

  const SIGNATURE_API = process.env.REACT_APP_ESIGNATURE_API;

  // Fetch account details - Using accountsAPI
  const fetchAccountDetails = async () => {
    try {
      const res = await accountsAPI.getAccountById(accountId);
      console.log("accounts details", res.data);
      const email = res.data?.contacts?.[0]?.contact?.email;
      setClientEmail(email);
      console.log("Client Email:", email);
    } catch (err) {
      console.error("Error fetching account details:", err);
    }
  };
// Keep the AccountsDash "Documents" badge in sync
const broadcastNewDocsCount = async () => {
  try {
    const res = await accountDocsAPI.getNewTaggedDocs({
      params: { accountId },
    });

    const count = res?.data?.documents?.length || 0;

    window.dispatchEvent(
      new CustomEvent("new-docs-changed", {
        detail: { accountId, count },
      })
    );
  } catch (err) {
    console.error("Error refreshing new docs count:", err);
  }
};
  // Fetch folder tree - Using accountDocsAPI
  const fetchFolderTree = async () => {
    try {
      const res = await accountDocsAPI.listFoldersAndFiles(accountId);
      console.log("Folder tree data:", res?.data?.contents);
      setFolderTree(res?.data?.contents || []);
    } catch (err) {
      console.error(err);
      console.log("error list", err);
      setError("Error fetching folder tree");
    }
    finally {
      broadcastNewDocsCount();
    }
  };

  // Fetch emails - Using accountsAPI
  const fetchEmails = async () => {
    try {
      const res = await accountsAPI.getAccountContactEmails(accountId);
      setEmails(res.data.emails);
      console.log("Fetched emails:", res.data.emails);
    } catch (err) {
      console.error("Error fetching emails:", err);
    }
  };

  // Fetch invoices - Using API call
  const fetchInvoices = async () => {
    try {
      const res = await invoiceAPI.getPendingInvoicesByAccountId(accountId);
      const invoices = res.data?.invoice || [];
      setInvoiceList(invoices);
    } catch (err) {
      console.error("Error fetching invoices", err);
    }
  };

  useEffect(() => {
    if (accountId) {
      fetchAccountDetails();
      fetchFolderTree();
      fetchEmails();
    }
  }, [accountId]);

  useEffect(() => {
    if (invoiceDialogOpen) fetchInvoices();
  }, [invoiceDialogOpen]);

  // Helper functions
  const getAllChildrenPaths = (item) => {
    const paths = [item.path];
    if (item.children && item.children.length > 0) {
      item.children.forEach((child) => {
        paths.push(...getAllChildrenPaths(child));
      });
    }
    return paths;
  };

  const handleSelectItem = (path) => {
    setSelectedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(path)) {
        newSet.delete(path);
      } else {
        newSet.add(path);
      }
      return newSet;
    });
  };

  const handleFolderSelect = (item) => {
    const allChildPaths = getAllChildrenPaths(item);
    setSelectedItems((prev) => {
      const newSet = new Set(prev);
      const allSelected = allChildPaths.every((path) => newSet.has(path));
      if (allSelected) {
        allChildPaths.forEach((path) => newSet.delete(path));
      } else {
        allChildPaths.forEach((path) => newSet.add(path));
      }
      return newSet;
    });
  };

  const isFolderPartiallySelected = (item) => {
    const allChildPaths = getAllChildrenPaths(item);
    const selectedCount = allChildPaths.filter((path) =>
      selectedItems.has(path),
    ).length;
    return selectedCount > 0 && selectedCount < allChildPaths.length;
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedItems(new Set());
    } else {
      const allPaths = new Set();
      const collectPaths = (items) => {
        items.forEach((item) => {
          allPaths.add(item.path);
          if (item.children && item.children.length > 0) {
            collectPaths(item.children);
          }
        });
      };
      collectPaths(folderTree);
      setSelectedItems(allPaths);
    }
    setSelectAll(!selectAll);
  };

  const toggleFolder = (path, isReadOnly) => {
    setExpandedFolders((prev) => ({
      ...prev,
      [path]: !prev[path],
    }));
  };

  const handleMenuOpen = (event, folder) => {
    event.stopPropagation();
    setMenuAnchorEl(event.currentTarget);
    setSelectedFolderForMenu(folder);
  };

  const handleMenuClose = () => {
    setMenuAnchorEl(null);
  };

  // Toggle read-only - Using accountDocsAPI
  const toggleReadOnly = async (item) => {
    try {
      const newStatus = !item.meta.readOnly;

      const body =
        item.type === "folder"
          ? { folderPath: item.path, readOnly: newStatus }
          : { filePath: item.path, readOnly: newStatus };

      const res =
        item.type === "folder"
          ? await accountDocsAPI.setFolderReadOnly(body)
          : await accountDocsAPI.setFileReadOnly(body);

      if (res.status === 200 || res.status === 201) {
        fetchFolderTree();
        if (item.type === "folder" && newStatus) {
          setExpandedFolders((prev) => {
            const updated = { ...prev };
            delete updated[item.path];
            return updated;
          });
        }
        handleMenuClose();
        showToast({
          title: res.data.message || "Updated successfully",
          type: "success",
        });
      } else {
        showToast({
          title: "Error: " + (res.data.error || "Failed to update"),
          type: "error",
        });
      }
    } catch (err) {
      console.error(err);
      showToast({
        title: "Failed to update read-only status",
        type: "error",
      });
    }
  };

  const trashItem = async (item) => {
    if (!item?.path) return alert("Invalid path");

    confirm({
      title: "Move to Trash",
      description: `Are you sure you want to move "${item.name}" to Trash?`,
      onConfirm: async () => {
        try {
          const response = await accountDocsAPI.trashItem({
            targetPath: item.path,
            trashedBy: "Admin",
          });

          if (response.data?.success) {
            showToast({
              title: response.data.message || "Moved to trash",
              type: "success",
            });
            setTimeout(() => {
              fetchFolderTree();
            }, 500);
          } else {
            showToast({
              title: response.data?.message || "Failed to move to trash",
              type: "error",
            });
          }
        } catch (err) {
          console.error("Error trashing item:", err);
          showToast({
            title:
              err?.response?.data?.message || "Error moving item to trash",
            type: "error",
          });
        }

        handleMenuClose();
      },
    });
  };

  // Bulk trash - Using accountDocsAPI
  const handleBulkTrash = async () => {
    if (selectedItems.size === 0) {
      showToast({
        title: "Please select items to move to trash",
        type: "warning",
      });
      return;
    }

    const confirmTrash = window.confirm(
      `Are you sure you want to move ${selectedItems.size} item(s) to trash?`,
    );
    if (!confirmTrash) return;

    setBulkOperationLoading(true);
    try {
      const paths = Array.from(selectedItems);
      const response = await accountDocsAPI.bulkTrashItems({
        targetPaths: paths,
        trashedBy: "Admin",
      });

      if (response.data?.success) {
        // Report what actually happened. The count used to fall back to
        // `|| selectedItems.size`, and since a wholly failed run returns
        // trashedItems: [], `0 || 5` printed "5 item(s) moved to trash
        // successfully" alongside "5 item(s) failed" - telling the user
        // their documents were safe when nothing had moved at all. The
        // endpoint answers success:true whenever it ran, so the arrays are
        // the only reliable signal.
        const trashed = response.data.trashedItems?.length ?? 0;
        const failed = response.data.failedItems ?? [];

        if (trashed > 0) {
          showToast({
            title: `${trashed} item(s) moved to trash`,
            type: "success",
          });
        }

        if (failed.length > 0) {
          // Surface the server's reason - "Not found", a missing .meta.json
          // - instead of a bare count, so a failure can be diagnosed.
          const reason = failed[0]?.error ? ` (${failed[0].error})` : "";
          showToast({
            title: `${failed.length} item(s) could not be moved to trash${reason}`,
            type: trashed > 0 ? "warning" : "error",
          });
        }

        // Keep whatever failed selected so it can be retried; clear the rest.
        const failedPaths = new Set(failed.map((f) => f.path));
        setSelectedItems(
          new Set([...selectedItems].filter((p) => failedPaths.has(p))),
        );
        fetchFolderTree();
      } else {
        showToast({
          title: response.data?.message || "Failed to trash items",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Bulk trash error:", err);
      showToast({
        title: "Error moving items to trash: " + err.message,
        type: "error",
      });
    } finally {
      setBulkOperationLoading(false);
    }
  };

  // Bulk delete - Using accountDocsAPI
  const handleBulkDelete = async () => {
    if (selectedItems.size === 0) {
      showToast({
        title: "Please select items to delete",
        type: "warning",
      });
      return;
    }

    const confirmDelete = window.confirm(
      `Are you sure you want to delete ${selectedItems.size} item(s)? This cannot be undone!`,
    );
    if (!confirmDelete) return;

    setBulkOperationLoading(true);
    try {
      const paths = Array.from(selectedItems);
      const response = await accountDocsAPI.bulkDeleteItems({ paths });

      if (response.data?.success) {
        // Same falsy-zero trap as bulk trash: `0 || selectedItems.size`
        // reported a full success when nothing had been deleted.
        const deleted = response.data.summary?.success ?? 0;
        const errors = response.data.errors ?? [];

        if (deleted > 0) {
          showToast({
            title: `${deleted} item(s) deleted`,
            type: "success",
          });
        }

        if (errors.length > 0) {
          const reason = errors[0]?.error ? ` (${errors[0].error})` : "";
          showToast({
            title: `${errors.length} item(s) could not be deleted${reason}`,
            type: deleted > 0 ? "warning" : "error",
          });
        }

        // Leave anything that failed selected so it can be retried.
        const failedPaths = new Set(errors.map((e) => e.path));
        setSelectedItems(
          new Set([...selectedItems].filter((p) => failedPaths.has(p))),
        );
        fetchFolderTree();
      } else {
        showToast({
          title: response.data?.message || "Failed to delete items",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Bulk delete error:", err);
      showToast({
        title: "Error deleting items: " + err.message,
        type: "error",
      });
    } finally {
      setBulkOperationLoading(false);
    }
  };

  // Bulk lock/unlock - Using accountDocsAPI
  const handleBulkLock = async (lockStatus) => {
    if (selectedItems.size === 0) {
      showToast({
        title: "Please select items to lock/unlock",
        type: "warning",
      });
      return;
    }

    setBulkOperationLoading(true);
    try {
      const paths = Array.from(selectedItems);
      const response = await accountDocsAPI.bulkSetReadOnly({
        paths,
        readOnly: lockStatus === "lock",
      });

      if (response.data?.success) {
        // Same falsy-zero trap as bulk trash and bulk delete.
        const changed = response.data.summary?.success ?? 0;
        const verb = lockStatus === "lock" ? "locked" : "unlocked";

        showToast({
          title:
            changed > 0
              ? `${changed} item(s) ${verb}`
              : `No items were ${verb}`,
          type: changed > 0 ? "success" : "error",
        });

        setSelectedItems(new Set());
        fetchFolderTree();
        setBulkLockDialogOpen(false);
      } else {
        showToast({
          title: response.data?.message || `Failed to ${lockStatus} items`,
          type: "error",
        });
      }
    } catch (err) {
      console.error("Bulk lock error:", err);
      showToast({
        title: `Error ${lockStatus}ing items`,
        type: "error",
      });
    } finally {
      setBulkOperationLoading(false);
    }
  };

  const findItemByPath = (items, target) => {
    for (const item of items) {
      if (item.path === target) return item;
      if (item.children?.length) {
        const found = findItemByPath(item.children, target);
        if (found) return found;
      }
    }
    return null;
  };

  // Progress, completion and errors are shown by DownloadProgressPanel,
  // so this only works out what to download and what to call the file.
  const handleBulkDownload = () => {
    if (selectedItems.size === 0) {
      showToast({ title: "Please select items to download", type: "warning" });
      return;
    }

    const paths = Array.from(selectedItems);
    const single = paths.length === 1 ? findItemByPath(folderTree, paths[0]) : null;

    const fileName =
      single && single.type !== "folder"
        ? single.name || paths[0].split("/").pop()
        : single?.type === "folder"
          ? `${single.name}.zip`
          : `selected_items_${Date.now()}.zip`;

    guardDuringDownload("Starting a new download", () =>
      download.start({ paths, fileName, itemCount: paths.length }),
    );
  };
// const handleBulkDownload = async () => {
//   if (selectedItems.size === 0) {
//     showToast({
//       title: "Please select items to download",
//       type: "warning",
//     });
//     return;
//   }

//   setBulkOperationLoading(true);

//   try {
//     const paths = Array.from(selectedItems);

//     console.log("Downloading items:", paths);

//     // -----------------------------------
//     // SINGLE ITEM
//     // -----------------------------------
//     if (paths.length === 1) {
//       const selectedPath = paths[0];

//       // Find selected item from folder tree
//       const findItemByPath = (items) => {
//         for (const item of items) {
//           if (item.path === selectedPath) {
//             return item;
//           }

//           if (item.children?.length) {
//             const found = findItemByPath(item.children);
//             if (found) return found;
//           }
//         }

//         return null;
//       };

//       const selectedItem = findItemByPath(folderTree);

//       // If it's a single FILE
//       if (selectedItem?.type !== "folder") {
//         const response = await accountDocsAPI.downloadItems(
//           {
//             paths: [selectedPath],
//        //     accountId,
//          //   accountName,
//           },
//           {
//             responseType: "blob",
//           }
//         );

//         const blob = response.data;

//         const url = window.URL.createObjectURL(blob);
//         const a = document.createElement("a");

//         a.href = url;
//         a.download = selectedItem?.name || selectedPath.split("/").pop();

//         document.body.appendChild(a);
//         a.click();
//         a.remove();

//         window.URL.revokeObjectURL(url);

//         showToast({
//           title: "Download started",
//           type: "success",
//         });

//         return;
//       }
//     }

//     // -----------------------------------
//     // MULTIPLE ITEMS / FOLDER
//     // -----------------------------------
//     const response = await accountDocsAPI.downloadItems(
//       {
//         paths,
//        //     accountId,
//          //   accountName,
//       },
//       {
//         responseType: "blob",
//       }
//     );

//     const blob = response.data;

//     const url = window.URL.createObjectURL(blob);
//     const a = document.createElement("a");

//     a.href = url;
//     a.download = `selected_items_${Date.now()}.zip`;

//     document.body.appendChild(a);
//     a.click();
//     a.remove();

//     window.URL.revokeObjectURL(url);

//     showToast({
//       title: "Download started",
//       type: "success",
//     });
//   } catch (err) {
//     console.error("Bulk download error:", err);

//     showToast({
//       title: "Failed to download items",
//       type: "error",
//     });
//   } finally {
//     setBulkOperationLoading(false);
//   }
// };



  // Handle file click - Using accountDocsAPI to remove new tag

//   const handleFileClick = async (fullPath, fileName, meta = {}) => {
//   try {
//     console.log("File clicked:", fullPath, fileName, meta);
//     // Create VIEW audit
//     await accountDocsAPI.viewDocument({
//       filePath: fullPath,
//     });

//     // Remove "New" tag if present
//     if (meta.tags?.some((tag) => tag.isSystemTag && tag.tagName === "New")) {
//       await accountDocsAPI.removeNewTag({ filePath: fullPath });
//       await fetchFolderTree();
//     }
//  const FILE_MANAGER_BASE_URL = process.env.REACT_APP_FOLDER_MANAGEMENT;
//     const fileUrl = `${FILE_MANAGER_BASE_URL}/uploads/accounts/${fullPath}`;
//     const extension = fileName.split(".").pop().toLowerCase();

//     // Keep your existing handlers for specific file types
//     if (extension === "xls" || extension === "xlsx") {
//       setSelectedFileUrl(fileUrl);
//       setSelectedFileName(fileName);
//       setOpenExcelDialog(true);
//       return;
//     }

//     if (extension === "doc" || extension === "docx") {
//       setSelectedFileUrl(fileUrl);
//       setSelectedFileName(fileName);
//       setOpenWordDialog(true);
//       return;
//     }

//     if (extension === "txt") {
//       const res = await fetch(fileUrl);
//       const text = await res.text();
//       setTextContent(text);
//       setSelectedFileName(fileName);
//       setOpenTextDialog(true);
//       return;
//     }

//     // For all other file types, use the unified viewer with navigation
//     const allFiles = getAllFiles(folderTree);
//     const fileIndex = allFiles.findIndex(f => f.path === fullPath);
    
//     if (fileIndex !== -1) {
//       setViewerFiles(allFiles);
//       setCurrentFileIndex(fileIndex);
//       setViewerOpen(true);
//     } else {
//       // Fallback for files not in tree
//       setSelectedFileUrl(fileUrl);
//       setSelectedFileName(fileName);
//       setOpenFileViewer(true);
//     }
    
//   } catch (error) {
//     console.error("Error opening/downloading file:", error);
//     // toast.error("Failed to open file. Please try again.");
//   }
// };
const handleFileClick = async (fullPath, fileName, meta = {}) => {
  try {
    console.log("File clicked:", fullPath, fileName, meta);

    // Recording the view and clearing the "New" tag are side effects of
    // opening a document, not conditions for it. They used to be awaited
    // ahead of the viewer, inside this same try - so a 500 from /view threw,
    // execution jumped to the catch, and the document never opened at all.
    // An audit record was stopping people reading their own files.
    //
    // Both now run in their own try, after which the viewer opens regardless.
    // Same reasoning as the trash flow, where an audit failure left items
    // untrashed while reporting an error.
    try {
      await accountDocsAPI.viewDocument({
        filePath: fullPath,
      });
    } catch (auditErr) {
      console.error(
        "VIEW audit failed (document still opens):",
        auditErr?.response?.status || auditErr.message,
      );
    }

    // Remove "New" tag if present
    if (meta.tags?.some((tag) => tag.isSystemTag && tag.tagName === "New")) {
      try {
        await accountDocsAPI.removeNewTag({ filePath: fullPath });
        await fetchFolderTree();
      } catch (tagErr) {
        console.error(
          "Could not clear the New tag (document still opens):",
          tagErr?.response?.status || tagErr.message,
        );
      }
    }
    
    const FILE_MANAGER_BASE_URL = process.env.REACT_APP_FOLDER_MANAGEMENT;
    const fileUrl = `${FILE_MANAGER_BASE_URL}/uploads/accounts/${fullPath}`;
    const extension = fileName.split(".").pop().toLowerCase();

    // Keep your existing handlers for specific file types
    if (extension === "xls" || extension === "xlsx") {
      setSelectedFileUrl(fileUrl);
      setSelectedFileName(fileName);
      setOpenExcelDialog(true);
      return;
    }

    if (extension === "doc" || extension === "docx") {
      setSelectedFileUrl(fileUrl);
      setSelectedFileName(fileName);
      setOpenWordDialog(true);
      return;
    }

    if (extension === "txt") {
      const res = await fetch(fileUrl);
      const text = await res.text();
      setTextContent(text);
      setSelectedFileName(fileName);
      setOpenTextDialog(true);
      return;
    }

    // Get the current folder path from the fullPath (remove the file name)
    const currentFolderPath = fullPath.substring(0, fullPath.lastIndexOf('/'));
    
    // Get only files from the current folder
    const currentFolderFiles = getFilesFromCurrentFolder(folderTree, currentFolderPath);
    const fileIndex = currentFolderFiles.findIndex(f => f.path === fullPath);
    
    if (fileIndex !== -1) {
      setViewerFiles(currentFolderFiles);
      setCurrentFileIndex(fileIndex);
      setViewerOpen(true);
    } else {
      // Fallback for files not found in the tree.
      //
      // This used to open a dialog containing a bare <iframe src={fileUrl}>.
      // A browser will not render most types inline - docx, xlsx, heic, msg,
      // eml, rtf and zip all come back with a content type it downloads
      // rather than displays - so the dialog opened empty and a download
      // started on its own, which is not what clicking a document should do.
      //
      // Routed through DocumentViewer instead, which picks a renderer by
      // type and, for anything it genuinely cannot preview, shows the file
      // with explicit Download and Open-in-new-tab buttons. The download
      // becomes a choice rather than a surprise.
      setViewerFiles([{ name: fileName, path: fullPath, meta }]);
      setCurrentFileIndex(0);
      setViewerOpen(true);
    }
    
  } catch (error) {
    console.error("Error opening/downloading file:", error);
    // toast.error("Failed to open file. Please try again.");
  }
};

  // Send the built document out for signature.
  //
  // DocuSeal's own Send button creates the submission with whatever the
  // "Preserve order" checkbox in its dialog happens to be set to, and that
  // default - preserved - only emails the second signer once the first has
  // signed. Ordering can only be set when the submission is created, and the
  // builder exposes no way to set it, so the Send button is hidden and the
  // submission is created through our backend with order "random" instead.
  const handleSendForSignature = async () => {
    if (!builderTemplateId || isSendingSignature) return;

    if (!submitters?.length) {
      showToast({
        title: "No recipients found for this account",
        type: "error",
      });
      return;
    }

    try {
      setIsSendingSignature(true);

      // Only recipients with a field are sent to; the answer says who was
      // left out (esignature-backend v1.10.0).
      const { data } = await esignAPI.sendSubmission({
        templateId: builderTemplateId,
        submitters,
        signInOrder,
      });

      showToast(sendResultToast(data, submitters.length));

      setShowBuilderFor(null);
      setToken(null);
      setBuilderTemplateId(null);
      setSignInOrder(false);
      setOpenDialog(false);

      fetchFolderTree();
    } catch (err) {
      console.error("Send for signature error:", err);

      showToast({
        title:
          err?.response?.data?.error || "Failed to send for signature",
        type: "error",
      });
    } finally {
      setIsSendingSignature(false);
    }
  };

  // Toggle sign status
  
  const toggleSignStatus = async (item) => {
  try {
    const fileUrl = `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${item.path}`;

    const { data } = await esignAPI.generateToken({
      url: fileUrl,
      name: item.name,
      accountId,
      // Carried through so the Signatures tab can show when the document was
      // uploaded rather than repeating the request date under that heading.
      uploadedAt: item.meta?.uploadedAt || "",
    });

    console.log(data);

    setToken(data.token);
    setSubmitters(data.submitters);

    setShowBuilderFor(item);
    setOpenDialog(true);
  } catch (err) {
    console.error(err);
    showToast(signStartErrorToast(err));
  }
};

  // v1.83.0: sends the file's real name (cancelSignature.js) and shows the
  // server's reason in a toast instead of a bare browser alert.
  const cancelSignature = async (item) => {
    const req = cancelRequest(item);
    if (!req) {
      showToast(cancelResultToast({ response: { data: { error: "This document has no signature request to cancel." } } }));
      return;
    }

    try {
      const res = await esignAPI.cancelSignature(req.id, req.body);
      showToast(cancelResultToast(null, res?.data));
    } catch (err) {
      console.error(err);
      showToast(cancelResultToast(err));
    } finally {
      fetchFolderTree();
    }
  };
  // Toggle approval status
  const toggleApprovalStatus = (item) => {
    handleMenuClose();
    setSelectedItem(item);
    setOpenApprovalDialog(true);
  };

  // Handle cancel approval
  const handleCancelApproval = async (item) => {
    try {
      const res = await accountDocsAPI.toggleApproval({
        approvalId: item.meta?.approvalId,
        filePath: item.path,
        action: "cancel",
      });

      if (res.status === 200 || res.status === 201) {
        showToast({
          title: "Approval Request Cancelled",
          type: "success",
        });
        fetchFolderTree();
      } else {
        throw new Error("Cancel failed");
      }
    } catch (err) {
      showToast({
        title: "Cancel request failed",
        type: "error",
      });
    }
  };

  const FILE_URL = process.env.REACT_APP_FOLDER_MANAGEMENT;

  // Handle request approval
  const handleRequestApproval = async () => {
    if (!selectedItem) return;

    try {
      setSending(true);
      const fileUrl = `${FILE_URL}/uploads/accounts/${selectedItem.path}`;

      const payload = {
        filePath: selectedItem.path,
        action: "send",
        accountId,
        filename: selectedItem.name,
        fileUrl,
        clientEmail,
        description,
        adminUserId:user?.id,
      };

      const res = await accountDocsAPI.toggleApproval(payload);

      if (res.status === 200 || res.status === 201) {
        showToast({
          title: `Approval request sent to ${clientEmail}`,
          type: "success",
        });
        handleCloseDialog();
        fetchFolderTree();
      } else {
        throw new Error(res.data?.error || "Failed to send approval");
      }
    } catch (error) {
      console.error("Approval request failed:", error);
      showToast({
        title: "Failed to send approval.",
        type: "error",
      });
    } finally {
      setSending(false);
    }
  };

  // Handle invoice lock
  const toggleInvoiceLock = async (item) => {
    const filePath = item.path;
    const invoiceIds = item.meta?.invoiceLock || [];
    const isLocked = item.meta?.lockInvoiceStatus === "pendingpayment";

    if (isLocked) {
      if (!invoiceIds.length) {
        showToast({
          title: "No invoice mapped!",
          type: "error",
        });
        return;
      }

      try {
        await accountDocsAPI.lockUnlockInvoice({
          filePath,
          invoiceIds,
          action: "unlock",
        });
        showToast({
          title: "Invoice unlocked",
          type: "success",
        });
        fetchFolderTree();
      } catch (err) {
        showToast({
          title: "Unlock failed",
          type: "error",
        });
      }
      return;
    }

    try {
      const res = await invoiceAPI.getPendingInvoicesByAccountId(accountId);
      const pendingInvoices = res.data?.invoice || [];

      if (pendingInvoices.length === 0) {
        showToast({
          title: "No pending invoices available",
          type: "info",
        });
        return;
      }

      setInvoiceList(pendingInvoices);
      setSelectedDoc(item);
      setInvoiceDialogOpen(true);
    } catch (error) {
      showToast({
        title: "Failed to fetch invoices",
        type: "error",
      });
      console.error(error);
    }
  };

  const handleSubmit = () => {
    if (selectedInvoices.length === 0) {
      showToast({
        title: "Select at least one invoice",
        type: "warning",
      });
      return;
    }
    confirmInvoiceLock(selectedInvoices);
  };

  const confirmInvoiceLock = async (invoiceIds) => {
    try {
      await accountDocsAPI.lockUnlockInvoice({
        filePath: selectedDoc.path,
        invoiceIds,
        action: "lock",
      });
      showToast({
        title: "Invoice locked successfully",
        type: "success",
      });
      setInvoiceDialogOpen(false);
      fetchFolderTree();
    } catch (err) {
      showToast({
        title: "Lock failed",
        type: "error",
      });
      console.log(err);
    }
  };

  const handleCloseDialog = () => {
    setOpenApprovalDialog(false);
    setDescription("");
    setSelectedItem(null);
  };
  const [auditDialogOpen, setAuditDialogOpen] = useState(false);
const [auditHistory, setAuditHistory] = useState([]);
const [auditLoading, setAuditLoading] = useState(false);

 const handleOpenAuditTrail = async (item) => {
  try {
    setAuditLoading(true);
    setAuditDialogOpen(true);

    const documentId = item.documentId || item.meta?.documentId || item.path;

    const res = await accountDocsAPI.getDocumentAudit(documentId);

    setAuditHistory(res.data.data || []);
  } catch (err) {
    console.error(err);
    setAuditHistory([]);
  } finally {
    setAuditLoading(false);
  }
};

  // const handleDownload = async (item) => {
  //   try {
  //     const response = await accountDocsAPI.downloadItems({
  //       paths: item.path,
  //     });
  //     const blob = response.data;
  //     const url = window.URL.createObjectURL(blob);
  //     const a = document.createElement("a");
  //     a.href = url;
  //     a.download = item.name || "download";
  //     document.body.appendChild(a);
  //     a.click();
  //     a.remove();
  //     window.URL.revokeObjectURL(url);
  //   } catch (err) {
  //     console.error("Download error:", err);
  //   }
  // };
  const handleDownload = (item) => {
    const fileName =
      item.type === "folder" ? `${item.name}.zip` : item.name || "download";

    guardDuringDownload("Starting a new download", () =>
      download.start({ paths: [item.path], fileName, itemCount: 1 }),
    );
  };
  const getFileIcon = (fileName) => {
    const ext = fileName.split(".").pop().toLowerCase();
    switch (ext) {
      case "pdf":
        return <FaFilePdf color="#d32f2f" size={18} />;
      case "jpg":
      case "jpeg":
      case "png":
      case "gif":
        return <FaFileImage color="#1976d2" size={18} />;
      case "doc":
      case "docx":
        return <FaFileWord color="#1565c0" size={18} />;
      case "xls":
      case "xlsx":
        return <FaFileExcel color="#2e7d32" size={18} />;
      case "txt":
      case "md":
        return <FaFileAlt color="#616161" size={18} />;
      default:
        return <AiFillFileUnknown color="#757575" size={18} />;
    }
  };

  const formatUploadedAt = (dateValue) => {
    if (!dateValue) return "";
    if (
      typeof dateValue === "string" &&
      /^[A-Z]{3}-\d{2} \d{4}$/.test(dateValue)
    ) {
      return dateValue;
    }
    const date = new Date(dateValue);
    if (isNaN(date)) return dateValue;
    return date
      .toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      })
      .toUpperCase()
      .replace(",", "")
      .replace(" ", "-");
  };

  const getStatusChip = (meta, isFolder) => {
    const chips = [];

    // Locking applies to folders as well as files, so this no longer bails
    // out early on folders - it previously returned null for them, which is
    // why a locked folder had nothing in the Status column. The sign and
    // approval chips below stay file-only, since those statuses only ever
    // exist on a document.
    if (meta?.readOnly) {
      chips.push(
        <Badge
          key="sealedChip"
          className="rounded-md text-white hover:opacity-90"
          style={{ backgroundColor: "#1976D3", borderColor: "#1976D3" }}
        >
          Sealed
        </Badge>,
      );
    }

    if (isFolder) return chips.length ? chips : null;

    if (SIGN_STATUSES.includes(meta.signStatus)) {
      const isPartial = meta.signStatus === "partiallySigned";

      const signChip = (
        <Badge
          key="signChip"
          className={
            meta.signStatus === "pendingSignature"
              ? "bg-amber-500 hover:bg-amber-600 text-white border-amber-600"
              : meta.signStatus === "signatureCompleted"
                ? "bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600"
                : isPartial
                  ? "bg-sky-600 hover:bg-sky-700 text-white border-sky-700"
                  : "bg-slate-500 hover:bg-slate-600 text-white"
          }
        >
          {isPartial && meta.totalSigners
            ? `${statusTextMap.partiallySigned} ${meta.signedCount ?? 0}/${meta.totalSigners}`
            : statusTextMap[meta.signStatus]}
        </Badge>
      );

      // The status alone never said who the document went to. Hovering now
      // names each party and whether they have signed - for a single signer
      // as well as a joint account, and while still pending as well as
      // partially signed.
      if (meta.signers?.length) {
        chips.push(
          <TooltipProvider key="signChip">
            <Tooltip>
              <TooltipTrigger asChild>
                <span>{signChip}</span>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <div className="space-y-1.5">
                  {meta.signers.map((signer, i) => (
                    <div key={i} className="text-xs">
                      <div className="flex items-center gap-2">
                        <span>{signer.signed ? "✓" : "•"}</span>
                        {/* Fall back to the email rather than "Unknown" - an
                            address identifies the party, "Unknown" does not.
                            The name itself is preserved backend-side now, so
                            this only applies to a signer we never had one for. */}
                        <span className="font-medium">
                          {signer.name || signer.email || "Unknown signer"}
                        </span>
                        {/* Three states, not two. With Preserve Order on,
                            a later signer has not been invited yet - DocuSeal
                            leaves sent_at null until the one before them
                            finishes. Showing that as "Pending Signature" made
                            a correct sequential send look like a failed
                            email, which is what prompted PMS-13. */}
                        {(() => {
                          const invited = signer.sentAt != null;
                          const label = signer.signed
                            ? "Signed"
                            : invited
                              ? "Pending Signature"
                              : "Awaiting turn";
                          const tone = signer.signed
                            ? "bg-emerald-500 text-white"
                            : invited
                              ? "bg-amber-500 text-white"
                              : "bg-slate-400 text-white";
                          return (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-medium leading-none ${tone}`}
                              title={
                                signer.signed || invited
                                  ? undefined
                                  : "Not invited yet - the signing request goes out once the signer before them has signed"
                              }
                            >
                              {label}
                            </span>
                          );
                        })()}
                      </div>
                      {/* Only repeat the address when it is not already
                          standing in for the name above. */}
                      {signer.email && signer.name && (
                        <div className="pl-5 text-muted-foreground">
                          {signer.email}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>,
        );
      } else {
        chips.push(signChip);
      }
    }

    if (APPROVAL_STATUSES.includes(meta.authStatus)) {
      if (meta.authStatus === "canceledApproval" && meta.cancelReason) {
        chips.push(
          <TooltipProvider key="approvalCanceledChip">
            <Tooltip>
              <TooltipTrigger>
                <Badge variant="destructive">Approval Canceled</Badge>
              </TooltipTrigger>
              <TooltipContent>{meta.cancelReason}</TooltipContent>
            </Tooltip>
          </TooltipProvider>,
        );
      } else {
        chips.push(
          <Badge
            key="approvalChip"
            className={
              meta.authStatus === "pendingApproval"
                ? "bg-amber-500 hover:bg-amber-600 text-white border-amber-600"
                : meta.authStatus === "approvalCompleted"
                  ? "bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600"
                  : "bg-slate-500 hover:bg-slate-600 text-white"
            }
          >
            {approvalStatusTextMap[meta.authStatus]}
          </Badge>,
        );
      }
    }

    if (INVOICE_LOCK_STATUSES.includes(meta.lockInvoiceStatus)) {
      chips.push(
        <Badge
          key="invoiceLockChip"
          className={
            meta.lockInvoiceStatus === "pendingpayment"
              ? "bg-amber-500 hover:bg-amber-600 text-white border-amber-600"
              : meta.lockInvoiceStatus === "paymentcompleted"
                ? "bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600"
                : "bg-slate-500 hover:bg-slate-600 text-white"
          }
        >
          {invoiceStatusTextMap[meta.lockInvoiceStatus]}
        </Badge>,
      );
    }

    if (chips.length === 0) return null;
    return <div className="flex gap-1 flex-wrap">{chips}</div>;
  };
  const getFolderCounts = (folder) => {
    let fileCount = 0;
    let folderCount = 0;

    if (folder.children && folder.children.length > 0) {
      folder.children.forEach((child) => {
        if (child.type === "folder") {
          folderCount += 1;
          const subCounts = getFolderCounts(child);
          fileCount += subCounts.fileCount;
          folderCount += subCounts.folderCount;
        } else {
          fileCount += 1;
        }
      });
    }
    return { fileCount, folderCount };
  };

  // How many items beneath this one are still unviewed. findNewSystemTag
  // below stops at the first match, which is all a yes/no badge needed - but
  // it cannot say whether a folder holds one new document or twenty.
  const countNewItems = (item) => {
    let count = 0;

    const hasNewTag = item?.meta?.tags?.some(
      (tag) => tag.isSystemTag && tag.tagName === "New",
    );
    if (hasNewTag) count += 1;

    if (item?.children?.length) {
      for (const child of item.children) {
        count += countNewItems(child);
      }
    }

    return count;
  };

  const findNewSystemTag = (item) => {
    const newTag = item.meta?.tags?.find(
      (tag) => tag.isSystemTag && tag.tagName === "New",
    );
    if (newTag) return newTag;

    if (item.children && item.children.length > 0) {
      for (const child of item.children) {
        const childTag = findNewSystemTag(child);
        if (childTag) return childTag;
      }
    }
    return null;
  };
// Add to your component state
const [viewerOpen, setViewerOpen] = useState(false);
const [viewerFiles, setViewerFiles] = useState([]);
const [currentFileIndex, setCurrentFileIndex] = useState(0);

 // Handle download from viewer
  const handleDownloadFile = async (file) => {
    try {
      const url = `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${file.path}`;
      const response = await fetch(url);
      
      if (!response.ok) throw new Error('Download failed');
      
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 1000);
      // toast.success('File downloaded successfully');
       showToast({
        title: "File downloaded successfully",
        type: "success",
      });
    } catch (error) {
      console.error('Download failed:', error);
      // toast.error('Failed to download file');
      showToast({
        title: "Failed to download file",
        type: "error",
      });
    }
  };

  // Handle print from viewer
  const handlePrintFile = async (file) => {
    try {
      const url = `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${file.path}`;
      const response = await fetch(url);
      const blob = await response.blob();
      
      const extension = file.name.toLowerCase().split('.').pop();
      const isImage = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(extension);
      const isPdf = extension === 'pdf';
      
      if (isImage || isPdf) {
        // Use a named File (not a bare Blob) so the browser's native PDF
        // viewer shows the real filename in its tab/title bar instead of
        // the blob URL's auto-generated UUID.
        const namedFile = new File([blob], file.name, { type: blob.type });
        const fileUrl = URL.createObjectURL(namedFile);
        const printWindow = window.open('', '_blank', 'width=800,height=600');
        
        if (!printWindow) {
          // toast.error('Please allow pop-ups for printing');
         showToast({
        title: "Please allow pop-ups for printing",
        type: "error",
      });
          return;
        }
        
        if (isPdf) {
          // Navigating printWindow directly to the blob: URL makes
          // Chrome's standalone PDF viewer derive its displayed name from
          // the URL itself - always a random UUID for blob: URLs,
          // regardless of the underlying File's name. Writing a wrapper
          // page with a real <title> and embedding the PDF via <iframe>
          // (instead of a top-level navigation) is what actually makes
          // the browser tab show the real filename.
          printWindow.document.write(`
            <html>
              <head><title>${file.name.replace(/[&<>"]/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}</title></head>
              <body style="margin:0;">
                <iframe src="${fileUrl}" style="width:100%;height:100vh;border:none;"></iframe>
              </body>
            </html>
          `);
          printWindow.document.close();
        } else {
          const reader = new FileReader();
          reader.onload = function(e) {
            printWindow.document.write(`
              <html>
                <head>
                  <title>Print ${file.name}</title>
                  <style>
                    body { display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: white; }
                    img { max-width: 100%; max-height: 100%; object-fit: contain; }
                    @media print { body { height: 100%; } }
                  </style>
                </head>
                <body><img src="${e.target.result}" /></body>
              </html>
            `);
            printWindow.document.close();
            printWindow.focus();
            printWindow.print();
          };
          reader.readAsDataURL(blob);
        }
        return;
      }
        showToast({
        title: "Print preview is only available for images and PDFs. Please download the file to print.",
        type: "info",
      });
      // For other file types
      // showToast.info('Print preview is only available for images and PDFs. Please download the file to print.');
    } catch (error) {
      console.error('Print failed:', error);
      // toast.error('Failed to print file');
      showToast({
        title: "Failed to print file",
        type: "error",
      });
    }
  };
// Function to collect all files from the tree

const getAllFiles = (items) => {
  console.log('getAllFiles called with:', items);
  console.log('Is array?', Array.isArray(items));
  
  if (!items || !Array.isArray(items)) {
    console.warn('getAllFiles: items is not an array', items);
    return [];
  }
  
  let files = [];
  const traverse = (node) => {
    if (!node) return;
    console.log('Traversing node:', node.type, node.name);
    
    if (node.type === 'file') {
      files.push(node);
    } else if (node.type === 'folder' && node.children && Array.isArray(node.children)) {
      node.children.forEach(child => traverse(child));
    }
  };
  
  items.forEach(item => traverse(item));
  console.log('Found files:', files.length);
  return files;
};
// Replace the existing getAllFiles function with this version
const getFilesFromCurrentFolder = (items, currentFolderPath) => {
  console.log('getFilesFromCurrentFolder called with:', currentFolderPath);
  
  if (!items || !Array.isArray(items)) {
    console.warn('getFilesFromCurrentFolder: items is not an array', items);
    return [];
  }
  
  // Find the folder with the matching path
  const findFolderByPath = (nodes, targetPath) => {
    for (const node of nodes) {
      if (node.path === targetPath) {
        return node;
      }
      if (node.type === 'folder' && node.children && Array.isArray(node.children)) {
        const found = findFolderByPath(node.children, targetPath);
        if (found) return found;
      }
    }
    return null;
  };
  
  const currentFolder = findFolderByPath(items, currentFolderPath);
  
  if (!currentFolder || currentFolder.type !== 'folder') {
    console.warn('Folder not found:', currentFolderPath);
    return [];
  }
  
  // Get only files directly in this folder (not subfolders)
  const files = [];
  if (currentFolder.children && Array.isArray(currentFolder.children)) {
    currentFolder.children.forEach(child => {
      if (child.type === 'file') {
        files.push(child);
      }
    });
  }
  
  console.log('Found files in current folder:', files.length);
  return files;
};
  const renderTableRows = (items, level = 0, parentPath = "") => {
    const sortedItems = [...items].sort((a, b) => {
      if (a.type === "folder" && b.type !== "folder") return -1;
      if (a.type !== "folder" && b.type === "folder") return 1;
      return a.name.localeCompare(b.name);
    });

    return sortedItems.map((item) => {
      const fullPath = item.path;
      const meta = item.meta || {};
      const isFolder = item.type === "folder";

      const { folderCount, fileCount } = isFolder
        ? getFolderCounts(item)
        : { folderCount: 0, fileCount: 0 };

      const isSelected = selectedItems.has(fullPath);

      const isPartiallySelected = isFolder
        ? isFolderPartiallySelected(item)
        : false;

      const inheritedNewTag = isFolder ? findNewSystemTag(item) : null;
      // Only meaningful for folders; a file either carries the tag or not.
      const newItemCount = isFolder ? countNewItems(item) : 0;

      const handleSafeFileClick = () => {
        // if (meta.readOnly) {
        //   alert("This file is locked and cannot be opened.");
        //   return;
        // }

        if (!isFolder) {
          handleFileClick(fullPath, item.name, meta);
        }
      };

      const fileUrl = `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${fullPath}`;

      // Word/Excel can't be rendered natively by the browser, so opening
      // the raw file URL directly (e.g. ctrl/cmd-click "open in new tab"
      // on the link below) just forces a download instead of a preview.
      // Point those extensions at the same Office Online embed viewer
      // used for the normal in-app preview instead of the raw file.
      const officeExts = ["doc", "docx", "xls", "xlsx", "xlsm", "xlsb"];
      const itemExt = item.name?.toLowerCase().split(".").pop() || "";
      const newTabUrl = officeExts.includes(itemExt)
        ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`
        : fileUrl;

      return (
        <React.Fragment key={fullPath}>
          <TableRow
            className={`
        group
        border-b border-border/50
        transition-all duration-200
        hover:bg-muted/40

        ${
          isSelected
            ? "bg-primary/10"
            : level % 2 === 0
              ? "bg-background"
              : "bg-muted/20"
        }
      `}
          >
            {/* Checkbox */}
            <TableCell className="w-[44px] px-3 py-1.5 align-middle">
              <div className="flex items-center justify-center">
                {isFolder ? (
                  <Checkbox
                    checked={isSelected}
                    data-indeterminate={isPartiallySelected}
                    onCheckedChange={() => handleFolderSelect(item)}
                    className="border-border"
                  />
                ) : (
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => handleSelectItem(fullPath)}
                    className="border-border"
                  />
                )}
              </div>
            </TableCell>

            {/* Name */}
            <TableCell
              className="py-1.5 pr-3 align-middle"
              style={{
                paddingLeft: `${level * 20 + 12}px`,
                fontFamily: "var(--font-family)",
              }}
            >
              <div className="flex items-center">
                {isFolder ? (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="
                  mr-2
                  h-7
                  w-7
                  rounded-lg
                  text-muted-foreground
                  transition-all
                  hover:bg-muted
                  hover:text-foreground
                "
                      onClick={() => toggleFolder(fullPath, meta.readOnly)}
                    >
                      {expandedFolders[fullPath] ? (
                        <ChevronDown className="h-4 w-4 text-primary" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </Button>

                    <div
                      className="
                  flex
                  cursor-pointer
                  items-center
                  gap-2
                "
                      onClick={() => toggleFolder(fullPath, meta.readOnly)}
                    >
                      <div
                        className="
                    flex
                    h-9
                    w-9
                    items-center
                    justify-center
                    rounded-xl
                    bg-primary/10
                    text-primary
                    shadow-sm
                    border border-primary/10
                  "
                      >
                        <FolderIcon className="h-4 w-4" />
                      </div>

                      <div className="flex flex-col">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`
                        text-sm
                        font-semibold
                        transition-colors

                        
                      `}
                            style={{
                              fontSize:
                                "calc(0.875rem * var(--font-scale, 100) / 100)",
                            }}
                          >
                            <RecordLink
                              to={withQuery(location.pathname, "folder", fullPath)}
                              onOpen={() => toggleFolder(fullPath, meta.readOnly)}
                              data-folder-path={fullPath}
                              className="text-inherit no-underline hover:underline"
                            >
                              {item.name}
                            </RecordLink>
                          </span>

                          {inheritedNewTag && (
                            <Badge
                              className="
                          h-5
                          rounded-md
                          px-1.5
                          text-[10px]
                          font-semibold
                          text-white
                          border-0
                        "
                              style={{
                                backgroundColor: inheritedNewTag.tagColour,
                              }}
                            >
                              {newItemCount > 1
                                ? `${newItemCount} New`
                                : inheritedNewTag.tagName}
                            </Badge>
                          )}
                        </div>

                        {/* <span
                          className="text-xs text-muted-foreground"
                          style={{
                            fontSize:
                              "calc(0.75rem * var(--font-scale, 100) / 100)",
                          }}
                        >
                          {folderCount} folders • {fileCount} files
                        </span> */}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-3">
                    <div
                      className="
                  flex
                  h-9
                  w-9
                  items-center
                  justify-center
                  rounded-xl
                  bg-muted
                  shadow-sm
                  border border-border/50
                "
                    >
                      {getFileIcon(item.name)}
                    </div>

                    <div className="flex flex-col">
                      <div className="flex flex-wrap items-center gap-1.5">
                        
                        <a
                          href={newTabUrl}
                          className="
    text-left
    text-sm
    font-medium
    text-primary
    hover:underline
    cursor-pointer
  "
                          onClick={(e) => {
                            // Let browser handle modifier clicks
                            if (
                              e.ctrlKey || // Windows/Linux
                              e.metaKey || // Mac Cmd
                              e.shiftKey ||
                              e.button === 1
                            ) {
                              return;
                            }

                            // Normal left click keeps existing functionality
                            e.preventDefault();
                            handleSafeFileClick();
                          }}
                        >
                          {item.name}
                        </a>
                        {meta.tags?.map((tag, index) => (
                          <Badge
                            key={index}
                            className="
                        h-5
                        rounded-md
                        px-1.5
                        text-[10px]
                        font-semibold
                        text-white
                        border-0
                      "
                            style={{
                              backgroundColor: tag.tagColour || "#64748b",
                            }}
                          >
                            {tag.tagName}
                          </Badge>
                        ))}
                      </div>

                      <span
                        className="text-xs text-muted-foreground"
                        style={{
                          fontSize:
                            "calc(0.75rem * var(--font-scale, 100) / 100)",
                        }}
                      >
                        File document
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </TableCell>

            {/* Content */}
            <TableCell className="px-3 py-1.5 align-middle">
              <div
                className="
            inline-flex
            items-center
            rounded-full
            border border-border
            bg-muted/60
            px-3
            py-1
            text-xs
            font-medium
            text-muted-foreground
            backdrop-blur-sm
          "
                style={{
                  fontSize: "calc(0.75rem * var(--font-scale, 100) / 100)",
                }}
              >
                {folderCount} folders • {fileCount} files
              </div>
            </TableCell>

            {/* Status */}
            <TableCell className="px-3 py-1.5 align-middle">
              <div className="flex items-center">
                {getStatusChip(meta, isFolder)}
              </div>
            </TableCell>

            {/* Uploaded */}
            <TableCell className="px-3 py-1.5 align-middle">
              <div className="flex flex-col">
                <span
                  className="text-sm font-medium text-foreground"
                  style={{
                    fontSize: "calc(0.875rem * var(--font-scale, 100) / 100)",
                  }}
                >
                  {formatUploadedAt(meta.uploadedAt)}
                </span>

                {/* <span className="text-xs text-muted-foreground">
            Uploaded date
          </span> */}
              </div>
            </TableCell>

            {/* User */}
            <TableCell className="px-3 py-1.5 align-middle">
              <div className="flex items-center gap-2">
                <Avatar className="h-8 w-8 border border-border">
                  <AvatarFallback
                    className="
                bg-muted
                text-xs
                font-semibold
                text-foreground
              "
                  >
                    {meta.uploadedBy
                      ?.split(" ")
                      ?.map((n) => n[0])
                      ?.join("")
                      ?.slice(0, 2)
                      ?.toUpperCase() || "S"}
                  </AvatarFallback>
                </Avatar>

                <div className="flex flex-col">
                  <span
                    className="text-sm font-medium text-foreground"
                    style={{
                      fontSize: "calc(0.875rem * var(--font-scale, 100) / 100)",
                    }}
                  >
                    {meta.uploadedBy || "system"}
                  </span>

                  {/* <span className="text-xs text-muted-foreground">
              Uploaded by
            </span> */}
                </div>
              </div>
            </TableCell>

            {/* Actions */}
            <TableCell className="px-3 py-1.5 text-right align-middle">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="
                h-9
                w-9
                rounded-xl
                text-muted-foreground
                transition-all
                hover:bg-muted
                hover:text-foreground
              "
                    onClick={(e) => handleMenuOpen(e, { ...item, fullPath })}
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
              </DropdownMenu>
            </TableCell>
          </TableRow>

          {isFolder &&
            expandedFolders[fullPath] &&
            item.children &&
            item.children.length > 0 &&
            renderTableRows(item.children, level + 1, fullPath)}
        </React.Fragment>
      );
      
    });
  };

  // Auto refresh: documents a client uploads, signs or approves appear
  // without a reload. Only the tree is set - quietly, kept as it is when
  // unchanged, and a failure leaves it alone. Paused while anything is open,
  // being sent or being placed, so nothing is pulled from under the user.
  useAutoRefresh(
    async () => {
      const res = await accountDocsAPI.listFoldersAndFiles(accountId);
      setFolderTree(keepIfSame(res?.data?.contents || []));
    },
    {
      // Every 5 seconds rather than 30: an upload by the client should show
      // up here almost at once. An unchanged tree does not re-render.
      intervalMs: QUICK_INTERVAL_MS,
      enabled:
        Boolean(accountId) &&
        !menuAnchorEl &&
        !newFolderDrawerOpen &&
        !folderUploaDrawerOpen &&
        !renameDrawer &&
        !fileUploadDrawerOpen &&
        !moveDrawerOpen &&
        !bulkMoveDrawerOpen &&
        !openApprovalDialog &&
        !showBuilderFor &&
        !isSendingSignature &&
        !openDialog &&
        !bulkLockDialogOpen &&
        !bulkOperationLoading &&
        !openTemplateDialog &&
        !openFileViewer &&
        !openExcelDialog &&
        !openWordDialog &&
        !openTextDialog &&
        !invoiceDialogOpen &&
        !sending &&
        !confirmLeaveApproval &&
        !confirmLeaveSignature &&
        !auditDialogOpen &&
        !viewerOpen,
    },
  );

  return (
    <div style={{ background: "hsl(var(--background))" }}>
      <div className="mx-auto w-full max-w-[1700px] py-2">
        {/* TOP ACTION BAR - pinned below the account header plus the
            Documents/Approvals/Signatures/Trash tab strip (both publish their
            measured heights as CSS variables), so the upload actions stay
            reachable while scrolling the folder list. */}
        <div
          className="sticky z-20 mb-3"
          style={{
            top: "calc(var(--acct-header-h, 46px) + var(--acct-subtab-h, 40px))",
          }}
        >
          <div
            className="rounded-xl border p-2 shadow-sm"
            style={{
              borderColor: "hsl(var(--border))",
              background: "hsl(var(--card))",
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="default"
                className="h-9 rounded-lg text-[13px] font-medium shadow-sm transition-all hover:shadow-md"
                style={{
                  background: "hsl(var(--primary))",
                  color: "hsl(var(--primary-foreground))",
                }}
                onClick={() => {
                  setNewFolderDrawerOpen(true);
                  handleMenuClose();
                }}
              >
                <FolderIcon className="mr-2 h-4 w-4" />
                Create Folder
              </Button>

              <Button
                variant="default"
                className="h-9 rounded-lg text-[13px] font-medium shadow-sm transition-all hover:shadow-md"
                style={{
                  background: "hsl(217 89% 61%)",
                  color: "hsl(var(--primary-foreground))",
                }}
                onClick={() => setFileUploadDrawerOpen(true)}
              >
                <Upload className="mr-2 h-4 w-4" />
                Upload File
              </Button>

              <Button
                variant="default"
                className="h-9 rounded-lg text-[13px] font-medium shadow-sm transition-all hover:shadow-md"
                style={{
                  background: "hsl(158 64% 42%)",
                  color: "hsl(var(--primary-foreground))",
                }}
                onClick={() => setFolderUploaDrawerOpen(true)}
              >
                <FolderUp className="mr-2 h-4 w-4" />
                Upload Folder
              </Button>

              <div className="ml-auto">
    {templateAction}
  </div>
            </div>
          </div>

          {/* BULK TOOLBAR */}
          {selectedItems.size > 0 && (
            <div
              className="mt-5 rounded-2xl border p-4 shadow-sm backdrop-blur"
              style={{
                borderColor: "hsl(217 89% 61% / 0.3)",
                background: "hsl(217 89% 61% / 0.1)",
              }}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-full text-white text-sm font-semibold"
                    style={{ background: "hsl(var(--primary))" }}
                  >
                    {selectedItems.size}
                  </div>

                  <span
                    className="text-sm font-semibold"
                    style={{ color: "hsl(var(--foreground))" }}
                  >
                    item(s) selected
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => guardDuringDownload("Moving items", () => setBulkMoveDrawerOpen(true))}
                    // onClick={() => setBulkMoveDrawerOpen(true)}
                    disabled={bulkOperationLoading}
                    className="rounded-xl"
                    style={{
                      borderColor: "hsl(var(--border))",
                      background: "hsl(var(--card))",
                      color: "hsl(var(--foreground))",
                    }}
                  >
                    <Move className="mr-1 h-4 w-4" />
                    Move
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => guardDuringDownload("Locking or unlocking items", () => setBulkLockDialogOpen(true))}

                    // onClick={() => setBulkLockDialogOpen(true)}
                    disabled={bulkOperationLoading}
                    className="rounded-xl"
                    style={{
                      borderColor: "hsl(var(--border))",
                      background: "hsl(var(--card))",
                      color: "hsl(var(--foreground))",
                    }}
                  >
                    <Lock className="mr-1 h-4 w-4" />
                    Lock/Unlock
                  </Button>

                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => guardDuringDownload("Deleting items", handleBulkTrash)}

                    // onClick={handleBulkTrash}
                    disabled={bulkOperationLoading}
                    className="rounded-xl"
                  >
                    <Trash2 className="mr-1 h-4 w-4" />
                    Delete
                  </Button>

                  {/* <Button
                    variant="default"
                    size="sm"
                    onClick={handleBulkDownload}
                    disabled={bulkOperationLoading}
                    className="rounded-xl"
                    style={{
                      background: "hsl(var(--foreground))",
                      color: "hsl(var(--background))",
                    }}
                  >
                    <Download className="mr-1 h-4 w-4" />
                    Download
                  </Button> */}
<Button
  variant="default"
  size="sm"
  onClick={handleBulkDownload}
  disabled={bulkOperationLoading}
  className="rounded-xl"
  style={{ background: "hsl(var(--foreground))", color: "hsl(var(--background))" }}
>
  {download.isActive ? (
    <Loader2 className="mr-1 h-4 w-4 animate-spin" />
  ) : (
    <Download className="mr-1 h-4 w-4" />
  )}
  {download.isActive ? "Downloading..." : "Download"}
</Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedItems(new Set())}
                    disabled={bulkOperationLoading}
                    className="rounded-xl"
                    style={{ color: "hsl(var(--foreground))" }}
                  >
                    Clear Selection
                  </Button>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* DRAWERS - these must stay OUTSIDE the sticky action bar above.
            `position: sticky` combined with a z-index creates its own stacking
            context, so while the drawers lived inside it their `fixed z-50`
            overlays were trapped at the bar's z-20. The document table's
            `sticky top-0 z-20` header then tied on z-index and, being later in
            the DOM, painted straight over the open drawer - the page and the
            drawer appeared merged together. Out here they sit in the root
            stacking context, where z-50 genuinely wins. */}
        <FileUploadDrawer
          isOpen={fileUploadDrawerOpen}
          onClose={() => setFileUploadDrawerOpen(false)}
          folderTree={folderTree}
          fetchFolderTree={() => fetchFolderTree(accountId)}
          accountId={accountId}
          selectedFolderForMenu={selectedFolderForMenu}
        />

        <CreateFolderDrawer
          isOpen={newFolderDrawerOpen}
          onClose={() => {
            setNewFolderDrawerOpen(false);
          }}
          folderTree={folderTree}
          fetchFolderTree={() => fetchFolderTree(accountId)}
          accountId={accountId}
          selectedFolderForMenu={selectedFolderForMenu}
        />

        <FolderUploadDrawer
          isOpen={folderUploaDrawerOpen}
          onClose={() => setFolderUploaDrawerOpen(false)}
          folderTree={folderTree}
          fetchFolderTree={() => fetchFolderTree(accountId)}
          selectedFolderForMenu={selectedFolderForMenu}
        />

        <MoveDrawer
          isOpen={moveDrawerOpen}
          onClose={() => {
            setMoveDrawerOpen(false);
          }}
          folderTree={folderTree}
          fetchFolderTree={() => fetchFolderTree(accountId)}
          selectedFolderForMenu={selectedFolderForMenu}
        />

        <RenameDrawer
          isOpen={renameDrawer}
          onClose={() => {
            SetRenameDrawer(false);
          }}
          folderTree={folderTree}
          fetchFolderTree={() => fetchFolderTree(accountId)}
          selectedFolderForMenu={selectedFolderForMenu}
        />

        <MoveDrawer
          isOpen={bulkMoveDrawerOpen}
          onClose={() => setBulkMoveDrawerOpen(false)}
          folderTree={folderTree}
          fetchFolderTree={fetchFolderTree}
          isBulkOperation={true}
          selectedPaths={Array.from(selectedItems)}
          onMoveComplete={(targetPath) => {
            console.log("Bulk move completed to:", targetPath);
            setSelectedItems(new Set());
          }}
        />

        {/* DOCUMENT EXPLORER */}
        <div
          className="overflow-hidden rounded-xl border shadow-sm"
          style={{
            borderColor: "hsl(var(--border))",
            background: "hsl(var(--card))",
            boxShadow:
              "0 20px 25px -5px rgb(0 0 0 / 0.05), 0 8px 10px -6px rgb(0 0 0 / 0.05)",
          }}
        >
          {/* HEADER */}
          <div
            className="flex items-center justify-between border-b px-4 py-2"
            style={{
              borderColor: "hsl(var(--border))",
              background: "hsl(var(--secondary))",
            }}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white shadow-md"
                style={{ background: "hsl(var(--primary))" }}
              >
                <FolderIcon className="h-4 w-4" />
              </div>

              <div>
                <h2
                  className="text-sm font-bold leading-tight"
                  style={{ color: "hsl(var(--foreground))" }}
                >
                  Document Explorer
                </h2>

                <p
                  className="text-xs leading-tight"
                  style={{ color: "hsl(var(--muted-foreground))" }}
                >
                  Manage folders, files, approvals and signatures
                </p>
              </div>
            </div>
          </div>

          {/* TABLE */}
          <div className="overflow-auto">
            {folderTree && folderTree.length > 0 ? (
              <table className="w-full border-collapse">
                <thead
                  className="sticky top-0 z-20 border-b"
                  style={{
                    borderColor: "hsl(var(--border))",
                    background: "hsl(var(--muted))",
                  }}
                >
                  <tr>
                    <th className="w-[44px] px-3 py-2 text-left">
                      <Checkbox
                        checked={selectAll}
                        data-indeterminate={
                          selectedItems.size > 0 && !selectAll
                        }
                        onCheckedChange={handleSelectAll}
                      />
                    </th>

                    <th
                      className="px-3 py-2 text-left text-xs font-semibold"
                      style={{ color: "hsl(var(--foreground))" }}
                    >
                      Name
                    </th>

                    <th
                      className="px-3 py-2 text-left text-xs font-semibold"
                      style={{ color: "hsl(var(--foreground))" }}
                    >
                      Content
                    </th>

                    <th
                      className="px-3 py-2 text-left text-xs font-semibold"
                      style={{ color: "hsl(var(--foreground))" }}
                    >
                      Status
                    </th>

                    <th
                      className="px-3 py-2 text-left text-xs font-semibold"
                      style={{ color: "hsl(var(--foreground))" }}
                    >
                      Uploaded
                    </th>

                    <th
                      className="px-3 py-2 text-left text-xs font-semibold"
                      style={{ color: "hsl(var(--foreground))" }}
                    >
                      User
                    </th>

                    <th
                      className="px-3 py-2 text-right text-xs font-semibold"
                      style={{ color: "hsl(var(--foreground))" }}
                    >
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>{renderTableRows(folderTree)}</tbody>
              </table>
            ) : (
              <div className="flex flex-col items-center justify-center py-24">
                <div
                  className="mb-4 flex h-20 w-20 items-center justify-center rounded-full"
                  style={{ background: "hsl(var(--muted))" }}
                >
                  <FolderIcon
                    className="h-10 w-10"
                    style={{ color: "hsl(var(--muted-foreground))" }}
                  />
                </div>

                <h3
                  className="text-lg font-semibold"
                  style={{ color: "hsl(var(--foreground))" }}
                >
                  No folders or files found
                </h3>

                <p
                  className="mt-1 text-sm"
                  style={{ color: "hsl(var(--muted-foreground))" }}
                >
                  Upload files or create folders to get started
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ==================== CONTEXT MENU ==================== */}
        {selectedFolderForMenu && (
          <DropdownMenu
            open={!!menuAnchorEl}
            onOpenChange={(open) => {
              if (!open) handleMenuClose();
            }}
          >
            <DropdownMenuTrigger asChild>
              <div
                style={{
                  position: "fixed",
                  top: menuAnchorEl
                    ? menuAnchorEl.getBoundingClientRect().bottom +
                      window.scrollY +
                      8
                    : 0,
                  left: menuAnchorEl
                    ? menuAnchorEl.getBoundingClientRect().left +
                      window.scrollX -
                      230
                    : 0,
                  width: 1,
                  height: 1,
                }}
              />
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="start"
              sideOffset={4}
              className="z-[10000] w-[240px] rounded-2xl border p-2 shadow-[0_20px_70px_rgba(0,0,0,0.18)] backdrop-blur-xl"
              style={{
                borderColor: "hsl(var(--border))",
                background: "hsl(var(--card) / 0.95)",
              }}
            >
              {(() => {
                const item = selectedFolderForMenu;
                const isFolder = item.type === "folder";
                const isLocked = item?.meta?.readOnly === true;

                const path = item.path.toLowerCase();

                let docType = "client";

                if (path.includes("firm")) docType = "firm";
                if (path.includes("private")) docType = "private";

                const PROTECTED_FOLDERS = [
                  "Client Uploaded Documents",
                  "Firm Documents Shared with Client",
                  "Private",
                ];
// Read-only menu entries that never interfere with a running download.
const SAFE_DURING_DOWNLOAD = new Set(["Audit Trail", "Description"]);
                const isProtectedFolder =
                  isFolder && PROTECTED_FOLDERS.includes(item.name);

                const menuItems = [];

                /* ====================== FOLDERS ====================== */
                if (isFolder) {
                  /* CLIENT FOLDER */
                  if (docType === "client") {
                    menuItems.push(
                      {
                        icon: <FolderIcon className="h-4 w-4" />,
                        label: "New Folder",
                        action: () => setNewFolderDrawerOpen(true),
                      },
                      {
                        icon: <Pencil className="h-4 w-4" />,
                        label: "Edit",
                        action: () => SetRenameDrawer(true),
                      },
                      {
                        icon: <Move className="h-4 w-4" />,
                        label: "Move",
                        action: () => setMoveDrawerOpen(true),
                      },
                      {
                        icon: <Trash2 className="h-4 w-4" />,
                        label: "Delete",
                        action: () => trashItem(item),
                        disabled: isProtectedFolder,
                        danger: true,
                      },
                      {
                        icon: <Download className="h-4 w-4" />,
                        label: "Download",
                        action: () => handleDownload(item),
                      },
                      {
                        icon: <Upload className="h-4 w-4" />,
                        label: "New File",
                        action: () => setFileUploadDrawerOpen(true),
                      },
                      {
                        icon: <FolderUp className="h-4 w-4" />,
                        label: "Upload Folder",
                        action: () => setFolderUploaDrawerOpen(true),
                      },
                      {
                        icon: isLocked ? (
                          <Unlock className="h-4 w-4" />
                        ) : (
                          <Lock className="h-4 w-4" />
                        ),
                        label: isLocked ? "Unlock" : "Lock",
                        action: () => toggleReadOnly(item),
                      },
                    );
                  } else if (docType === "firm") {
                    /* FIRM FOLDER */
                    menuItems.push(
                      {
                        icon: <FolderIcon className="h-4 w-4" />,
                        label: "New Folder",
                        action: () => setNewFolderDrawerOpen(true),
                      },
                      {
                        icon: <Pencil className="h-4 w-4" />,
                        label: "Edit",
                        action: () => SetRenameDrawer(true),
                      },
                      {
                        icon: <Move className="h-4 w-4" />,
                        label: "Move",
                        action: () => setMoveDrawerOpen(true),
                      },
                      {
                        icon: <Upload className="h-4 w-4" />,
                        label: "New File",
                        action: () => setFileUploadDrawerOpen(true),
                      },
                      {
                        icon: <Download className="h-4 w-4" />,
                        label: "Download",
                        action: () => handleDownload(item),
                      },

                      {
                        icon: <FolderUp className="h-4 w-4" />,
                        label: "Upload Folder",
                        action: () => setFolderUploaDrawerOpen(true),
                      },
                      {
                        icon: <Trash2 className="h-4 w-4" />,
                        label: "Delete",
                        action: () => trashItem(item),
                        disabled: isProtectedFolder,
                        danger: true,
                      },
                    );
                  } else if (docType === "private") {
                    /* PRIVATE FOLDER */
                    menuItems.push(
                      {
                        icon: <FolderIcon className="h-4 w-4" />,
                        label: "New Folder",
                        action: () => setNewFolderDrawerOpen(true),
                      },
                      {
                        icon: <Upload className="h-4 w-4" />,
                        label: "New File",
                        action: () => setFileUploadDrawerOpen(true),
                      },
                      {
                        icon: <Move className="h-4 w-4" />,
                        label: "Move",
                        action: () => setMoveDrawerOpen(true),
                      },
                      {
                        icon: <Pencil className="h-4 w-4" />,
                        label: "Edit",
                        action: () => SetRenameDrawer(true),
                      },
                      {
                        icon: <Trash2 className="h-4 w-4" />,
                        label: "Delete",
                        action: () => trashItem(item),
                        disabled: isProtectedFolder,
                        danger: true,
                      },
                      {
                        icon: <Download className="h-4 w-4" />,
                        label: "Download",
                        action: () => handleDownload(item),
                      },
                    );
                  }
                } else {
                  /* ====================== FILES ====================== */
                  if (docType === "client") {
                    menuItems.push(
                      {
                        icon: <Pencil className="h-4 w-4" />,
                        label: "Edit",
                        action: () => SetRenameDrawer(true),
                      },
                      {
                        icon: <Move className="h-4 w-4" />,
                        label: "Move",
                        action: () => setMoveDrawerOpen(true),
                      },
                      {
                        icon: isLocked ? (
                          <Unlock className="h-4 w-4" />
                        ) : (
                          <Lock className="h-4 w-4" />
                        ),
                        label: isLocked ? "Unlock" : "Lock",
                        action: () => toggleReadOnly(item),
                      },
                        {
    icon: <History className="h-4 w-4" />,
    label: "Audit Trail",
    action: () => handleOpenAuditTrail(item),
  }
,
                      {
                        icon: <Trash2 className="h-4 w-4" />,
                        label: "Delete",
                        action: () => trashItem(item),
                        danger: true,
                      },
                      {
                        icon: <Download className="h-4 w-4" />,
                        label: "Download",
                        action: () => handleDownload(item),
                      },
                      {
  icon: <StickyNote className="h-4 w-4" />,
  label: "Description",
  action: () => setDescriptionFile(item),
}
                    );
    //                   if (canManageNotes) {
    //   menuItems.push({
    //     icon: <StickyNote className="h-4 w-4" />,
    //     label: item.meta?.notesCount
    //       ? `Descriptions (${item.meta.notesCount})`
    //       : "Descriptions",
    //     action: () => setNotesFile(item),
    //   });
    // }
                  } else if (docType === "firm") {
                    const currentStatus =
                      item.meta?.signStatus || "sendForSignature";

                    const approvalStatus =
                      item.meta?.authStatus || "sendForApproval";

                    const invoiceStatus = item.meta?.lockInvoiceStatus;

                    const isSignatureDisabled =
                      currentStatus === "pendingSignature" ||
                      currentStatus === "signatureCompleted";

                    const isApprovalCompleted =
                      approvalStatus === "approvalCompleted";

                    const isApprovalCanceled =
                      approvalStatus === "canceledApproval";

                    let invoiceLabel = "Lock Invoice";

                    if (invoiceStatus === "pendingpayment") {
                      invoiceLabel = "Unlock Invoice";
                    }

                    if (
                      invoiceStatus === "paymentcompleted" ||
                      !invoiceStatus
                    ) {
                      invoiceLabel = "Lock Invoice";
                    }

                    menuItems.push(
                      {
                        icon: <Pencil className="h-4 w-4" />,
                        label: "Edit",
                        action: () => SetRenameDrawer(true),
                      },
                      {
                        icon: <Move className="h-4 w-4" />,
                        label: "Move",
                        action: () => setMoveDrawerOpen(true),
                      },
                    );

                    if (currentStatus === "pendingSignature") {
                      menuItems.push({
                        icon: <XCircle className="h-4 w-4" />,
                        label: "Cancel Signature Request",
                        action: () => cancelSignature(item),
                      });
                    } else {
                      menuItems.push({
                        icon: <PenTool className="h-4 w-4" />,
                        label: statusTextMap[currentStatus],
                        action: () => toggleSignStatus(item),
                        disabled: isSignatureDisabled,
                      });
                    }

                    if (approvalStatus === "sendForApproval") {
                      menuItems.push({
                        icon: <Stamp className="h-4 w-4" />,
                        label: "Send For Approval",
                        action: () => toggleApprovalStatus(item),
                      });
                    }

                    if (approvalStatus === "pendingApproval") {
                      menuItems.push({
                        icon: <XCircle className="h-4 w-4" />,
                        label: "Cancel Approval Request",
                        action: () => handleCancelApproval(item),
                      });
                    }

                    if (isApprovalCompleted) {
                      menuItems.push({
                        icon: <Stamp className="h-4 w-4" />,
                        label: "Approved",
                        disabled: true,
                      });
                    }

                    if (isApprovalCanceled) {
                      menuItems.push({
                        icon: <Stamp className="h-4 w-4" />,
                        label: "Approval Canceled",
                        disabled: true,
                      });
                    }

                    menuItems.push({
                      icon:
                        invoiceStatus === "pendingpayment" ? (
                          <Unlock className="h-4 w-4" />
                        ) : (
                          <Lock className="h-4 w-4" />
                        ),
                      label: invoiceLabel,
                      action: () => toggleInvoiceLock(item),
                    });

                    menuItems.push(
                      {
                        icon: <Trash2 className="h-4 w-4" />,
                        label: "Delete",
                        action: () => trashItem(item),
                        danger: true,
                      },
                      {
                        icon: <Download className="h-4 w-4" />,
                        label: "Download",
                        action: () => handleDownload(item),
                      },
                                              {
    icon: <History className="h-4 w-4" />,
    label: "Audit Trail",
    action: () => handleOpenAuditTrail(item),
  }
,
                    );
                  } else if (docType === "private") {
                    menuItems.push(
                      {
                        icon: <Pencil className="h-4 w-4" />,
                        label: "Edit",
                        action: () => SetRenameDrawer(true),
                      },
                      {
                        icon: <Trash2 className="h-4 w-4" />,
                        label: "Delete",
                        action: () => trashItem(item),
                        danger: true,
                      },
                      {
                        icon: <Download className="h-4 w-4" />,
                        label: "Download",
                        action: () => handleDownload(item),
                      },
                      {
                        icon: <Move className="h-4 w-4" />,
                        label: "Move",
                        action: () => setMoveDrawerOpen(true),
                      },
                    );
                  }
                }

                return menuItems.map(
                  ({ icon, label, action, disabled, danger }) => (
                    <DropdownMenuItem
                      key={label}
                      disabled={disabled}
                      // onClick={() => {
                      //   action?.();
                      //   handleMenuClose();
                      // }}
                      onClick={() => {
  handleMenuClose();
  if (!action) return;
  if (SAFE_DURING_DOWNLOAD.has(label) || label === "Download") {
    // Download guards itself inside handleDownload.
    action();
    return;
  }
  guardDuringDownload(`"${label}"`, action);
}}
                      className={`
                group
                flex
                cursor-pointer
                items-center
                gap-3
                rounded-xl
                px-3
                py-2.5
                text-sm
                font-medium
                outline-none
                transition-all

                ${
                  danger
                    ? `
                      text-red-600
                      focus:bg-red-50
                      data-[highlighted]:bg-red-50
                    `
                    : `
                      focus:bg-gray-100
                      data-[highlighted]:bg-gray-100
                    `
                }
              `}
                    >
                      <div
                        className={`
                  flex
                  h-8
                  w-8
                  items-center
                  justify-center
                  rounded-lg

                  ${
                    danger
                      ? "bg-red-100 text-red-600"
                      : "bg-gray-100 text-slate-600"
                  }
                `}
                      >
                        {icon}
                      </div>

                      <span className="flex-1">{label}</span>
                    </DropdownMenuItem>
                  ),
                );
              })()}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
    <DocumentViewer
      isOpen={viewerOpen}
      onClose={() => setViewerOpen(false)}
      files={viewerFiles}
      currentIndex={currentFileIndex}
      onNavigate={setCurrentFileIndex}
      onDownload={handleDownloadFile}
      onPrint={handlePrintFile}
    />
    <DownloadProgressPanel
  task={download.task}
  onCancel={download.cancel}
  onRetry={download.retry}
  onClose={handleCloseDownloadPanel}
/>

<ActionInProgressDialog
  open={!!downloadInterrupt}
  title={downloadInterrupt?.title || "Download in progress"}
  description={downloadInterrupt?.description}
  continueLabel="Continue downloading"
  terminateLabel={downloadInterrupt?.terminateLabel || "Stop download"}
  onResume={() => setDownloadInterrupt(null)}
  onTerminate={() => {
    const stop = downloadInterrupt?.onStop;
    setDownloadInterrupt(null);
    stop?.();
  }}
/>
{/* <FileNotesDialog
  file={notesFile}
  open={!!notesFile}
  onClose={() => setNotesFile(null)}
  onSaved={fetchFolderTree} // refreshes notesCount in the menu and badge
/> */}
<FileDescriptionDialog
  file={descriptionFile}
  accountId={accountId}
  open={!!descriptionFile}
  onClose={() => setDescriptionFile(null)}
/>
        {/* FILE VIEWER DIALOG */}
        <Dialog open={openFileViewer} onOpenChange={setOpenFileViewer}>
          <DialogContent
            className="w-[96vw] max-w-[1800px] h-[94vh] overflow-hidden rounded-3xl border p-0 shadow-2xl flex flex-col"
            style={{
              borderColor: "hsl(var(--border))",
              background: "hsl(var(--background))",
            }}
          >
            <DialogHeader
              className="flex flex-row items-center justify-between border-b px-6 py-5"
              style={{
                borderColor: "hsl(var(--border))",
                background: "hsl(var(--muted))",
              }}
            >
              <DialogTitle
                className="truncate text-lg font-semibold"
                style={{ color: "hsl(var(--foreground))" }}
              >
                {selectedFileName}
              </DialogTitle>
            </DialogHeader>

            <div
              className="flex-1 overflow-hidden"
              style={{ background: "hsl(var(--muted))" }}
            >
              <iframe
                src={selectedFileUrl}
                title="File Preview"
                className="h-full w-full border-0"
              />
            </div>
          </DialogContent>
        </Dialog>

        {/* WORD VIEWER */}
        <Dialog
          open={openWordDialog}
          onOpenChange={(open) => {
            setOpenWordDialog(open);
            // Reset zoom for the next file this dialog is opened for -
            // Microsoft's anonymous embed viewer for Word doesn't expose a
            // working zoom control of its own, so this is the only zoom
            // available for Word documents here.
            if (!open) setWordZoom(1);
          }}
        >
          <DialogContent
            className="w-[96vw] max-w-[1800px] h-[94vh] overflow-hidden rounded-3xl border p-0 shadow-2xl flex flex-col"
            style={{
              borderColor: "hsl(var(--border))",
              background: "hsl(var(--background))",
            }}
          >
            <DialogHeader
              className="flex flex-row items-center justify-between border-b px-6 py-5"
              style={{
                borderColor: "hsl(var(--border))",
                background: "hsl(var(--muted))",
              }}
            >
              <DialogTitle
                className="truncate text-lg font-semibold"
                style={{ color: "hsl(var(--foreground))" }}
              >
                {selectedFileName}
              </DialogTitle>

              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setWordZoom((prev) => Math.max(prev - 0.25, 0.5))
                  }
                  disabled={wordZoom <= 0.5}
                  className="h-7 w-7 p-0"
                  title="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </Button>
                <span className="text-xs font-medium min-w-[40px] text-center text-muted-foreground">
                  {Math.round(wordZoom * 100)}%
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setWordZoom((prev) => Math.min(prev + 0.25, 3))
                  }
                  disabled={wordZoom >= 3}
                  className="h-7 w-7 p-0"
                  title="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </Button>
              </div>
            </DialogHeader>

            <div
              className="flex-1 overflow-auto"
              style={{ background: "hsl(var(--muted))" }}
            >
              <div
                className="h-full w-full"
                style={{
                  transform: `scale(${wordZoom})`,
                  transformOrigin: "top center",
                }}
              >
                <iframe
                  src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(
                    selectedFileUrl,
                  )}`}
                  className="h-full w-full border-0"
                  title="Word Viewer"
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* TEXT VIEWER */}
        <Dialog open={openTextDialog} onOpenChange={setOpenTextDialog}>
          <DialogContent
            className="w-[92vw] max-w-6xl h-[88vh] rounded-3xl border shadow-2xl flex flex-col"
            style={{
              borderColor: "hsl(var(--border))",
              background: "hsl(var(--card))",
            }}
          >
            <DialogHeader
              className="border-b pb-4"
              style={{ borderColor: "hsl(var(--border))" }}
            >
              <DialogTitle
                className="truncate text-lg font-semibold"
                style={{ color: "hsl(var(--foreground))" }}
              >
                {selectedFileName}
              </DialogTitle>
            </DialogHeader>

            <ScrollArea
              className="mt-4 flex-1 rounded-2xl border p-5"
              style={{
                borderColor: "hsl(var(--border))",
                background: "hsl(var(--muted))",
              }}
            >
              <pre
                className="whitespace-pre-wrap font-mono text-sm"
                style={{ color: "hsl(var(--foreground))" }}
              >
                {textContent}
              </pre>
            </ScrollArea>
          </DialogContent>
        </Dialog>

        {/* EXCEL VIEWER */}
        <Dialog open={openExcelDialog} onOpenChange={setOpenExcelDialog}>
          <DialogContent
            className="w-[96vw] max-w-[1800px] h-[94vh] overflow-hidden rounded-3xl border p-0 shadow-2xl flex flex-col"
            style={{
              borderColor: "hsl(var(--border))",
              background: "hsl(var(--background))",
            }}
          >
            <DialogHeader
              className="border-b px-6 py-5"
              style={{
                borderColor: "hsl(var(--border))",
                background: "hsl(var(--muted))",
              }}
            >
              <DialogTitle
                className="truncate text-lg font-semibold"
                style={{ color: "hsl(var(--foreground))" }}
              >
                {selectedFileName}
              </DialogTitle>
            </DialogHeader>

            <div
              className="flex-1 overflow-hidden"
              style={{ background: "hsl(var(--muted))" }}
            >
              <iframe
                src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(
                  selectedFileUrl,
                )}`}
                className="h-full w-full border-0"
                title="Excel Viewer"
              />
            </div>
          </DialogContent>
        </Dialog>
{/* AUDIT TRAIL */}

<Dialog open={auditDialogOpen} onOpenChange={setAuditDialogOpen}>
 <DialogContent className="max-w-7xl h-[90vh] p-0 overflow-hidden flex flex-col">

    {/* Header */}
   <div className="border-b bg-white px-8 py-6 flex-shrink-0">
      <div className="flex items-center justify-between">

        <div>
          <h2 className="text-2xl font-bold">
            Audit trail for file
          </h2>

          <p className="text-sm text-gray-500 mt-1 truncate">
            {selectedFolderForMenu?.name}
          </p>
        </div>

    
      </div>
    </div>

    {/* Table */}

   <div className="flex-1 overflow-auto">

      {auditLoading ? (
        <div className="flex justify-center items-center ">
          Loading...
        </div>
      ) : auditHistory.length === 0 ? (
        <div className="flex justify-center items-center  text-gray-500">
          No audit history found.
        </div>
      ) : (
        <Table>

          <TableHeader className="sticky top-0 bg-gray-100 z-20">

            <TableRow>

              <TableHead className="w-[220px]">
                Account Name
              </TableHead>

              <TableHead className="w-[260px]">
                User
              </TableHead>

              <TableHead>
                Event
              </TableHead>

              <TableHead>
                Server Time
              </TableHead>

              <TableHead>
                Remarks
              </TableHead>

              {/* <TableHead>
                IP Address
              </TableHead>

              <TableHead>
                Browser
              </TableHead>

              <TableHead>
                OS
              </TableHead> */}

            </TableRow>

          </TableHeader>

          <TableBody>

            {auditHistory.map((audit) => (

              <TableRow
                key={audit._id}
                className="hover:bg-gray-50"
              >

                {/* Account */}

                <TableCell className="font-medium">
                  {audit.accountName}
                </TableCell>

                {/* User */}

                <TableCell>

                  <div className="flex gap-3">

                    <Avatar className="h-10 w-10">

                      <AvatarFallback>
                        {audit.user?.name?.charAt(0)}
                      </AvatarFallback>

                    </Avatar>

                    <div>

                      <div className="font-semibold">
                        {audit.user?.name}
                      </div>

                      <div className="text-xs text-blue-600">
                        {audit.user?.email}
                      </div>

                    </div>

                  </div>

                </TableCell>

                {/* Event */}

                <TableCell>

                  <Badge
                    className={
                      audit.event === "VIEW"
                        ? "bg-blue-100 text-blue-700"
                        : audit.event === "APPROVED"
                        ? "bg-green-100 text-green-700"
                        : audit.event === "SIGNED"
                        ? "bg-purple-100 text-purple-700"
                        : "bg-gray-100 text-gray-700"
                    }
                  >
                    {audit.event}
                  </Badge>

                </TableCell>

                {/* Time */}

                <TableCell>

                  <div>
                    {/* Pinned to en-US so the audit trail reads the same for
                        every admin, whatever locale their browser is set to. */}
                    {new Date(audit.createdAt).toLocaleDateString("en-US")}
                  </div>

                  <div className="text-xs text-gray-500">
                    {new Date(audit.createdAt).toLocaleTimeString()}
                  </div>

                </TableCell>

                {/* Remarks */}

                <TableCell>
                  {audit.remarks || "-"}
                </TableCell>

                {/* IP */}

                {/* <TableCell>

                  <div className="flex items-center gap-2">

                    <Globe className="h-4 w-4 text-gray-500" />

                    {audit.ipAddress}

                  </div>

                </TableCell> */}

                {/* Browser */}

                {/* <TableCell>

                  <div className="flex items-center gap-2">

                    <Monitor className="h-4 w-4 text-gray-500" />

                    {audit.browser ||
                      audit.userAgent ||
                      "Chrome"}

                  </div>

                </TableCell> */}

                {/* OS */}

                {/* <TableCell>
                  {audit.os || "Windows"}
                </TableCell> */}

              </TableRow>

            ))}

          </TableBody>

        </Table>
      )}

    </div>

  </DialogContent>
</Dialog>
        {/* LOCK/UNLOCK */}
        <Dialog open={bulkLockDialogOpen} onOpenChange={setBulkLockDialogOpen}>
          <DialogContent
            className="sm:max-w-md"
            style={{ background: "hsl(var(--card))" }}
          >
            <DialogHeader>
              <DialogTitle
                className="text-xl"
                style={{ color: "hsl(var(--foreground))" }}
              >
                Lock/Unlock Selected Items
              </DialogTitle>
              <DialogDescription
                className="text-base mt-2"
                style={{ color: "hsl(var(--muted-foreground))" }}
              >
                Do you want to lock or unlock the {selectedItems.size} selected
                item(s)?
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => setBulkLockDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="outline"
                onClick={() => handleBulkLock("unlock")}
                disabled={bulkOperationLoading}
              >
                Unlock
              </Button>
              <Button
                onClick={() => handleBulkLock("lock")}
                variant="default"
                disabled={bulkOperationLoading}
              >
                Lock
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* APPROVAL */}
        <ActionInProgressDialog
          open={confirmLeaveApproval}
          title="Approval request still sending"
          description="This request has not finished sending. Continue, or terminate and close?"
          onResume={() => setConfirmLeaveApproval(false)}
          onTerminate={() => {
            setConfirmLeaveApproval(false);
            handleCloseDialog();
          }}
        />

        <Dialog
          open={openApprovalDialog}
          // Same reasoning as the signature dialog below: refusing to close
          // from here leaves the shell up with its content already torn down
          // by Radix. handleCloseDialog takes no argument and always closes,
          // so it is only reached on a genuine dismissal.
          onOpenChange={(next) => {
            if (next) return;
            handleCloseDialog();
          }}
        >
          <DialogContent
            // The preventable dismissals are guarded here instead, so a stray
            // click or Escape mid-send asks rather than discarding.
            onInteractOutside={(event) => {
              if (!sending) return;
              event.preventDefault();
              setConfirmLeaveApproval(true);
            }}
            onEscapeKeyDown={(event) => {
              if (!sending) return;
              event.preventDefault();
              setConfirmLeaveApproval(true);
            }}
            className="sm:max-w-lg"
            style={{ background: "hsl(var(--card))" }}
          >
            <DialogHeader>
              <DialogTitle
                className="text-xl"
                style={{ color: "hsl(var(--foreground))" }}
              >
                Request Approval
              </DialogTitle>
              <DialogDescription
                style={{ color: "hsl(var(--muted-foreground))" }}
              >
                Send an approval request for this document
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Label
                htmlFor="description"
                className="text-sm font-medium mb-2 block"
                style={{ color: "hsl(var(--foreground))" }}
              >
                Description
              </Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Type a short description or note..."
                rows={4}
                className="resize-none"
                style={{
                  background: "hsl(var(--background))",
                  borderColor: "hsl(var(--border))",
                  color: "hsl(var(--foreground))",
                }}
              />
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={handleCloseDialog}>
                Cancel
              </Button>
              <Button
                onClick={handleRequestApproval}
                disabled={!description.trim() || sending}
              >
                {sending ? "Sending..." : "Send"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* SIGNATURE */}
        <ActionInProgressDialog
          open={confirmLeaveSignature}
          title="Close the signature request?"
          description="Fields placed on this document have not been sent yet and will be lost."
          continueLabel="Keep editing"
          terminateLabel="Discard and close"
          onResume={() => setConfirmLeaveSignature(false)}
          onTerminate={() => {
            setConfirmLeaveSignature(false);
            setShowBuilderFor(null);
            setToken(null);
            setBuilderTemplateId(null);
            setOpenDialog(false);
          }}
        />

        <Dialog
          open={openDialog}
          // Holding `open` true while Radix was already closing is what broke
          // the X: DialogContent renders its own Radix Close, which tears the
          // content down before onOpenChange runs. Refusing to close then left
          // the shell on screen with the builder iframe destroyed - blank, and
          // dead to further clicks. onOpenChange now always reflects reality.
          onOpenChange={(next) => {
            setOpenDialog(next);
            if (!next) {
              // Everything the embed depends on is cleared, not just the
              // document. The token in particular survived a close, so the
              // next open handed DocuSeal a changed token on the SAME mounted
              // component - which it does not reinitialise from, leaving a
              // blank builder inside an open dialog. A stale confirm flag
              // would likewise re-show its overlay over a fresh dialog.
              setShowBuilderFor(null);
              setToken(null);
              setBuilderTemplateId(null);
              setConfirmLeaveSignature(false);
            }
          }}
        >
          <DialogContent
            // The accidental dismissals are caught here instead. Unlike the X,
            // these are preventable before Radix changes state, so the builder
            // is never torn down and nothing is lost. The X stays a deliberate
            // close and acts immediately.
            onInteractOutside={(event) => {
              event.preventDefault();
              setConfirmLeaveSignature(true);
            }}
            onEscapeKeyDown={(event) => {
              event.preventDefault();
              setConfirmLeaveSignature(true);
            }}
            className="max-w-6xl w-[90vw] max-h-[90vh] p-0 flex flex-col"
            style={{ background: "hsl(var(--card))" }}
          >
            <DialogHeader className="p-6 pb-0">
              <DialogTitle
                className="text-xl"
                style={{ color: "hsl(var(--foreground))" }}
              >
                {selectedFolderForMenu?.name || "Document"}
              </DialogTitle>
            </DialogHeader>

            <div className="flex-1 overflow-auto p-6 pt-2">
              {token && showBuilderFor && (
                <DocusealBuilder
                  // A new signing session is a new embed. Without a key React
                  // reuses the instance and only swaps the token prop, which
                  // DocuSeal does not pick up - the second document opened
                  // would render blank.
                  key={token}
                  token={token}
                  submitters={submitters}
                  // Only the fields named for a signer ("Signature - Name
                  // (email)"), and the name is drawn on the box, so every
                  // field on the page shows whose it is. The generic grid
                  // made "Signature Field 1", with no signer on it (v1.74.0).
                  fields={builderFields}
                  onlyDefinedFields={true}
                  withCustomFieldsTab={false}
                  withFieldPlaceholder={true}
                  withSignatureId={false}
                  dateFormats={[DATE_FORMAT]}
                  customCss={customCss}

                  // DocuSeal's own Send and Recipients buttons are hidden.
                  // They create the submission inside DocuSeal, where the
                  // signing order comes from a "Preserve order" checkbox that
                  // defaults to sequential - the second signer is not emailed
                  // until the first has signed. We send it ourselves instead
                  // so every recipient is invited at once.
                  withSendButton={false}
                  withRecipientsButton={false}
                  // The builder hands back the template it is editing, on
                  // first load and after every save. That id is what the
                  // submission is created from.
                  onLoad={(data) => setBuilderTemplateId(data?.id ?? null)}
                  onSave={(data) => setBuilderTemplateId(data?.id ?? null)}

                  // @docuseal/react v1 has no onComplete prop - it was being
                  // ignored, so the dialog never closed after sending and the
                  // builder stayed open on the "SENT" state. onSend is the
                  // documented callback for "document sent to recipients".
                  onSend={() => {
                    // Same clean slate as a close - a sent session's token
                    // must not be left behind for the next document.
                    setShowBuilderFor(null);
                    setToken(null);
                    setBuilderTemplateId(null);
                    setOpenDialog(false);
                  }}
                />
        
              )}
            </div>

            {/* Our Send replaces the builder's. Placed outside the scrolling
                area so it stays reachable however long the document is. */}
            {token && showBuilderFor && (
              <div className="flex items-center justify-between gap-4 border-t px-6 py-4">
                <div className="flex flex-col gap-1">
                  <p className="text-xs text-muted-foreground">
                    {!submitters?.length
                      ? "No recipients found for this account."
                      : signInOrder
                        ? `${submitters.length} recipient(s) will be emailed one at a time, in order.`
                        : `${submitters.length} recipient(s) will be emailed at the same time.`}
                  </p>

                  {submitters?.length > 1 && (
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={signInOrder}
                        onChange={(e) => setSignInOrder(e.target.checked)}
                        disabled={isSendingSignature}
                        className="h-3.5 w-3.5 cursor-pointer"
                      />
                      Ask signers one at a time, in order
                    </label>
                  )}
                </div>

                <Button
                  onClick={handleSendForSignature}
                  disabled={!builderTemplateId || isSendingSignature}
                  className="min-w-[160px] rounded-xl"
                >
                  {isSendingSignature ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    "Send for signature"
                  )}
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* INVOICE LOCK */}
        <Dialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen}>
          <DialogContent
            className="max-w-5xl max-h-[80vh] overflow-hidden flex flex-col"
            style={{ background: "hsl(var(--card))" }}
          >
            <DialogHeader>
              <DialogTitle
                className="text-xl"
                style={{ color: "hsl(var(--foreground))" }}
              >
                Select Invoices To Lock
              </DialogTitle>
              <DialogDescription
                style={{ color: "hsl(var(--muted-foreground))" }}
              >
                Choose invoices to associate with this document
              </DialogDescription>
            </DialogHeader>
            <div className="overflow-auto flex-1">
              {invoiceList.length === 0 && (
                <div
                  className="text-center p-8"
                  style={{ color: "hsl(var(--muted-foreground))" }}
                >
                  No invoices found
                </div>
              )}
              <div className="overflow-x-auto mt-1">
                <Table>
                  <TableHeader
                    className="sticky top-0"
                    style={{ background: "hsl(var(--card))" }}
                  >
                    <TableRow style={{ borderColor: "hsl(var(--border))" }}>
                      <TableHead
                        className="w-[60px]"
                        style={{ color: "hsl(var(--foreground))" }}
                      >
                        Select
                      </TableHead>
                      <TableHead style={{ color: "hsl(var(--foreground))" }}>
                        Invoice #
                      </TableHead>
                      <TableHead style={{ color: "hsl(var(--foreground))" }}>
                        Description
                      </TableHead>
                      <TableHead style={{ color: "hsl(var(--foreground))" }}>
                        Created At
                      </TableHead>
                      <TableHead
                        className="text-right"
                        style={{ color: "hsl(var(--foreground))" }}
                      >
                        Amount
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoiceList.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="text-center"
                          style={{ color: "hsl(var(--muted-foreground))" }}
                        >
                          No invoices found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      invoiceList.map((inv) => {
                        const id = inv._id;
                        const checked = selectedInvoices.includes(id);

                        return (
                          <TableRow
                            key={id}
                            className={`cursor-pointer hover:bg-muted/50 transition-colors ${
                              checked ? "bg-primary/5" : ""
                            }`}
                            onClick={() => {
                              setSelectedInvoices((prev) => {
                                const updated = prev.includes(id)
                                  ? prev.filter((x) => x !== id)
                                  : [...prev, id];
                                console.log("Selected invoices:", updated);
                                return updated;
                              });
                            }}
                            style={{ borderColor: "hsl(var(--border))" }}
                          >
                            <TableCell>
                              <Checkbox checked={checked} />
                            </TableCell>
                            <TableCell
                              className="font-medium"
                              style={{ color: "hsl(var(--foreground))" }}
                            >
                              {inv.invoicenumber}
                            </TableCell>
                            <TableCell
                              style={{ color: "hsl(var(--foreground))" }}
                            >
                              {inv.description || "—"}
                            </TableCell>
                            <TableCell
                              style={{ color: "hsl(var(--foreground))" }}
                            >
                              {new Date(inv.createdAt).toLocaleDateString()}
                            </TableCell>
                            <TableCell
                              className="text-right font-semibold"
                              style={{ color: "hsl(var(--foreground))" }}
                            >
                              ₹{inv.summary?.total?.toLocaleString()}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
            <DialogFooter
              className="mt-4 pt-4 border-t"
              style={{ borderColor: "hsl(var(--border))" }}
            >
              <Button
                variant="outline"
                onClick={() => setInvoiceDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleSubmit}>Lock Invoice</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
 
};
