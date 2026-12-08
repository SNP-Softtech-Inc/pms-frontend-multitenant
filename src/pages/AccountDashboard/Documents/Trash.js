// import React, { useState, useEffect } from "react";
// import {
//   Typography,
//   Box,
//   Paper,
//   IconButton,
//   Menu,
//   MenuItem,
//   TableCell,
//   TableHead,
//   TableRow,
//   TableBody,
//   Table,
//   TableContainer,
//   Dialog,
//   DialogTitle,
//   DialogContent,
//   DialogActions,
//   Button,
//   TextField,
// } from "@mui/material";
// import MoreVertIcon from "@mui/icons-material/MoreVert";
// import DeleteIcon from "@mui/icons-material/Delete";
// import RestoreIcon from "@mui/icons-material/Restore";
// import { useParams } from "react-router-dom";
// import {
//   Folder as FolderClosedIcon,
//   FolderOpen as FolderOpenIcon,
// } from "lucide-react";
// import {accountDocsAPI} from "../../../services/api";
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
// const Trash = () => {
//   const { accountId } = useParams();
//   const FolderTreeView = ({ accountId }) => {
//     const [expandedFolders, setExpandedFolders] = useState({});
//     const [menuAnchorEl, setMenuAnchorEl] = useState(null);
//     const [selectedFolderForMenu, setSelectedFolderForMenu] = useState(null);
//     const [error, setError] = useState(null);
//     const [folderTree, setFolderTree] = useState([]);
//     const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
//     const [deleteConfirmText, setDeleteConfirmText] = useState("");
//     const [itemToDelete, setItemToDelete] = useState(null);

//     useEffect(() => {
//       fetchFolderTree(accountId);
//     }, [accountId]);

//     // API call to fetch folder tree for a given template ID
//   const fetchFolderTree = async (accountId) => {
//   try {
//     const res = await accountDocsAPI.listTrashedItems();

//     if (res.status === 200) {
//       // adjust based on your backend response
//       setFolderTree(res.data.contents?.Admin || []);
//     } else {
//       setError("Failed to fetch folder tree");
//     }
//   } catch (err) {
//     console.error(err);
//     setError("Error fetching folder tree");
//   }
// };
//     const toggleFolder = (path, isReadOnly) => {
//       // if (isReadOnly) return;
//       setExpandedFolders((prev) => ({
//         ...prev,
//         [path]: !prev[path],
//       }));
//     };

//     const handleMenuOpen = (event, folder) => {
//       event.stopPropagation();
//       setMenuAnchorEl(event.currentTarget);
//       setSelectedFolderForMenu(folder);
//     };

//     const handleMenuClose = () => {
//       setMenuAnchorEl(null);
//     };

//     // Update getAllChildrenPaths to work with item.path
//     const getAllChildrenPaths = (item) => {
//       const paths = [item.path];
//       if (item.children && item.children.length > 0) {
//         item.children.forEach((child) => {
//           paths.push(...getAllChildrenPaths(child));
//         });
//       }
//       return paths;
//     };

//    const restoreItem = async (item) => {
//   try {
//     const res = await accountDocsAPI.restoreItem({
//       targetPath: item.path,
//     });

//     const successMsg =
//       res?.data?.message || "Item restored successfully";

//     toast.success(successMsg);
//     await fetchFolderTree(accountId);
//   } catch (err) {
//     console.error(err);

//     const errorMsg =
//       err?.response?.data?.message || "Restore failed";

//     toast.error(errorMsg);
//   }
// };
//     const handleDownload = async (item) => {
//   try {
//     const res = await accountDocsAPI.downloadItems({
//       paths: item.path, // backend supports string or array
//     });

//     const blob = new Blob([res.data]);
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

//     const errorMsg =
//       err?.response?.data?.error || "Download failed";

//     toast.error(errorMsg);
//   }
// };
//     // 🗑️ Delete File or Folder (Universal)
//     const deleteItem = async (item) => {
//   if (!item?.path) {
//     toast.error("Invalid path");
//     return;
//   }

//   try {
//     const res = await accountDocsAPI.deleteItem({
//       targetPath: item.path,
//     });

//     const successMsg =
//       res?.data?.message || "Deleted successfully";

//     toast.success(successMsg);

//     await fetchFolderTree(accountId);
//   } catch (err) {
//     console.error(err);

//     const errorMsg =
//       err?.response?.data?.message || "Delete failed";

//     toast.error(errorMsg);
//   }
// };

//     const getFileIcon = (fileName) => {
//       const ext = fileName.split(".").pop().toLowerCase();

//       switch (ext) {
//         case "pdf":
//           return <FaFilePdf color="#d32f2f" size={18} />;
//         case "jpg":
//         case "jpeg":
//         case "png":
//         case "gif":
//           return <FaFileImage color="#1976d2" size={18} />;
//         case "doc":
//         case "docx":
//           return <FaFileWord color="#1565c0" size={18} />;
//         case "xls":
//         case "xlsx":
//           return <FaFileExcel color="#2e7d32" size={18} />;
//         case "txt":
//         case "md":
//           return <FaFileAlt color="#616161" size={18} />;
//         default:
//           return <AiFillFileUnknown color="#757575" size={18} />;
//       }
//     };

//     const formatUploadedAt = (dateValue) => {
//       if (!dateValue) return "";

//       // If already in "DEC-19 2025" format
//       if (
//         typeof dateValue === "string" &&
//         /^[A-Z]{3}-\d{2} \d{4}$/.test(dateValue)
//       ) {
//         return dateValue;
//       }

//       const date = new Date(dateValue);
//       if (isNaN(date)) return dateValue;

//       return date
//         .toLocaleDateString("en-US", {
//           month: "short",
//           day: "2-digit",
//           year: "numeric",
//         })
//         .toUpperCase()
//         .replace(",", "") // remove comma
//         .replace(" ", "-"); // replace first space with dash
//     };
  
// // const TrashedInfo = ({ meta }) => {
// //   if (!meta?.trash?.trashedAt) return null;

// //   const trashedAt = new Date(meta.trash.trashedAt);
// //   const now = new Date();

// //   // Calculate remaining time until 60 days
// //   const diffTime = trashedAt.getTime() + 60 * 24 * 60 * 60 * 1000 - now.getTime(); // 60 days in ms
// //   const remainingDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

// //   // Format trashed date
// //   const formattedDate = trashedAt
// //     .toLocaleDateString("en-US", {
// //       month: "short",
// //       day: "2-digit",
// //       year: "numeric",
// //     })
// //     .toUpperCase()
// //     .replace(",", ""); // e.g., DEC-29 2025

// //   return (
// //     <Typography variant="caption" sx={{ fontWeight: "bold" }}>
// //       {formattedDate} ({remainingDays > 0 ? `${remainingDays} day${remainingDays > 1 ? "s" : ""} left` : "Deleting soon"})
// //     </Typography>
// //   );
// // };

// const TrashedInfo = ({ meta }) => {
//   if (!meta?.trash?.trashedAt) return null;

//   const trashedAt = new Date(meta.trash.trashedAt);
//   const now = new Date();

//   const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

//   // Remaining time
//   const diffTime = trashedAt.getTime() + TWO_HOURS_MS - now.getTime();

//   if (diffTime <= 0) {
//     return (
//       <Typography variant="caption" sx={{ fontWeight: "bold", color: "error.main" }}>
//         Deleting soon
//       </Typography>
//     );
//   }

//   const remainingMinutes = Math.ceil(diffTime / (1000 * 60));
//   const hours = Math.floor(remainingMinutes / 60);
//   const minutes = remainingMinutes % 60;

//   // Format trashed date
//   const formattedDate = trashedAt
//     .toLocaleDateString("en-US", {
//       month: "short",
//       day: "2-digit",
//       year: "numeric",
//     })
//     .toUpperCase()
//     .replace(",", "");

//   return (
//     <Typography variant="caption" sx={{ fontWeight: "bold" }}>
//       {formattedDate} (
//       {hours > 0 && `${hours} hr${hours > 1 ? "s" : ""} `}
//       {minutes > 0 && `${minutes} min${minutes > 1 ? "s" : ""}`} left)
//     </Typography>
//   );
// };

//     const findNewSystemTag = (item) => {
//       // console.log("Finding 'New' tag in item:", item);
//       // Check current item
//       const newTag = item.meta?.tags?.find(
//         (tag) => tag.isSystemTag && tag.tagName === "New"
//       );

//       if (newTag) return newTag;

//       // Check children recursively
//       if (item.children && item.children.length > 0) {
//         for (const child of item.children) {
//           const childTag = findNewSystemTag(child);
//           if (childTag) return childTag;
//         }
//       }

//       return null;
//     };

//     const renderTrashedRows = (items, level = 0, parentPath = "") => {
//       return items.map((item) => {
//         const fullPath = item.path;
//         const meta = item.meta || {};
//         const isFolder = item.type === "folder";

//         const showMenu =
//           level === 0 && (item.type === "folder" || item.type === "file");

//         const getAllChildrenPaths = (item) => {
//           const paths = [item.path];
//           if (item.children && item.children.length > 0) {
//             item.children.forEach((child) => {
//               paths.push(...getAllChildrenPaths(child));
//             });
//           }
//           return paths;
//         };

//         return (
//           <React.Fragment key={fullPath}>
//             <TableRow
//               sx={{
//                 backgroundColor: level % 2 === 0 ? "#fafafa" : "white",
//                 "&:hover": { backgroundColor: "#f5f5f5" },
//               }}
//             >
//               <TableCell sx={{ paddingLeft: level * 4 + 2 }}>
//                 <Box sx={{ display: "flex", alignItems: "center" }}>
//                   {isFolder ? (
//                     <>
//                       <IconButton
//                         size="small"
//                         onClick={() => toggleFolder(fullPath)}
//                         sx={{ mr: 0.5 }}
//                       >
//                         {expandedFolders[fullPath] ? (
//                           <FolderOpenIcon />
//                         ) : (
//                           <FolderClosedIcon />
//                         )}
//                       </IconButton>
//                       <Typography
//                         variant="body2"
//                         sx={{
//                           ml: 0.5,
//                           fontWeight: "medium",
//                           cursor: "pointer",
//                         }}
//                         onClick={() => toggleFolder(fullPath)}
//                       >
//                         {item.name} (Trashed)
//                       </Typography>
//                     </>
//                   ) : (
//                     <Box sx={{ display: "flex", alignItems: "center" }}>
//                       <Box sx={{ mr: 1 }}>{getFileIcon(item.name)}</Box>
//                       <Typography
//                         variant="body2"
//                         sx={{ cursor: "not-allowed" }}
//                       >
//                         {item.name} (Trashed)
//                       </Typography>
//                     </Box>
//                   )}
//                 </Box>
//               </TableCell>

//               <TableCell>
//                 {level === 0 && <TrashedInfo meta={meta} />}
//               </TableCell>

//               <TableCell align="right">
//                 {showMenu && (
//                   <IconButton
//                     size="small"
//                     onClick={(e) => handleMenuOpen(e, { ...item, fullPath })}
//                   >
//                     <MoreVertIcon />
//                   </IconButton>
//                 )}
//               </TableCell>
//             </TableRow>

//             {isFolder &&
//               expandedFolders[fullPath] &&
//               item.children &&
//               item.children.length > 0 &&
//               renderTrashedRows(item.children, level + 1, fullPath)}
//           </React.Fragment>
//         );
//       });
//     };

//     return (
//       <Box sx={{ margin: "auto", p: 3 }}>
//         <Paper elevation={3} sx={{ p: 2, mt: 3 }}>
//           <Typography variant="h6" gutterBottom>
//             📜 Folder Explorer
//           </Typography>
// <Box
//   sx={{
//     mb: 2,
//     p: 1.5,
//     borderRadius: 1,
//     backgroundColor: "#fff8e1",
//     border: "1px solid #ffe082",
//   }}
// >
//   <Typography variant="body2" sx={{ fontWeight: 500 }}>
//     ⚠️ Items in Trash will be <strong>permanently deleted after 60 days</strong>.
//     <br />
//     Please restore important files or folders before this period.
//   </Typography>
// </Box>
//           {folderTree && folderTree.length > 0 ? (
//             <>
//               <TableContainer>
//                 <Table size="small">
//                   <TableHead>
//                     <TableRow>
//                       <TableCell>Name</TableCell>

//                       <TableCell>Trashed</TableCell>

//                       <TableCell align="right">Actions</TableCell>
//                     </TableRow>
//                   </TableHead>
//                   <TableBody>{renderTrashedRows(folderTree)}</TableBody>
//                 </Table>
//               </TableContainer>
//             </>
//           ) : (
//             <Typography sx={{ p: 2, textAlign: "center" }}>
//               🗑️ Trash is empty.
//             </Typography>
//           )}
//         </Paper>
//         <Menu
//           anchorEl={menuAnchorEl}
//           open={Boolean(menuAnchorEl)}
//           onClose={handleMenuClose}
//         >
//           {selectedFolderForMenu && (
//             <>
//               <MenuItem
//                 onClick={() => {
//                   restoreItem(selectedFolderForMenu);
//                   handleMenuClose();
//                 }}
//               >
//                 <RestoreIcon sx={{ mr: 1 }} />
//                 Restore
//               </MenuItem>

//               {/* <MenuItem
//                 onClick={() => {
//                   deleteItem(selectedFolderForMenu);
//                   handleMenuClose();
//                 }}
//                 sx={{ color: "error.main" }}
//               > */}
//               <MenuItem
//                 onClick={() => {
//                   setItemToDelete(selectedFolderForMenu);
//                   setDeleteConfirmText("");
//                   setDeleteDialogOpen(true);
//                   handleMenuClose();
//                 }}
//                 sx={{ color: "error.main" }}
//               >
//                 <DeleteIcon sx={{ mr: 1 }} />
//                 Delete Permanently
//               </MenuItem>
//               <MenuItem
//                 onClick={() => {
//                   handleDownload(selectedFolderForMenu);
//                   handleMenuClose();
//                 }}
//               >
//                 <DownloadIcon sx={{ mr: 1 }} />
//                 Download
//               </MenuItem>
//             </>
//           )}
//         </Menu>

//         <Dialog
//           open={deleteDialogOpen}
//           onClose={() => setDeleteDialogOpen(false)}
//           maxWidth="xs"
//           fullWidth
//         >
//           <DialogTitle sx={{ color: "error.main" }}>
//             Delete Permanently
//           </DialogTitle>

//           <DialogContent>
//             <Typography variant="body2" sx={{ mb: 2 }}>
//               This action <strong>cannot be undone</strong>.
//               <br />
//               Type <strong>DELETE</strong> to confirm permanent deletion of:
//             </Typography>

//             <Typography variant="subtitle2" sx={{ mb: 1 }}>
//               {itemToDelete?.name}
//             </Typography>

//             <TextField
//               autoFocus
//               fullWidth
//               placeholder="Type DELETE"
//               value={deleteConfirmText}
//               onChange={(e) => setDeleteConfirmText(e.target.value)}
//               error={
//                 deleteConfirmText.length > 0 && deleteConfirmText !== "DELETE"
//               }
//               helperText={
//                 deleteConfirmText && deleteConfirmText !== "DELETE"
//                   ? "You must type DELETE exactly"
//                   : " "
//               }
//             />
//           </DialogContent>

//           <DialogActions>
//             <Button
//               onClick={() => setDeleteDialogOpen(false)}
//               variant="outlined"
//             >
//               Cancel
//             </Button>

//             <Button
//               variant="contained"
//               color="error"
//               disabled={deleteConfirmText !== "DELETE"}
//               onClick={async () => {
//                 await deleteItem(itemToDelete);
//                 setDeleteDialogOpen(false);
//                 setItemToDelete(null);
//               }}
//             >
//               Delete Permanently
//             </Button>
//           </DialogActions>
//         </Dialog>
//       </Box>
//     );
//   };
//   return (
//     <Box>
//       <FolderTreeView accountId={accountId} />
//     </Box>
//   );
// };

// export default Trash;


import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import RecordLink from "../../../components/RecordLink";
import { isOfficeFile, previewUrl } from "../../../lib/filePreview";
import { accountDocsAPI } from "../../../services/api";
import { useAutoRefresh } from "../../../hooks/useAutoRefresh";
import { keepIfSame } from "../../../lib/autoRefresh";
import {useToastContext} from "../../../context/ToastContext";

import {
  Folder as FolderClosedIcon,
  FolderOpen as FolderOpenIcon,
} from "lucide-react";

import {
  FaFilePdf,
  FaFileWord,
  FaFileExcel,
  FaFileImage,
  FaFileAlt,
} from "react-icons/fa";
import { AiFillFileUnknown } from "react-icons/ai";

import { Button } from "../../../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "../../../components/ui/dropdown-menu";

import {
  Table,
  TableHeader,
  TableHead,
  TableRow,
  TableBody,
  TableCell,
} from "../../../components/ui/table";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../../components/ui/dialog";

import { Input } from "../../../components/ui/input";
import { Checkbox } from "../../../components/ui/checkbox";

import { MoreVertical, Trash2, RotateCcw, Download } from "lucide-react";
import logger from "../../../lib/logger";

const Trash = () => {
  const { accountId } = useParams();
  const {showToast} = useToastContext();
logger.log("Account ID in Trash component:", accountId);
  const FolderTreeView = ({ accountId }) => {
    const [expandedFolders, setExpandedFolders] = useState({});
    const [selectedFolderForMenu, setSelectedFolderForMenu] = useState(null);
    const [error, setError] = useState(null);
    const [folderTree, setFolderTree] = useState([]);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [deleteConfirmText, setDeleteConfirmText] = useState("");
    const [itemToDelete, setItemToDelete] = useState(null);
    // Bulk selection. itemToDelete stays null for a bulk delete, which is how
    // the shared confirmation dialog tells the two flows apart.
    const [selectedPaths, setSelectedPaths] = useState(new Set());
    const [bulkDeleting, setBulkDeleting] = useState(false);

    useEffect(() => {
      fetchFolderTree(accountId);
    }, [accountId]);

    // Every path in the tree, parents and children alike, so "select all"
    // covers rows hidden inside collapsed folders too.
    const flattenPaths = (items) =>
      items.flatMap((item) => [
        item.path,
        ...(item.children ? flattenPaths(item.children) : []),
      ]);

    const allPaths = flattenPaths(folderTree);
    const allSelected =
      allPaths.length > 0 && allPaths.every((p) => selectedPaths.has(p));
    const someSelected = selectedPaths.size > 0 && !allSelected;

    // Ticking a folder ticks everything inside it. Deleting a folder already
    // takes its contents, so leaving the children visibly unchecked while
    // they were about to be deleted anyway was misleading. Paths are
    // hierarchical, so a descendant is any path under "<folder>/".
    const withDescendants = (path) => [
      path,
      ...allPaths.filter((p) => p.startsWith(`${path}/`)),
    ];

    const toggleSelected = (path) => {
      setSelectedPaths((prev) => {
        const next = new Set(prev);
        const family = withDescendants(path);

        // Whether the clicked row was on decides the direction for the whole
        // subtree, so one click never leaves it half-toggled.
        if (next.has(path)) {
          family.forEach((p) => next.delete(p));
        } else {
          family.forEach((p) => next.add(p));
        }

        return next;
      });
    };

    const toggleSelectAll = () => {
      setSelectedPaths((prev) =>
        prev.size === allPaths.length ? new Set() : new Set(allPaths),
      );
    };

    // Deleting a folder removes everything under it, so sending a child path
    // as well would come back as a "not found" error for something that was
    // deleted on purpose. Keep only the topmost selected path of each branch.
    const collapseToTopLevel = (paths) =>
      paths.filter(
        (path) => !paths.some((other) => path.startsWith(`${other}/`)),
      );

    const fetchFolderTree = async () => {
      try {
        // const res = await accountDocsAPI.listTrashedItems();
           const res = await accountDocsAPI.listTrashedItems(accountId);
        if (res.status === 200) {
          setFolderTree([
            ...(res.data.contents?.Admin || []),
            ...(res.data.contents?.Unknown || []),
          ]);
        } else {
          setError("Failed to fetch folder tree");
        }
      } catch (err) {
        logger.error(err);
        setError("Error fetching folder tree");
      }
    };

    const toggleFolder = (path) => {
      setExpandedFolders((prev) => ({
        ...prev,
        [path]: !prev[path],
      }));
    };

    const restoreItem = async (item) => {
      try {
        const res = await accountDocsAPI.restoreItem({
          targetPath: item.path,
        });
        showToast({
          title: res?.data?.message || "Item restored successfully",
          type: "success",
        });
        await fetchFolderTree(accountId);
      } catch (err) {
        showToast({
          title: err?.response?.data?.message || "Restore failed",
          type: "error",
        });
      }
    };

    // Trashing only flags an item in its metadata - the file is still on
    // disk at the same path - so a trashed document can be opened and read
    // without restoring it first.
    const openTrashedFile = (item) => {
      if (!item?.path) return;

      const fileUrl = `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${item.path}`;
      const ext = item.name?.split(".").pop()?.toLowerCase() || "";
      const viewable = ["pdf", "jpg", "jpeg", "png", "gif", "webp", "txt"];

      if (viewable.includes(ext) || isOfficeFile(item.name)) {
        // Opened straight from the click with no await first, so the browser
        // does not treat it as an unsolicited popup. Excel/Word go through
        // the Office viewer (v1.88.0) rather than downloading.
        window.open(previewUrl(fileUrl, item.name), "_blank", "noopener,noreferrer");
      } else {
        // Anything the browser will not render is downloaded instead.
        const link = document.createElement("a");
        link.href = fileUrl;
        link.download = item.name || "download";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    };

    const handleDownload = async (item) => {
      try {
        const res = await accountDocsAPI.downloadItems({
          paths: item.path,
        });

        const blob = new Blob([res.data]);
        const url = window.URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = url;
        a.download = item.name || "download";
        a.click();

        window.URL.revokeObjectURL(url);
      } catch (err) {
        showToast({
          title: err?.response?.data?.error || "Download failed",
          type: "error",
        });
      }
    };

    const deleteItem = async (item) => {
      try {
        const res = await accountDocsAPI.deleteItem({
          targetPath: item.path,
        });
        showToast({
          title: res?.data?.message || "Deleted successfully",
          type: "success",
        });
        // Drop it from the selection too, so the count cannot keep referring
        // to something that is already gone.
        setSelectedPaths((prev) => {
          const next = new Set(prev);
          next.delete(item.path);
          return next;
        });
        await fetchFolderTree(accountId);
      } catch (err) {
        showToast({
          title: err?.response?.data?.message || "Delete failed",
          type: "error",
        });
      }
    };

    const bulkDeleteSelected = async () => {
      // Guard against a second request while the first is still running - the
      // confirm button is disabled too, but this covers a double submit.
      if (bulkDeleting || selectedPaths.size === 0) return;

      const paths = collapseToTopLevel(Array.from(selectedPaths));

      setBulkDeleting(true);
      try {
        const res = await accountDocsAPI.bulkDeleteItems({
          paths,
          accountId,
        });

        const summary = res?.data?.summary;
        const failed = summary?.failed ?? res?.data?.errors?.length ?? 0;
        const deleted = summary?.success ?? paths.length;

        // The API reports success:false when *any* item failed, so a partial
        // result must not be shown as a flat failure - say what got through.
        if (failed > 0) {
          showToast({
            title: `${deleted} item(s) deleted, ${failed} failed`,
            type: "warning",
          });
        } else {
          showToast({
            title: `${deleted} item(s) deleted permanently`,
            type: "success",
          });
        }

        setSelectedPaths(new Set());
        await fetchFolderTree(accountId);
      } catch (err) {
        showToast({
          title:
            err?.response?.data?.message ||
            "Failed to delete the selected items",
          type: "error",
        });
      } finally {
        setBulkDeleting(false);
      }
    };

    const getFileIcon = (fileName) => {
      const ext = fileName.split(".").pop().toLowerCase();

      switch (ext) {
        case "pdf":
          return <FaFilePdf className="text-red-600" size={18} />;
        case "jpg":
        case "jpeg":
        case "png":
          return <FaFileImage className="text-blue-600" size={18} />;
        case "doc":
        case "docx":
          return <FaFileWord className="text-blue-800" size={18} />;
        case "xls":
        case "xlsx":
          return <FaFileExcel className="text-green-700" size={18} />;
        case "txt":
          return <FaFileAlt className="text-muted-foreground" size={18} />;
        default:
          return <AiFillFileUnknown className="text-muted-foreground/70" size={18} />;
      }
    };

    // Retention is 60 days - the same figure the banner above this table
    // states. The countdown was computing against 2 hours, so a freshly
    // trashed item showed "1 hr 59 min left" and then flipped to "Deleting
    // soon" for the remaining 59-and-a-bit days.
    const TRASH_RETENTION_DAYS = 60;

    const TrashedInfo = ({ meta }) => {
      if (!meta?.trash?.trashedAt) return null;

      const trashedAt = new Date(meta.trash.trashedAt);
      if (isNaN(trashedAt.getTime())) return null;

      const expiresAt =
        trashedAt.getTime() + TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;
      const diffTime = expiresAt - Date.now();

      if (diffTime <= 0) {
        return <span className="text-red-500 text-xs">Deleting soon</span>;
      }

      const totalMins = Math.ceil(diffTime / 60000);
      const days = Math.floor(totalMins / (60 * 24));
      const hours = Math.floor((totalMins % (60 * 24)) / 60);
      const mins = totalMins % 60;

      // Coarse while it is far off, precise as it gets close - "45 days left"
      // is more use than a minute count two months out.
      let label;
      if (days > 0) {
        label = `${days} day${days === 1 ? "" : "s"} left`;
      } else if (hours > 0) {
        label = `${hours} hr ${mins} min left`;
      } else {
        label = `${mins} min left`;
      }

      return (
        <span
          className={`text-xs font-medium ${
            days < 7 ? "text-amber-600" : ""
          }`}
        >
          {label}
        </span>
      );
    };
const renderRows = (items, level = 0) =>
  items.map((item) => {
    const isFolder = item.type === "folder";

    return (
      <React.Fragment key={item.path}>
        <TableRow
          className="
            border-b border-border/60
            transition-colors duration-200
            hover:bg-muted/30
          "
        >
          {/* Selection */}
          <TableCell className="w-[48px] py-3 pl-4">
            <Checkbox
              checked={selectedPaths.has(item.path)}
              onCheckedChange={() => toggleSelected(item.path)}
              aria-label={`Select ${item.name}`}
            />
          </TableCell>

          {/* Name */}
          <TableCell
            className="pl-4 py-3"
            style={{
              paddingLeft: `${level * 20 + 16}px`,
            }}
          >
            <div className="flex items-center gap-2">
              {isFolder ? (
                <>
                  <button
                    onClick={() => toggleFolder(item.path)}
                    className="
                      flex h-7 w-7 items-center justify-center
                      rounded-md
                      text-muted-foreground
                      transition-colors
                      hover:bg-muted
                      hover:text-foreground
                    "
                  >
                    {expandedFolders[item.path] ? (
                      <FolderOpenIcon size={16} />
                    ) : (
                      <FolderClosedIcon size={16} />
                    )}
                  </button>

                  <span
                    className="
                      cursor-pointer
                      font-medium
                      text-foreground
                      transition-colors
                      hover:text-primary
                    "
                    style={{
                      fontFamily: "var(--font-family)",
                      fontSize:
                        "calc(0.9rem * parseFloat(var(--font-scale)) / 100)",
                    }}
                    onClick={() => toggleFolder(item.path)}
                  >
                    {item.name}
                    <span className="ml-1 text-muted-foreground text-xs">
                      (Trashed)
                    </span>
                  </span>
                </>
              ) : (
                <>
                  <div className="text-muted-foreground">
                    {getFileIcon(item.name)}
                  </div>

                  {/* v1.85.0: a real link, so right-click offers "Open link
                      in new tab / new window". A plain click still views or
                      downloads it as before (openTrashedFile). */}
                  <RecordLink
                    href={previewUrl(`${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${item.path}`, item.name)}
                    newTab
                    onOpen={() => openTrashedFile(item)}
                    title="Open document in a new tab"
                    className="text-left text-foreground no-underline underline-offset-2 transition-colors hover:text-primary hover:underline"
                    style={{
                      fontFamily: "var(--font-family)",
                      fontSize:
                        "calc(0.88rem * parseFloat(var(--font-scale)) / 100)",
                    }}
                  >
                    {item.name}
                    <span className="ml-1 text-muted-foreground text-xs">
                      (Trashed)
                    </span>
                  </RecordLink>
                </>
              )}
            </div>
          </TableCell>

          {/* Trashed Info */}
          <TableCell
            className="py-3 text-muted-foreground"
            style={{
              fontFamily: "var(--font-family)",
              fontSize:
                "calc(0.84rem * parseFloat(var(--font-scale)) / 100)",
            }}
          >
            <TrashedInfo meta={item.meta} />
          </TableCell>

          {/* Actions */}
          <TableCell className="py-3 text-right">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="
                    h-8 w-8 rounded-lg
                    text-muted-foreground
                    transition-all
                    hover:bg-muted
                    hover:text-foreground
                  "
                >
                  <MoreVertical size={16} />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="
                  w-52 rounded-xl
                  border border-border
                  bg-popover
                  shadow-xl
                "
              >
                <DropdownMenuItem
                  onClick={() => restoreItem(item)}
                  className="
                    cursor-pointer
                    rounded-md
                    focus:bg-muted
                  "
                >
                  <RotateCcw className="mr-2 h-4 w-4 text-primary" />
                  Restore
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => {
                    setItemToDelete(item);
                    setDeleteConfirmText("");
                    setDeleteDialogOpen(true);
                  }}
                  className="
                    cursor-pointer
                    rounded-md
                    text-destructive
                    focus:bg-destructive/10
                    focus:text-destructive
                  "
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete Permanently
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() => handleDownload(item)}
                  className="
                    cursor-pointer
                    rounded-md
                    focus:bg-muted
                  "
                >
                  <Download className="mr-2 h-4 w-4 text-muted-foreground" />
                  Download
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </TableCell>
        </TableRow>

        {isFolder &&
          expandedFolders[item.path] &&
          item.children &&
          renderRows(item.children, level + 1)}
      </React.Fragment>
    );
  });

// Auto refresh, inside the inner component (the outer one re-creates it).
// Only the list is set, kept as it is when unchanged; paused while a delete
// is being confirmed or run.
useAutoRefresh(
  async () => {
    const res = await accountDocsAPI.listTrashedItems(accountId);
    if (res.status === 200) {
      setFolderTree(
        keepIfSame([
          ...(res.data.contents?.Admin || []),
          ...(res.data.contents?.Unknown || []),
        ]),
      );
    }
  },
  { enabled: Boolean(accountId) && !deleteDialogOpen && !bulkDeleting },
);

return (
  <div className="p-4 md:p-6 bg-background min-h-full">
    <div
      className="
        overflow-hidden rounded-2xl
        border border-border
        bg-card
        shadow-sm
      "
    >
      {/* Header */}
      <div className="border-b border-border px-5 py-4">
        <h2
          className="text-lg font-semibold text-foreground"
          style={{
            fontFamily: "var(--font-family)",
            fontSize:
              "calc(1.05rem * parseFloat(var(--font-scale)) / 100)",
          }}
        >
          📜 Folder Explorer
        </h2>

        <p
          className="mt-1 text-muted-foreground"
          style={{
            fontFamily: "var(--font-family)",
            fontSize:
              "calc(0.8rem * parseFloat(var(--font-scale)) / 100)",
          }}
        >
          Browse and manage trashed folders and files
        </p>
      </div>

      {/* Warning */}
      <div className="px-5 pt-4">
        <div
          className="
            flex items-start gap-2
            rounded-xl border
            border-yellow-500/20
            bg-yellow-500/10
            px-4 py-3
          "
        >
          <span className="text-sm">⚠️</span>

          <p
            className="text-yellow-700 dark:text-yellow-300"
            style={{
              fontFamily: "var(--font-family)",
              fontSize:
                "calc(0.82rem * parseFloat(var(--font-scale)) / 100)",
            }}
          >
            Items will be permanently deleted after 60 days
          </p>
        </div>
      </div>

      {/* Bulk selection bar - only present once something is selected, so the
          destructive action stays out of the way during normal browsing. */}
      {selectedPaths.size > 0 && (
        <div className="px-5 pt-4">
          <div
            className="
              flex flex-wrap items-center justify-between gap-3
              rounded-xl border border-destructive/20
              bg-destructive/5
              px-4 py-3
            "
          >
            <span
              className="font-medium text-foreground"
              style={{
                fontFamily: "var(--font-family)",
                fontSize:
                  "calc(0.85rem * parseFloat(var(--font-scale)) / 100)",
              }}
            >
              {selectedPaths.size} item
              {selectedPaths.size === 1 ? "" : "s"} selected
            </span>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedPaths(new Set())}
                disabled={bulkDeleting}
                className="rounded-lg"
                style={{ fontFamily: "var(--font-family)" }}
              >
                Clear selection
              </Button>

              <Button
                variant="destructive"
                size="sm"
                disabled={bulkDeleting}
                onClick={() => {
                  // A null itemToDelete is what marks this as a bulk delete
                  // when the shared dialog is confirmed.
                  setItemToDelete(null);
                  setDeleteConfirmText("");
                  setDeleteDialogOpen(true);
                }}
                className="gap-1.5 rounded-lg disabled:opacity-50"
                style={{ fontFamily: "var(--font-family)" }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Permanently ({selectedPaths.size})
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="p-5">
        {folderTree.length > 0 ? (
          <div className="overflow-hidden rounded-xl border border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40 border-border">
                  <TableHead className="h-11 w-[48px] pl-4">
                    <Checkbox
                      checked={allSelected}
                      data-indeterminate={someSelected}
                      onCheckedChange={toggleSelectAll}
                      aria-label="Select all trashed items"
                    />
                  </TableHead>

                  <TableHead
                    className="
                      h-11 px-4
                      text-muted-foreground
                      font-semibold uppercase tracking-wide
                    "
                    style={{
                      fontFamily: "var(--font-family)",
                      fontSize:
                        "calc(0.72rem * parseFloat(var(--font-scale)) / 100)",
                    }}
                  >
                    Name
                  </TableHead>

                  <TableHead
                    className="
                      h-11 px-4
                      text-muted-foreground
                      font-semibold uppercase tracking-wide
                    "
                    style={{
                      fontFamily: "var(--font-family)",
                      fontSize:
                        "calc(0.72rem * parseFloat(var(--font-scale)) / 100)",
                    }}
                  >
                    Trashed
                  </TableHead>

                  <TableHead
                    className="
                      h-11 px-4 text-right
                      text-muted-foreground
                      font-semibold uppercase tracking-wide
                    "
                    style={{
                      fontFamily: "var(--font-family)",
                      fontSize:
                        "calc(0.72rem * parseFloat(var(--font-scale)) / 100)",
                    }}
                  >
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>{renderRows(folderTree)}</TableBody>
            </Table>
          </div>
        ) : (
          <div
            className="
              flex flex-col items-center justify-center
              rounded-xl border border-dashed border-border
              py-16 text-center
            "
          >
            <div
              className="
                mb-3 flex h-12 w-12 items-center justify-center
                rounded-full bg-muted
              "
            >
              <Trash2 className="h-5 w-5 text-muted-foreground" />
            </div>

            <p
              className="font-medium text-foreground"
              style={{
                fontFamily: "var(--font-family)",
                fontSize:
                  "calc(0.92rem * parseFloat(var(--font-scale)) / 100)",
              }}
            >
              Trash is empty
            </p>

            <p
              className="mt-1 text-muted-foreground"
              style={{
                fontFamily: "var(--font-family)",
                fontSize:
                  "calc(0.8rem * parseFloat(var(--font-scale)) / 100)",
              }}
            >
              Deleted items will appear here
            </p>
          </div>
        )}
      </div>
    </div>

    {/* Delete Dialog */}
    {/* <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
      <DialogContent
        className="
          rounded-2xl border-border
          bg-background shadow-2xl
        "
      >
        <DialogHeader>
          <DialogTitle
            className="text-destructive"
            style={{
              fontFamily: "var(--font-family)",
              fontSize:
                "calc(1rem * parseFloat(var(--font-scale)) / 100)",
            }}
          >
            Delete Permanently
          </DialogTitle>
        </DialogHeader>

        <p
          className="text-muted-foreground"
          style={{
            fontFamily: "var(--font-family)",
            fontSize:
              "calc(0.85rem * parseFloat(var(--font-scale)) / 100)",
          }}
        >
          Type <b className="text-foreground">DELETE</b> to confirm
        </p>

        <Input
          value={deleteConfirmText}
          onChange={(e) => setDeleteConfirmText(e.target.value)}
          placeholder="Type DELETE"
          className="
            border-border
            bg-background
            focus-visible:ring-1
            focus-visible:ring-primary
          "
          style={{
            fontFamily: "var(--font-family)",
          }}
        />

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setDeleteDialogOpen(false)}
            className="rounded-lg"
          >
            Cancel
          </Button>

          <Button
            variant="destructive"
            disabled={deleteConfirmText !== "DELETE"}
            onClick={async () => {
              await deleteItem(itemToDelete);
              setDeleteDialogOpen(false);
            }}
            className="rounded-lg"
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog> */}

    <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
  <DialogContent
    className="
      overflow-hidden
      rounded-2xl
      border border-border
      bg-background
      p-0
      shadow-2xl
    "
  >
    {/* Header */}
    <div className="border-b border-border bg-muted/20 px-6 py-5">
      <DialogHeader className="space-y-2">
        <div
          className="
            flex h-11 w-11 items-center justify-center
            rounded-xl
            bg-destructive/10
          "
        >
          <Trash2 className="h-5 w-5 text-destructive" />
        </div>

        <DialogTitle
          className="text-left font-semibold text-foreground"
          style={{
            fontFamily: "var(--font-family)",
            fontSize:
              "calc(1.05rem * parseFloat(var(--font-scale)) / 100)",
          }}
        >
          Delete Permanently
        </DialogTitle>

        <p
          className="text-left text-muted-foreground"
          style={{
            fontFamily: "var(--font-family)",
            fontSize:
              "calc(0.84rem * parseFloat(var(--font-scale)) / 100)",
          }}
        >
          {itemToDelete
            ? "This action cannot be undone."
            : `${selectedPaths.size} selected item${
                selectedPaths.size === 1 ? "" : "s"
              } will be permanently deleted. Any folder you selected takes its contents with it. This action cannot be undone.`}{" "}
          Type{" "}
          <span className="font-semibold text-foreground">
            DELETE
          </span>{" "}
          below to confirm permanent deletion.
        </p>
      </DialogHeader>
    </div>

    {/* Content */}
    <div className="space-y-5 px-6 py-5">
      <div className="space-y-2">
        <label
          className="block font-medium text-foreground"
          style={{
            fontFamily: "var(--font-family)",
            fontSize:
              "calc(0.82rem * parseFloat(var(--font-scale)) / 100)",
          }}
        >
          Confirmation
        </label>

       <Input
  value={deleteConfirmText}
  onChange={(e) => setDeleteConfirmText(e.target.value)}
  placeholder="Type DELETE"
  className="
    h-11 rounded-xl
    border border-border
    bg-background
    text-foreground
    placeholder:text-muted-foreground
    shadow-sm
    transition-all duration-200

    focus-visible:outline-none
    focus-visible:ring-2
    focus-visible:ring-primary/30
    focus-visible:border-primary

    dark:bg-muted/20
    dark:border-border/80
    dark:text-foreground
    dark:placeholder:text-muted-foreground
  "
  style={{
    fontFamily: "var(--font-family)",
    fontSize:
      "calc(0.88rem * parseFloat(var(--font-scale)) / 100)",
  }}
/>
      </div>

      {/* Footer */}
      <DialogFooter className="gap-2 sm:justify-end">
        <Button
          variant="outline"
          disabled={bulkDeleting}
          onClick={() => {
            setDeleteConfirmText("");
            setDeleteDialogOpen(false);
          }}
          className="
            rounded-xl
            border-border
            px-5
            transition-all
            hover:bg-muted
          "
          style={{
            fontFamily: "var(--font-family)",
          }}
        >
          Cancel
        </Button>

        <Button
          variant="destructive"
          disabled={deleteConfirmText !== "DELETE" || bulkDeleting}
          onClick={async () => {
            if (itemToDelete) {
              await deleteItem(itemToDelete);
            } else {
              await bulkDeleteSelected();
            }
            setDeleteConfirmText("");
            setDeleteDialogOpen(false);
          }}
          className="
            rounded-xl
            px-5
            shadow-sm
            transition-all
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
          style={{
            fontFamily: "var(--font-family)",
          }}
        >
          {bulkDeleting
            ? "Deleting..."
            : itemToDelete
              ? "Delete Permanently"
              : `Delete Permanently (${selectedPaths.size})`}
        </Button>
      </DialogFooter>
    </div>
  </DialogContent>
</Dialog>
  </div>
);
    // const renderRows = (items, level = 0) =>
    //   items.map((item) => {
    //     const isFolder = item.type === "folder";

    //     return (
    //       <React.Fragment key={item.path}>
    //         <TableRow className="hover:bg-muted/50">
    //           <TableCell className="pl-4">
    //             <div className="flex items-center gap-2">
    //               {isFolder ? (
    //                 <>
    //                   <button onClick={() => toggleFolder(item.path)}>
    //                     {expandedFolders[item.path] ? (
    //                       <FolderOpenIcon size={16} />
    //                     ) : (
    //                       <FolderClosedIcon size={16} />
    //                     )}
    //                   </button>
    //                   <span
    //                     className="cursor-pointer font-medium"
    //                     onClick={() => toggleFolder(item.path)}
    //                   >
    //                     {item.name} (Trashed)
    //                   </span>
    //                 </>
    //               ) : (
    //                 <>
    //                   {getFileIcon(item.name)}
    //                   <span>{item.name} (Trashed)</span>
    //                 </>
    //               )}
    //             </div>
    //           </TableCell>

    //           <TableCell>
    //             <TrashedInfo meta={item.meta} />
    //           </TableCell>

    //           <TableCell className="text-right">
    //             <DropdownMenu>
    //               <DropdownMenuTrigger asChild>
    //                 <Button variant="ghost" size="icon">
    //                   <MoreVertical size={16} />
    //                 </Button>
    //               </DropdownMenuTrigger>

    //               <DropdownMenuContent align="end">
    //                 <DropdownMenuItem
    //                   onClick={() => restoreItem(item)}
    //                 >
    //                   <RotateCcw className="mr-2 h-4 w-4" />
    //                   Restore
    //                 </DropdownMenuItem>

    //                 <DropdownMenuItem
    //                   onClick={() => {
    //                     setItemToDelete(item);
    //                     setDeleteDialogOpen(true);
    //                   }}
    //                   className="text-red-600"
    //                 >
    //                   <Trash2 className="mr-2 h-4 w-4" />
    //                   Delete Permanently
    //                 </DropdownMenuItem>

    //                 <DropdownMenuItem
    //                   onClick={() => handleDownload(item)}
    //                 >
    //                   <Download className="mr-2 h-4 w-4" />
    //                   Download
    //                 </DropdownMenuItem>
    //               </DropdownMenuContent>
    //             </DropdownMenu>
    //           </TableCell>
    //         </TableRow>

    //         {isFolder &&
    //           expandedFolders[item.path] &&
    //           item.children &&
    //           renderRows(item.children, level + 1)}
    //       </React.Fragment>
    //     );
    //   });

    // return (
    //   <div className="p-6">
    //     <div className="rounded-xl border bg-card p-4 shadow-sm">
    //       <h2 className="text-lg font-semibold mb-2">📜 Folder Explorer</h2>

    //       <div className="mb-3 rounded-md border bg-yellow-50 p-3 text-sm">
    //         ⚠️ Items will be permanently deleted after 60 days
    //       </div>

    //       {folderTree.length > 0 ? (
    //         <Table>
    //           <TableHeader>
    //             <TableRow>
    //               <TableHead>Name</TableHead>
    //               <TableHead>Trashed</TableHead>
    //               <TableHead className="text-right">
    //                 Actions
    //               </TableHead>
    //             </TableRow>
    //           </TableHeader>

    //           <TableBody>{renderRows(folderTree)}</TableBody>
    //         </Table>
    //       ) : (
    //         <div className="text-center py-6 text-muted-foreground">
    //           🗑️ Trash is empty
    //         </div>
    //       )}
    //     </div>

    //     {/* Delete Dialog */}
    //     <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
    //       <DialogContent>
    //         <DialogHeader>
    //           <DialogTitle className="text-red-600">
    //             Delete Permanently
    //           </DialogTitle>
    //         </DialogHeader>

    //         <p className="text-sm">
    //           Type <b>DELETE</b> to confirm
    //         </p>

    //         <Input
    //           value={deleteConfirmText}
    //           onChange={(e) => setDeleteConfirmText(e.target.value)}
    //           placeholder="Type DELETE"
    //         />

    //         <DialogFooter>
    //           <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
    //             Cancel
    //           </Button>

    //           <Button
    //             variant="destructive"
    //             disabled={deleteConfirmText !== "DELETE"}
    //             onClick={async () => {
    //               await deleteItem(itemToDelete);
    //               setDeleteDialogOpen(false);
    //             }}
    //           >
    //             Delete
    //           </Button>
    //         </DialogFooter>
    //       </DialogContent>
    //     </Dialog>
    //   </div>
    // );
  };

  return <FolderTreeView accountId={accountId} />;
};

export default Trash;