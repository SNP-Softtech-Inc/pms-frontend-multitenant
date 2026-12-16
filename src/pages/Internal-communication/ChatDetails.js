

// import React, { useEffect, useState, useRef } from "react";
// import { toast } from "react-toastify";
// import { MoreVertical, X, CornerUpLeft, Pencil, Trash2, SendHorizontal, Check, CheckCheck } from "lucide-react";
// import { useToastContext } from "../../context/ToastContext";
// import Editor from "../../components/textEditor/TextEditior";

// // ✅ AUTH
// import { useAuth } from "../../context/AuthContext";
// // ✅ API
// import { internalChatAPI } from "../../services/api";

// const ChatDetails = ({ chat, getsChatDetails, getsChatlist, onClose }) => {
//   const { user } = useAuth();
//   const loginUserId = user?._id || user?.id;
//  const { showToast } = useToastContext();
//   const [editDialogOpen, setEditDialogOpen] = useState(false);
//   const [editingMessage, setEditingMessage] = useState(null);
//   const [editContent, setEditContent] = useState("");
//   const [editorContent, setEditorContent] = useState("");
//   const [replyTo, setReplyTo] = useState(null);
//   const [menuOpenId, setMenuOpenId] = useState(null);
//   const [selectedMessage, setSelectedMessage] = useState(null);
//   const [highlightedId, setHighlightedId] = useState(null);

//   const messageRefs = useRef({});
//   const messagesEndRef = useRef(null);
//   const menuRef = useRef(null);

//   // Close context menu when clicking outside
//   useEffect(() => {
//     const handleClickOutside = (event) => {
//       if (menuRef.current && !menuRef.current.contains(event.target)) {
//         setMenuOpenId(null);
//       }
//     };
//     document.addEventListener("mousedown", handleClickOutside);
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, []);

//   useEffect(() => {
//     const style = document.createElement("style");
//     style.innerHTML = `
//       @keyframes flashHighlight {
//         0% { box-shadow: 0 0 0 4px hsl(var(--primary) / 0.35); }
//         100% { box-shadow: 0 0 0 4px transparent; }
//       }
//       .chat-msg-body p { margin: 0; }
//       .chat-msg-body a { color: hsl(var(--primary)); text-decoration: underline; }
//       @keyframes flashHighlight {
//     0% { box-shadow: 0 0 0 4px hsl(var(--primary) / 0.35); }
//     100% { box-shadow: 0 0 0 4px transparent; }
//   }
//   .chat-msg-body p { margin: 0; }
//   .chat-msg-body a { color: hsl(var(--primary)); text-decoration: underline; }

//   /* Composer: cap height, scroll inside, toolbar stays visible */
//   .chat-composer .ck-editor__editable {
//     max-height: 200px;
//     overflow-y: auto;
//   }
//   /* Images inside the composer stay small */
//   .chat-composer .ck-content img,
//   .chat-composer .ck-content figure.image {
//     max-height: 160px;
//     width: auto !important;
//     max-width: 100%;
//     object-fit: contain;
//   }

//   /* Images inside sent messages */
//   .chat-msg-body img {
//     max-width: 100%;
//     max-height: 240px;
//     height: auto;
//     border-radius: 8px;
//     object-fit: contain;
//   }
//     `;
//     document.head.appendChild(style);
//     return () => document.head.removeChild(style);
//   }, []);

//   // ================= FORMAT DATES =================
//   // "11 Nov 3:28 PM"
//   const formatDate = (timestamp) => {
//     const d = new Date(timestamp);
//     const day = d.getDate();
//     const month = d.toLocaleString("en-US", { month: "short" });
//     const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
//     return `${day} ${month} ${time}`;
//   };

//   // "11/11/2026" for the day separator
//   const formatDay = (timestamp) => new Date(timestamp).toLocaleDateString("en-GB");

//   // ================= SCROLL =================
//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   }, [chat?.description]);

//   // ================= SEND MESSAGE =================
//   const updateChatDescription = async () => {
//     try {
//       if (!editorContent.trim()) return;

//       const newDescription = {
//         message: editorContent,
//         fromwhome: user?.role,
//         senderid: loginUserId,
//         isRead: false,
//         time: new Date(),
//         ...(replyTo && { replyTo: replyTo._id }),
//       };

//       await internalChatAPI.addMessageToChat(chat._id, {
//         messageData: newDescription,
//       });

//       // toast.success("Message sent");
// showToast({title:"Message sent",type:"success"})
//       setEditorContent("");
//       setReplyTo(null);

//       getsChatlist();
//       getsChatDetails();
//     } catch (err) {
//       console.error(err);
//       // toast.error("Send failed");
//       showToast({title:"Send failed",type:"error"})
//     }
//   };

//   // ================= DELETE MESSAGE =================
//   const handleDeleteMessage = async (msg) => {
//     try {
//       await internalChatAPI.deleteMessage(chat._id, {
//         chatId: chat._id,
//         messageId: msg._id,
//       });

//       // toast.success("Deleted");
//       showToast({title:"Deleted",type:"success"})
//       setMenuOpenId(null);
//       getsChatDetails();
//       getsChatlist();
//     } catch (err) {
//       console.error(err);
//       // toast.error("Delete failed");
//       showToast({title:"Delete failed",type:"error"})
//     }
//   };

//   // ✅ CHECK EDIT TIME
//   // const canEditMessage = (time) => {
//   //   const msgTime = new Date(time).getTime();
//   //   const now = new Date().getTime();
//   //   return now - msgTime <= 10 * 60 * 1000; // 10 min
//   // };
//   // ✅ CHECK EDIT TIME
//   const canEditMessage = (time) => {
//     const msgTime = new Date(time).getTime();
//     const now = new Date().getTime();
//     return now - msgTime <= 10 * 60 * 1000; // 10 min
//   };

//   // ✅ OPEN EDIT
//   // const handleEditMessage = (msg) => {
//   //   if (!canEditMessage(msg.time)) {
//   //     toast.info("Edit time expired");
//   //     setMenuOpenId(null);
//   //     return;
//   //   }
//   //   setEditingMessage(msg);
//   //   setEditContent(msg.message);
//   //   setEditDialogOpen(true);
//   //   setMenuOpenId(null);
//   // };
//  // ✅ OPEN EDIT
// // ✅ OPEN EDIT
// const handleEditMessage = (msg) => {
//   if (!canEditMessage(msg.time)) {
//     showToast({
//       title: "Edit time expired",
//       description: "You can only edit a message within 10 minutes of sending it",
//       type: "info", // use "error" if your toast doesn't support "info"
//     });
//     setMenuOpenId(null);
//     return;
//   }
//   setEditingMessage(msg);
//   setEditContent(msg.message);
//   setEditDialogOpen(true);
//   setMenuOpenId(null);
// };
//   // ✅ SAVE EDIT
//   const handleSaveEdit = async () => {
//     if (!editContent.trim()) return;

//     try {
//       await internalChatAPI.updateMessage(chat._id, {
//         messageId: editingMessage._id,
//         newMessage: editContent,
//       });

//       // toast.success("Message updated");
// showToast({title:"Message updated",type:"success"})
//       setEditDialogOpen(false);
//       setEditingMessage(null);
//       setEditContent("");

//       getsChatDetails();
//     } catch (err) {
//       console.error(err);
//       // toast.error("Update failed");
//       showToast({title:"Update failed",type:"error"})
//     }
//   };

//   if (!chat) return null;

//   const isMine = (m) => m?.senderid?._id === loginUserId || m?.senderid === loginUserId;
//   const myName = user?.username || "You";
//   const senderName = (m) => (isMine(m) ? myName : m?.senderid?.username || "User");

//   return (
//     <div className="flex flex-col h-full font-sans antialiased text-foreground">
//       {/* ================= HEADER ================= */}
//       <header className="flex items-center justify-between px-6 py-4 border-b border-border bg-card shrink-0">
//         <div className="min-w-0">
//           <h2 className="text-base font-semibold text-foreground truncate">
//             {chat?.participants
//               ?.filter((u) => u._id !== loginUserId)
//               ?.map((u) => u.username)
//               ?.join(", ") || "Chat"}
//           </h2>
//           <p className="text-xs text-muted-foreground">{chat?.description?.length || 0} messages</p>
//         </div>

//         {onClose && (
//           <button
//             onClick={onClose}
//             aria-label="Close chat"
//             className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
//           >
//             <X className="h-5 w-5" />
//           </button>
//         )}
//       </header>

//       {/* ================= MESSAGES ================= */}
//       <main className="flex-1 overflow-y-auto px-5 py-4 bg-muted/50 space-y-3">
//         {chat.description?.map((msg, index) => {
//           const isMe = isMine(msg);
//           const repliedMsg = chat.description.find((m) => m._id === msg.replyTo);
//           const isMenuOpen = menuOpenId === msg._id;
//           const prev = chat.description[index - 1];
//           const showDay =
//             msg.time && (!prev || new Date(prev.time).toDateString() !== new Date(msg.time).toDateString());

//           return (
//             <React.Fragment key={msg._id}>
//               {/* DAY SEPARATOR PILL */}
//               {showDay && (
//                 <div className="flex justify-center">
//                   <span className="px-3 py-1 text-xs font-medium text-foreground bg-muted rounded-full">
//                     {formatDay(msg.time)}
//                   </span>
//                 </div>
//               )}

//               <div
//                 ref={(el) => {
//                   if (msg._id) messageRefs.current[msg._id] = el;
//                 }}
//                 className={`flex w-full ${isMe ? "justify-end" : "justify-start"}`}
//               >
//                 {/* MESSAGE CARD */}
//                 <div
//                   className={`relative min-w-[180px] max-w-[65%] rounded-xl border px-4 py-2.5 ${
//                     isMe ? "bg-primary/[0.07] border-primary/20" : "bg-muted/50 border-border"
//                   }`}
//                   style={highlightedId === msg._id ? { animation: "flashHighlight 2s ease-out" } : {}}
//                 >
//                   {/* Sender + menu */}
//                   <div className="flex items-center justify-between gap-6">
//                     <span className="text-xs font-medium text-foreground">{senderName(msg)}</span>

//                     <button
//                       onClick={(e) => {
//                         e.stopPropagation();
//                         setSelectedMessage(msg);
//                         setMenuOpenId(isMenuOpen ? null : msg._id);
//                       }}
//                       aria-label="Message options"
//                       className="-mr-1.5 p-0.5 rounded-md text-foreground hover:bg-foreground/5 transition-colors"
//                     >
//                       <MoreVertical className="h-3.5 w-3.5" />
//                     </button>
//                   </div>

//                   {/* Quoted reply */}
//                   {repliedMsg && (
//                     <div
//                       onClick={() => {
//                         const el = messageRefs.current[msg.replyTo];
//                         if (el) {
//                           el.scrollIntoView({ behavior: "smooth", block: "center" });
//                           setHighlightedId(msg.replyTo);
//                           setTimeout(() => setHighlightedId(null), 2000);
//                         }
//                       }}
//                       className="mt-1.5 px-2.5 py-1.5 rounded-lg border-l-[3px] border-primary bg-card/70 cursor-pointer hover:bg-card transition-colors"
//                     >
//                       <p className="text-[11px] font-semibold text-primary">{senderName(repliedMsg)}</p>
//                       <div
//                         className="chat-msg-body text-[11px] text-muted-foreground line-clamp-2"
//                         dangerouslySetInnerHTML={{ __html: repliedMsg.message }}
//                       />
//                     </div>
//                   )}

//                   {/* Message text */}
//                   <div
//                     className="chat-msg-body ProseMirror mt-1 text-[13px] leading-snug text-muted-foreground break-words"
//                     dangerouslySetInnerHTML={{ __html: msg.message }}
//                   />

//                   {/* Time + ticks */}
//                   {/* <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
//                     <span>{formatDate(msg.time)}</span>
//                     {isMe &&
//                       (msg.isRead ? (
//                         <CheckCheck className="h-3.5 w-3.5 text-primary" />
//                       ) : (
//                         <Check className="h-3.5 w-3.5 text-muted-foreground" />
//                       ))}
//                   </div> */}
//   {/* Time + ticks */}
//                   <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
//                     <span>{formatDate(msg.time)}</span>
//                     {isMe &&
//                       (msg.isRead ? (
//                         <CheckCheck className="h-3.5 w-3.5 text-primary" />
//                       ) : (
//                         <Check className="h-3.5 w-3.5 text-muted-foreground" />
//                       ))}
//                   </div>
//                   {/* DROPDOWN MENU */}
//                   {isMenuOpen && (
//                     <div
//                       ref={menuRef}
//                       className="absolute right-2 top-8 w-32 rounded-lg border border-border bg-card p-1 shadow-md z-20"
//                     >
//                       <button
//                         onClick={() => {
//                           setReplyTo(selectedMessage);
//                           setMenuOpenId(null);
//                         }}
//                         className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-foreground hover:bg-accent text-left"
//                       >
//                         <CornerUpLeft className="h-3.5 w-3.5" /> Reply
//                       </button>

//                       {selectedMessage && isMine(selectedMessage) && (
//                         <>
//                           {/* <button
//                             onClick={() => handleEditMessage(selectedMessage)}
//                             className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-foreground hover:bg-accent text-left"
//                           >
//                             <Pencil className="h-3.5 w-3.5" /> Edit
//                           </button> */}
//                           {canEditMessage(selectedMessage.time) ? (
//   <button
//     onClick={() => handleEditMessage(selectedMessage)}
//     className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-foreground hover:bg-accent text-left"
//   >
//     <Pencil className="h-3.5 w-3.5" /> Edit
//   </button>
// ) : (
//   <div
//     title="You can only edit a message within 10 minutes of sending it"
//     className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground/70 cursor-not-allowed"
//   >
//     <Pencil className="h-3.5 w-3.5" /> Edit expired
//   </div>
// )}
//                           <button
//                             onClick={() => handleDeleteMessage(selectedMessage)}
//                             className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-red-600 hover:bg-red-50 text-left"
//                           >
//                             <Trash2 className="h-3.5 w-3.5" /> Delete
//                           </button>
//                         </>
//                       )}
//                     </div>
//                   )}
//                 </div>
//               </div>
//             </React.Fragment>
//           );
//         })}
//         <div ref={messagesEndRef} />
//       </main>

//       {/* ================= FOOTER: reply preview + composer ================= */}
//       <footer className="border-t border-border bg-card px-6 py-4 shrink-0">
//         {replyTo && (
//           <div className="mb-3 flex items-start justify-between gap-4 rounded-lg border-l-[3px] border-primary bg-primary/[0.06] px-3 py-2">
//             <div className="min-w-0 text-xs">
//               <span className="block font-semibold text-primary mb-0.5">Replying to {senderName(replyTo)}</span>
//               <div
//                 className="chat-msg-body text-muted-foreground line-clamp-2"
//                 dangerouslySetInnerHTML={{ __html: replyTo.message }}
//               />
//             </div>
//             <button
//               onClick={() => setReplyTo(null)}
//               aria-label="Cancel reply"
//               className="text-muted-foreground/70 hover:text-foreground transition-colors shrink-0"
//             >
//               <X className="h-4 w-4" />
//             </button>
//           </div>
//         )}

    
//         <div className="flex items-end gap-3">
//   <div className="chat-composer flex-1 min-w-0">
//     <Editor value={editorContent} onChange={setEditorContent} />
//   </div>
//   <button
//     onClick={updateChatDescription}
//     className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-colors shrink-0 self-end"
//   >
//     <span>Send</span>
//     <SendHorizontal className="h-4 w-4" />
//   </button>
// </div>
//       </footer>

//       {/* ================= EDIT DIALOG ================= */}
//       {editDialogOpen && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
//           <div className="w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
//             <div className="flex items-center justify-between">
//               <h3 className="text-lg font-semibold text-foreground">Edit message</h3>
//               <button
//                 onClick={() => setEditDialogOpen(false)}
//                 aria-label="Close"
//                 className="p-1 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
//               >
//                 <X className="h-4 w-4" />
//               </button>
//             </div>

//             <div className="chat-composer"  style={{ maxWidth: 600 }}>
//               <Editor value={editContent} onChange={setEditContent} />
//             </div>

//             <div className="flex justify-end gap-2">
//               <button
//                 onClick={() => setEditDialogOpen(false)}
//                 className="h-9 px-4 rounded-lg text-sm font-medium border border-border bg-card text-foreground hover:bg-accent/60 transition-colors"
//               >
//                 Cancel
//               </button>
//               <button
//                 onClick={handleSaveEdit}
//                 className="h-9 px-4 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
//               >
//                 Save changes
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };

// export default ChatDetails;

import { formatUSDate } from "../../lib/usDate";
import React, { useEffect, useState, useRef } from "react";
import { MoreVertical, X, CornerUpLeft, Pencil, Trash2, SendHorizontal, Check, CheckCheck } from "lucide-react";
import { useToastContext } from "../../context/ToastContext";
import Editor from "../../components/textEditor/TextEditior";

// ✅ AUTH
import { useAuth } from "../../context/AuthContext";
// ✅ API
import { internalChatAPI } from "../../services/api";
import logger from "../../lib/logger";

const EDIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

const ChatDetails = ({ chat, getsChatDetails, getsChatlist, onClose }) => {
  const { user } = useAuth();
  const loginUserId = user?._id || user?.id;
  const { showToast } = useToastContext();

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingMessage, setEditingMessage] = useState(null);
  const [editContent, setEditContent] = useState("");
  const [editorContent, setEditorContent] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [highlightedId, setHighlightedId] = useState(null);

  const messageRefs = useRef({});
  const messagesEndRef = useRef(null);
  const menuRef = useRef(null);

  // ================= CLOSE MENU ON OUTSIDE CLICK =================
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpenId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ================= STYLES =================
  useEffect(() => {
    const style = document.createElement("style");
    style.innerHTML = `
      @keyframes flashHighlight {
        0% { box-shadow: 0 0 0 4px hsl(var(--primary) / 0.35); }
        100% { box-shadow: 0 0 0 4px transparent; }
      }
      .chat-msg-body p { margin: 0; }
      .chat-msg-body a { color: hsl(var(--primary)); text-decoration: underline; }

      /* Composer: cap the typing area and scroll inside it,
         so the toolbar and Send button stay visible */
      .chat-composer .ck-editor__editable,
      .chat-composer .ProseMirror {
        max-height: 260px;
        overflow-y: auto;
      }

      /* Composer images: only prevent overflow.
         No width/height overrides, so resize/crop handles keep working */
      .chat-composer img {
        max-width: 100%;
        height: auto;
      }

      /* Sent messages: a bubble with an image gets a real width,
         so saved percentage widths (e.g. width:50%) resolve correctly */
      .chat-bubble:has(img) {
        width: 65%;
      }
      .chat-msg-body figure {
        margin: 6px 0;
        max-width: 100%;
      }
      .chat-msg-body figure:not([style*="width"]) {
        width: 100%;
      }
      .chat-msg-body img {
        display: block;
        width: 100%;
        max-width: 100%;
        height: auto;
        max-height: 420px;
        object-fit: contain;
        border-radius: 8px;
        cursor: zoom-in;
      }
      /* Images not wrapped in a figure keep their natural size, capped to the bubble */
      .chat-msg-body > img,
      .chat-msg-body p > img {
        width: auto;
      }

      /* Quoted reply / reply preview: keep images tiny */
      .chat-msg-body.line-clamp-2 img {
        display: inline-block;
        width: auto;
        max-height: 40px;
        cursor: default;
      }
    `;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  // ================= FORMAT DATES =================
  // "11 Nov 3:28 PM"
  const formatDate = (timestamp) => {
    const d = new Date(timestamp);
    const day = d.getDate();
    const month = d.toLocaleString("en-US", { month: "short" });
    const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    return `${day} ${month} ${time}`;
  };

  // "11/11/2026" for the day separator
  const formatDay = (timestamp) => formatUSDate(timestamp);

  // ================= SCROLL =================
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat?.description]);

  // ================= SEND MESSAGE =================
  const updateChatDescription = async () => {
    try {
      if (!editorContent.trim()) return;

      const newDescription = {
        message: editorContent,
        fromwhome: user?.role,
        senderid: loginUserId,
        isRead: false,
        time: new Date(),
        ...(replyTo && { replyTo: replyTo._id }),
      };

      await internalChatAPI.addMessageToChat(chat._id, {
        messageData: newDescription,
      });

      showToast({ title: "Message sent", type: "success" });
      setEditorContent("");
      setReplyTo(null);

      getsChatlist();
      getsChatDetails();
    } catch (err) {
      logger.error(err);
      showToast({ title: "Send failed", type: "error" });
    }
  };

  // ================= DELETE MESSAGE =================
  const handleDeleteMessage = async (msg) => {
    try {
      await internalChatAPI.deleteMessage(chat._id, {
        chatId: chat._id,
        messageId: msg._id,
      });

      showToast({ title: "Deleted", type: "success" });
      setMenuOpenId(null);
      getsChatDetails();
      getsChatlist();
    } catch (err) {
      logger.error(err);
      showToast({ title: "Delete failed", type: "error" });
    }
  };

  // ================= EDIT =================
  const canEditMessage = (time) => Date.now() - new Date(time).getTime() <= EDIT_WINDOW_MS;

  const handleEditMessage = (msg) => {
    if (!canEditMessage(msg.time)) {
      showToast({
        title: "Edit time expired",
        description: "You can only edit a message within 10 minutes of sending it",
        type: "info", // use "error" if your toast doesn't support "info"
      });
      setMenuOpenId(null);
      return;
    }
    setEditingMessage(msg);
    setEditContent(msg.message);
    setEditDialogOpen(true);
    setMenuOpenId(null);
  };

  const handleSaveEdit = async () => {
    if (!editContent.trim()) return;

    try {
      await internalChatAPI.updateMessage(chat._id, {
        messageId: editingMessage._id,
        newMessage: editContent,
      });

      showToast({ title: "Message updated", type: "success" });
      setEditDialogOpen(false);
      setEditingMessage(null);
      setEditContent("");

      getsChatDetails();
    } catch (err) {
      logger.error(err);
      showToast({ title: "Update failed", type: "error" });
    }
  };

  // Open a clicked image full size in a new tab
  const handleMessageBodyClick = (e) => {
    if (e.target.tagName === "IMG" && e.target.src) {
      window.open(e.target.src, "_blank", "noopener,noreferrer");
    }
  };

  if (!chat) return null;

  const isMine = (m) => m?.senderid?._id === loginUserId || m?.senderid === loginUserId;
  const myName = user?.username || "You";
  const senderName = (m) => (isMine(m) ? myName : m?.senderid?.username || "User");

  return (
    <div className="flex flex-col h-full font-sans antialiased text-foreground">
      {/* ================= HEADER ================= */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border bg-card shrink-0">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground truncate">
            {chat?.participants
              ?.filter((u) => u._id !== loginUserId)
              ?.map((u) => u.username)
              ?.join(", ") || "Chat"}
          </h2>
          <p className="text-xs text-muted-foreground">{chat?.description?.length || 0} messages</p>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close chat"
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </header>

      {/* ================= MESSAGES ================= */}
      <main className="flex-1 min-h-0 overflow-y-auto px-5 py-4 bg-muted/50 space-y-3">
        {chat.description?.map((msg, index) => {
          const isMe = isMine(msg);
          const repliedMsg = chat.description.find((m) => m._id === msg.replyTo);
          const isMenuOpen = menuOpenId === msg._id;
          const prev = chat.description[index - 1];
          const showDay =
            msg.time && (!prev || new Date(prev.time).toDateString() !== new Date(msg.time).toDateString());

          return (
            <React.Fragment key={msg._id}>
              {/* DAY SEPARATOR PILL */}
              {showDay && (
                <div className="flex justify-center">
                  <span className="px-3 py-1 text-xs font-medium text-foreground bg-muted rounded-full">
                    {formatDay(msg.time)}
                  </span>
                </div>
              )}

              <div
                ref={(el) => {
                  if (msg._id) messageRefs.current[msg._id] = el;
                }}
                className={`flex w-full ${isMe ? "justify-end" : "justify-start"}`}
              >
                {/* MESSAGE CARD */}
                <div
                  className={`chat-bubble relative min-w-[180px] max-w-[65%] rounded-xl border px-4 py-2.5 ${
                    isMe ? "bg-primary/[0.07] border-primary/20" : "bg-muted/50 border-border"
                  }`}
                  style={highlightedId === msg._id ? { animation: "flashHighlight 2s ease-out" } : {}}
                >
                  {/* Sender + menu */}
                  <div className="flex items-center justify-between gap-6">
                    <span className="text-xs font-medium text-foreground">{senderName(msg)}</span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedMessage(msg);
                        setMenuOpenId(isMenuOpen ? null : msg._id);
                      }}
                      aria-label="Message options"
                      className="-mr-1.5 p-0.5 rounded-md text-foreground hover:bg-foreground/5 transition-colors"
                    >
                      <MoreVertical className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Quoted reply */}
                  {repliedMsg && (
                    <div
                      onClick={() => {
                        const el = messageRefs.current[msg.replyTo];
                        if (el) {
                          el.scrollIntoView({ behavior: "smooth", block: "center" });
                          setHighlightedId(msg.replyTo);
                          setTimeout(() => setHighlightedId(null), 2000);
                        }
                      }}
                      className="mt-1.5 px-2.5 py-1.5 rounded-lg border-l-[3px] border-primary bg-card/70 cursor-pointer hover:bg-card transition-colors"
                    >
                      <p className="text-[11px] font-semibold text-primary">{senderName(repliedMsg)}</p>
                      <div
                        className="chat-msg-body text-[11px] text-muted-foreground line-clamp-2"
                        dangerouslySetInnerHTML={{ __html: repliedMsg.message }}
                      />
                    </div>
                  )}

                  {/* Message text */}
                  <div
                    className="chat-msg-body ProseMirror mt-1 text-[13px] leading-snug text-muted-foreground break-words"
                    dangerouslySetInnerHTML={{ __html: msg.message }}
                    onClick={handleMessageBodyClick}
                  />

                  {/* Time + ticks */}
                  <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
                    <span>{formatDate(msg.time)}</span>
                    {isMe &&
                      (msg.isRead ? (
                        <CheckCheck className="h-3.5 w-3.5 text-primary" />
                      ) : (
                        <Check className="h-3.5 w-3.5 text-muted-foreground" />
                      ))}
                  </div>

                  {/* DROPDOWN MENU */}
                  {isMenuOpen && (
                    <div
                      ref={menuRef}
                      className="absolute right-2 top-8 w-32 rounded-lg border border-border bg-card p-1 shadow-md z-20"
                    >
                      <button
                        onClick={() => {
                          setReplyTo(selectedMessage);
                          setMenuOpenId(null);
                        }}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-foreground hover:bg-accent text-left"
                      >
                        <CornerUpLeft className="h-3.5 w-3.5" /> Reply
                      </button>

                      {selectedMessage && isMine(selectedMessage) && (
                        <>
                          {canEditMessage(selectedMessage.time) ? (
                            <button
                              onClick={() => handleEditMessage(selectedMessage)}
                              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-foreground hover:bg-accent text-left"
                            >
                              <Pencil className="h-3.5 w-3.5" /> Edit
                            </button>
                          ) : (
                            <div
                              title="You can only edit a message within 10 minutes of sending it"
                              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground/70 cursor-not-allowed"
                            >
                              <Pencil className="h-3.5 w-3.5" /> Edit expired
                            </div>
                          )}

                          <button
                            onClick={() => handleDeleteMessage(selectedMessage)}
                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-red-600 hover:bg-red-50 text-left"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </React.Fragment>
          );
        })}
        <div ref={messagesEndRef} />
      </main>

      {/* ================= FOOTER: reply preview + composer ================= */}
      <footer className="border-t border-border bg-card px-6 py-4 shrink-0 max-h-[60%] overflow-y-auto">
        {replyTo && (
          <div className="mb-3 flex items-start justify-between gap-4 rounded-lg border-l-[3px] border-primary bg-primary/[0.06] px-3 py-2">
            <div className="min-w-0 text-xs">
              <span className="block font-semibold text-primary mb-0.5">Replying to {senderName(replyTo)}</span>
              <div
                className="chat-msg-body text-muted-foreground line-clamp-2"
                dangerouslySetInnerHTML={{ __html: replyTo.message }}
              />
            </div>
            <button
              onClick={() => setReplyTo(null)}
              aria-label="Cancel reply"
              className="text-muted-foreground/70 hover:text-foreground transition-colors shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-3">
          <div className="chat-composer flex-1 min-w-0">
            <Editor value={editorContent} onChange={setEditorContent} />
          </div>
          <button
            onClick={updateChatDescription}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-colors shrink-0 self-end"
          >
            <span>Send</span>
            <SendHorizontal className="h-4 w-4" />
          </button>
        </div>
      </footer>

      {/* ================= EDIT DIALOG ================= */}
      {editDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">Edit message</h3>
              <button
                onClick={() => setEditDialogOpen(false)}
                aria-label="Close"
                className="p-1 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="chat-composer" style={{ maxWidth: 600 }}>
              <Editor value={editContent} onChange={setEditContent} />
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setEditDialogOpen(false)}
                className="h-9 px-4 rounded-lg text-sm font-medium border border-border bg-card text-foreground hover:bg-accent/60 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                className="h-9 px-4 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatDetails;