import React, { useState, useEffect } from "react";
import { useRef } from "react";

import cn from "classnames";
import FullLogo from "../Images/snp.png";
import Logo from "../Images/only s.png";
import { LayoutDashboard, ChevronDown, ChevronUp, Menu } from "lucide-react";
import { useNavigate, Outlet, useLocation } from "react-router-dom";
import LogoutButton from "../components/LogoutButton";
import { sidebarAPI, leftSidebarAPI } from "../services/api";
import NewContactDrawer from "./Account-Contact/NewContactDrawer";
import AccountContactDrawer from "./Account-Contact/AccountContactDrawer";
// React Icons
import * as AiIcons from "react-icons/ai";
import * as MdIcons from "react-icons/md";
import * as IoIcons from "react-icons/io5";
import * as GoIcons from "react-icons/go";
import * as LuIcons from "react-icons/lu";
import * as LiaIcons from "react-icons/lia";
import * as FiIcons from "react-icons/fi";
import * as RiIcons from "react-icons/ri";
import * as FaIcons from "react-icons/fa";
import CreateInvoiceDrawer from "./AccountDashboard/Invoices/CreateInvoiceDrawer";
import { authAPI } from "../services/api";
import NewChatDrawer from "./AccountDashboard/Communication/NewChatDrawer"; // adjust path
import JobDrawer from "./Workflow/JobDrawer";
import TasksDrawer from "./AccountTasks/TasksDrawer";
import { useAuth } from "../context/AuthContext";
import SearchComponent from "../components/SearchComponent";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "../components/ui/dropdown-menu";
import Cookies from "js-cookie";
import OfflinePaymentDrawer from "./AccountDashboard/Invoices/OfflinePaymentDrawer";
import logger from "../lib/logger";
const Dashboard = () => {
  const { user } = useAuth();
  const [permissions, setPermissions] = useState(null);

  const [isSmUp, setIsSmUp] = useState(window.innerWidth >= 640);

  useEffect(() => {
    const handleResize = () => {
      setIsSmUp(window.innerWidth >= 640);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const navigate = useNavigate();
  const location = useLocation();

  const [openPinned, setOpenPinned] = useState(true);
  // Hovering a collapsed sidebar reopens it. Kept separate from the pinned
  // state so moving the pointer away restores the collapsed sidebar rather
  // than silently changing what the toggle button remembers.
  const [hoverExpanded, setHoverExpanded] = useState(false);
  const open = openPinned || hoverExpanded;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarItems, setSidebarItems] = useState([]);
  const [openMenus, setOpenMenus] = useState({});
  const [plusAnchorEl, setPlusAnchorEl] = useState(null);
  const [plusMenuItems, setPlusMenuItems] = useState([]);
  const Icons = {
    ...AiIcons,
    ...MdIcons,
    ...IoIcons,
    ...GoIcons,
    ...LuIcons,
    ...LiaIcons,
    ...FiIcons,
    ...RiIcons,
    ...FaIcons,
  };
  const [openDrawer, setOpenDrawer] = useState(false);
  const [jobDrawerOpen, setJobDrawerOpen] = useState(false);
  const [contactDrawerOpen, setContactDrawerOpen] = useState(false);
  const [invoiceDrawer, setInvoiceDrawer] = useState(false);
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [tasksDrawerOpen, setTasksDrawerOpen] = useState(false);
  const [offlinePaymentDrawerOpen, setOfflinePaymentDrawerOpen] =
    useState(false);
  const handleChatDrawerOpen = () => setChatDrawerOpen(true);
  const handleChatDrawerClose = () => setChatDrawerOpen(false);
  const handleDrawerOpen = () => setOpenDrawer(true);
  const handleDrawerClose = () => setOpenDrawer(false);
  const handleContactDrawerOpen = () => setContactDrawerOpen(true);
  const handleContactDrawerClose = () => setContactDrawerOpen(false);
  const handleJobDrawerOpen = () => setJobDrawerOpen(true);
  const handleTasksDrawerOpen = () => setTasksDrawerOpen(true);
  const handleTasksDrawerClose = () => setTasksDrawerOpen(false);
  const handleOfflinePaymentDrawerOpen = () =>
    setOfflinePaymentDrawerOpen(false);

  const getIcon = (iconName) => {
    const IconComponent = Icons[iconName];
    return IconComponent ? <IconComponent size={20} /> : <LayoutDashboard />;
  };

  useEffect(() => {
    const fetchUserPermissions = async () => {
      try {
        if (user?.role === "team_member") {
          const res = await authAPI.getSingleUser(user.id);

          const userData = res.data;

          logger.log("Fetched user data:", userData);

          // ✅ SET PERMISSIONS HERE
          setPermissions(userData.user.permissions);
        }
      } catch (error) {
        logger.error("Error fetching user permissions:", error);
      }
    };

    fetchUserPermissions();
  }, [user]);
  useEffect(() => {
    const fetchUserPermissions = async () => {
      try {
        if (user?.role === "team_member") {
          const res = await authAPI.getSingleUser(user.id);

          const userData = res.data;
          logger.log("Fetched user data for permissions:", userData);

          logger.log("Team Member Permissions:", userData.user.permissions);
        }
      } catch (error) {
        logger.error("Error fetching user permissions:", error);
      }
    };

    fetchUserPermissions();
  }, [user]);
  // ✅ ACTIVE CHECK (main + submenu)

  const isActive = (path, submenu = []) => {
    // ✅ exact match
    if (location.pathname === path) return true;

    // ✅ handle nested routes like /firmtemp/templates/*
    if (
      path.includes("/firmtemp/templates") &&
      location.pathname.startsWith("/firmtemp/templates")
    ) {
      return true;
    }

    // ✅ fallback for submenu
    return submenu?.some((sub) => location.pathname.startsWith(sub.path));
  };
  const isSubActive = (path) => {
    return location.pathname.startsWith(path);
  };

  useEffect(() => {
    const fetchSidebar = async () => {
      try {
        const res = await sidebarAPI.getSidebar();
        let data = res.data || [];

        // ✅ If NOT team_member → show all
        if (user?.role !== "team_member") {
          setSidebarItems(data);
          return;
        }

        // ⛔ Wait until permissions loaded
        if (!permissions) return;

        // ✅ APPLY FILTERING
        const updatedSidebar = data
          .map((item) => {
            let newItem = { ...item };

            // =========================
            // ✅ ROLE BASED FILTER
            // =========================
            if (newItem.submenu?.length > 0) {
              newItem.submenu = newItem.submenu.filter((subItem) => {
                // Hide Teams & Plans
                if (subItem.label === "Teams & Plans") return false;

                // Hide Firm Settings inside Settings
                if (
                  newItem.label === "Settings" &&
                  subItem.label === "Firm Settings"
                )
                  return false;

                return true;
              });
            }

            // =========================
            // ✅ PERMISSION BASED FILTER
            // =========================
            if (newItem.submenu?.length > 0) {
              newItem.submenu = newItem.submenu.filter((sub) => {
                if (sub.label === "Tags" && !permissions.manageTags)
                  return false;
                if (sub.label === "Services" && !permissions.manageServices)
                  return false;
                if (
                  sub.label === "Pipeline Templates" &&
                  !permissions.managePipelines
                )
                  return false;
                if (
                  sub.label === "Firm Templates" &&
                  !permissions.manageTemplates
                )
                  return false;
                if (sub.label === "Contacts" && !permissions.viewAllContacts)
                  return false;
                if (
                  sub.label === "Proposal&Els" &&
                  !permissions.manageProposals
                )
                  return false;
                if (sub.label === "Invoices" && !permissions.viewallAccounts)
                  return false;
                // Accounts nav must stay visible even without
                // viewallAccounts - a team member specifically
                // tagged/assigned to an account still needs to reach the
                // Accounts section to open it. The backend already scopes
                // which accounts they actually see (all vs. only tagged),
                // so this was blocking legitimate tagged-only access
                // entirely rather than just narrowing the list.
                return true;
              });
            }
            // =========================
            // ✅ HIDE PARENT IF ALL SUBMENUS ARE HIDDEN
            // =========================
            // Only parents that had submenus to begin with are affected;
            // plain menu items with no submenu are left as they are.
            if (item.submenu?.length > 0 && newItem.submenu.length === 0) {
              return null;
            }

            // =========================
            // ✅ REMOVE PARENT ITEMS
            // =========================
            if (
              (newItem.label === "Tags" && permissions.manageTags) ||
              (newItem.label === "Services" && permissions.manageServices) ||
              (newItem.label === "Contacts" && permissions.viewAllContacts)
            ) {
              return null;
            }

            return newItem;
          })
          .filter(Boolean);

        setSidebarItems(updatedSidebar);
      } catch (error) {
        logger.error("Sidebar fetch error:", error);
      }
    };

    fetchSidebar();
  }, [user, permissions]);
  useEffect(() => {
    const fetchPlusMenu = async () => {
      try {
        const res = await leftSidebarAPI.getLeftSidebar();
        let data = res.data || [];

        if (user?.role === "team_member" && permissions) {
          data = data.filter((item) => {
            if (item.label === "Account" && !permissions.manageAccounts)
              return false;
            if (item.label === "Contact" && !permissions.manageContacts)
              return false;
            // "managePipelines" governs Pipeline Templates management, not
            // job creation - there is no dedicated job-creation permission,
            // and the backend enforces none either, so gating this on the
            // wrong flag was blocking team members from creating Jobs for
            // accounts they otherwise have full access to.
            if (item.label === "Organizer" && !permissions.manageOrganizers)
              return false;
            if (item.label === "Invoice" && !permissions.manageInvoices)
              return false;

            return true;
          });
        }

        setPlusMenuItems(data);
        logger.log("sidebar new data", data);
      } catch (err) {
        logger.error("Plus menu fetch error:", err);
      }
    };

    fetchPlusMenu();
  }, [user, permissions]);
  const handlePlusMenuClick = (item) => {
    const accountId = Cookies.get("accountId");
    const accountName = Cookies.get("accountName");

    let selectedAccounts = [];
    try {
      selectedAccounts = JSON.parse(Cookies.get("selectedAccounts") || "[]");
    } catch (err) {
      logger.error("Error parsing selectedAccounts cookie", err);
    }

    const accountData = {
      accountId,
      accountName,
      // selectedAccounts,
    };

    logger.log("Account Data:", accountData);

    if (item.label === "Account") {
      handleDrawerOpen(accountData);
    } else if (item.label === "Contact") {
      handleContactDrawerOpen(accountData);
    } else if (item.label === "Invoice") {
      setInvoiceDrawer(true);
    }else if (item.label === "Offline Payment") {
      setOfflinePaymentDrawerOpen(true);
    
      // Example: store in state for invoice drawer
      // setSelectedAccountData(accountData);
    } else if (item.label === "Chat") {
      handleChatDrawerOpen(accountData);
    } else if (item.label === "Jobs") {
      handleJobDrawerOpen(accountData);
    } else if (item.label === "Task") {
      handleTasksDrawerOpen(accountData);
    } else {
      navigate(item.path, {
        state: accountData,
      });
    }
  };
  //   const handlePlusMenuClick = (item) => {
  //   const accountId = Cookies.get("accountId");
  //   const accountName = Cookies.get("accountName");
  //   const selectedAccounts = Cookies.get("selectedAccounts");

  //   console.log(accountId, accountName, selectedAccounts);

  //   if (item.label === "Account") {
  //     handleDrawerOpen();
  //   } else if (item.label === "Contact") {
  //     handleContactDrawerOpen();
  //   } else if (item.label === "Invoice") {
  //     setInvoiceDrawer(true);
  //   } else if (item.label === "Chat") {
  //     handleChatDrawerOpen();
  //   } else if (item.label === "Jobs") {
  //     handleJobDrawerOpen();
  //   } else if (item.label === "Task") {
  //     handleTasksDrawerOpen();
  //   } else {
  //     navigate(item.path);
  //   }
  // };
  // Auto open submenu
  useEffect(() => {
    const newOpenMenus = {};
    sidebarItems.forEach((item, index) => {
      if (item.submenu?.some((sub) => location.pathname.startsWith(sub.path))) {
        newOpenMenus[index] = true;
      }
    });
    setOpenMenus(newOpenMenus);
  }, [location.pathname, sidebarItems]);

  const handleToggleMenu = (index) => {
    setOpenMenus((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const handleDrawerToggle = () => {
    if (isSmUp) {
      setOpenPinned((prev) => {
        const newState = !prev;

        // ✅ if collapsing → close all menus
        if (!newState) {
          setOpenMenus({});
        }

        // An explicit toggle wins over a hover that is still in effect.
        setHoverExpanded(false);

        return newState;
      });
    } else {
      setMobileOpen(!mobileOpen);
    }
  };

  const handlePlusClose = () => {
    setPlusAnchorEl(null);
  };

  return (
    <>
      {/* ══════════════════════════════════════════════════════
        ROOT FLEX LAYOUT
    ══════════════════════════════════════════════════════ */}
      <div
        className="flex h-screen bg-background overflow-hidden"
        style={{ fontFamily: "var(--font-family)" }}
      >
        {/* ════════════════════════════════════════════════
          SIDEBAR PANEL
      ════════════════════════════════════════════════ */}
        {mobileOpen && !isSmUp && (
          <div
            className="fixed inset-0 bg-black/50 z-40"
            onClick={() => setMobileOpen(false)}
          />
        )}
        {/* <aside
        className={`flex flex-col border-r bg-background transition-all duration-300 
      ${open ? "w-[240px]" : "w-[70px]"} 
      ${!isSmUp && mobileOpen ? "fixed inset-y-0 left-0 z-50" : ""}`}
      > */}
        <aside
          onMouseEnter={() => {
            if (isSmUp && !openPinned) setHoverExpanded(true);
          }}
          onMouseLeave={() => setHoverExpanded(false)}
          className={cn(
            "flex flex-col border-r border-border/60 bg-background shadow-[1px_0_0_0_rgba(0,0,0,0.02),2px_0_16px_-4px_rgba(0,0,0,0.06)] transition-all duration-300",
            open ? "w-[240px]" : "w-[70px]",
            !isSmUp &&
              (mobileOpen
                ? "fixed left-0 top-0 bottom-0 z-50"
                : "-translate-x-full fixed left-0 top-0 bottom-0 z-50"),
          )}
        >
          {/* ── Sidebar Header ───────────────────────── */}
          {/* The logo navigates home rather than collapsing the sidebar -
              the hamburger button in the top header still does that. */}
          <div
            onClick={() => {
              navigate("/insights");
              if (!isSmUp) setMobileOpen(false);
            }}
            className={cn(
              "flex h-16 shrink-0 items-center border-b border-border/60 cursor-pointer transition-colors hover:bg-muted/40",
              open ? "px-5 justify-center" : "px-2 justify-center",
            )}
          >
            {open ? (
              <img
                src={FullLogo}
                alt="logo"
                className="h-10 w-auto object-contain"
              />
            ) : (
              <img
                src={Logo}
                alt="logo"
                className="h-8 w-auto object-contain"
              />
            )}
          </div>

          {/* ── Sidebar Menu ─────────────────────────── */}
          <div className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border/60 hover:[&::-webkit-scrollbar-thumb]:bg-border">
            {sidebarItems.slice(0, 4).map((item, index) => {
              const active = isActive(item.path, item.submenu);

              return (
                <div key={index}>
                  {/* Main Item */}
                  <button
                    onClick={() => {
                      if (item.submenu?.length) {
                        handleToggleMenu(index);
                      } else {
                        navigate(item.path);
                        if (!isSmUp) setMobileOpen(false);
                      }
                    }}
                    // Collapsed, only the icon shows and nothing identified
                    // it on hover. Named only while collapsed - expanded, the
                    // label is already beside the icon.
                    title={!open ? item.label : undefined}
                    aria-label={item.label}
                    className={`group relative flex w-full items-center gap-2.5 rounded-lg border-l-[3px] px-2.5 py-2.5 transition-all duration-150
                  ${
                    active
                      ? "border-transparent bg-primary text-primary-foreground font-semibold shadow-sm"
                      : "border-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  }
                  ${!open && "justify-center px-2"}
                `}
                    style={{
                      fontSize:
                        "calc(var(--text-body) * parseFloat(var(--font-scale)) / 100)",
                    }}
                  >
                    <span
                      style={{
                        fontSize:
                          "calc(var(--text-heading-sub) * parseFloat(var(--font-scale)) / 100)",
                      }}
                    >
                      {getIcon(item.icon)}
                    </span>

                    {open && (
                      <span className="flex-1 text-left truncate">
                        {item.label}
                      </span>
                    )}

                    {item.submenu?.length > 0 &&
                      open &&
                      (openMenus[index] ? (
                        <ChevronUp size={16} />
                      ) : (
                        // <ExpandLess style={{ fontSize: "var(--text-body)" }} />
                        <ChevronDown size={16} />
                        // <ExpandMore style={{ fontSize: "var(--text-body)" }} />
                      ))}
                  </button>

                  {/* Submenu */}
                  {item.submenu?.length > 0 && (
                    <div
                      className={`grid transition-all duration-300 ease-in-out ${
                        openMenus[index]
                          ? "grid-rows-[1fr] opacity-100 mt-1"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="ml-5 border-l border-border/60 pl-3 space-y-0.5 py-0.5">
                          {item.submenu.map((sub, i) => {
                            const subActive = isSubActive(sub.path);

                            return (
                              <button
                                key={i}
                                onClick={() => {
                                  navigate(sub.path);
                                  if (!isSmUp) setMobileOpen(false);
                                }}
                                className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 transition-colors duration-150
                              ${
                                subActive
                                  ? "bg-primary/10 text-primary font-medium"
                                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                              }
                            `}
                                style={{
                                  fontSize:
                                    "calc(var(--text-body) * parseFloat(var(--font-scale)) / 100)",
                                }}
                              >
                                <span
                                  className="shrink-0"
                                  style={{ fontSize: "var(--text-body)" }}
                                >
                                  {getIcon(sub.icon)}
                                </span>
                                {open && (
                                  <span className="min-w-0 flex-1 truncate text-left">
                                    {sub.label}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* ───────── DIVIDER ───────── */}
            <div className="h-px bg-border/50 mx-2.5 my-3" />

            {sidebarItems.slice(4).map((item, index) => {
              const realIndex = index + 4;
              const active = isActive(item.path, item.submenu);

              return (
                <div key={realIndex}>
                  {/* Main Item */}
                  <button
                    onClick={() => {
                      if (item.submenu?.length) {
                        handleToggleMenu(realIndex);
                      } else {
                        navigate(item.path);
                        if (!isSmUp) setMobileOpen(false);
                      }
                    }}
                    // Collapsed, only the icon shows and nothing identified
                    // it on hover. Named only while collapsed - expanded, the
                    // label is already beside the icon.
                    title={!open ? item.label : undefined}
                    aria-label={item.label}
                    className={`group relative flex w-full items-center gap-2.5 rounded-lg border-l-[3px] px-2.5 py-2.5 transition-all duration-150
                  ${
                    active
                      ? "border-transparent bg-primary text-primary-foreground font-semibold shadow-sm"
                      : "border-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  }
                  ${!open && "justify-center px-2"}
                `}
                    style={{
                      fontSize:
                        "calc(var(--text-body) * parseFloat(var(--font-scale)) / 100)",
                    }}
                  >
                    <span
                      style={{
                        fontSize:
                          "calc(var(--text-heading-sub) * parseFloat(var(--font-scale)) / 100)",
                      }}
                    >
                      {getIcon(item.icon)}
                    </span>

                    {open && (
                      <span className="flex-1 text-left truncate">
                        {item.label}
                      </span>
                    )}

                    {item.submenu?.length > 0 &&
                      open &&
                      (openMenus[realIndex] ? (
                        <ChevronUp size={16} />
                      ) : (
                        <ChevronDown size={16} />
                      ))}
                  </button>

                  {/* Submenu */}
                  {item.submenu?.length > 0 && (
                    <div
                      className={`grid transition-all duration-300 ease-in-out ${
                        openMenus[realIndex]
                          ? "grid-rows-[1fr] opacity-100 mt-1"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="ml-5 border-l border-border/60 pl-3 space-y-0.5 py-0.5">
                          {item.submenu.map((sub, i) => {
                            const subActive = isSubActive(sub.path);

                            return (
                              <button
                                key={i}
                                onClick={() => {
                                  navigate(sub.path);
                                  if (!isSmUp) setMobileOpen(false);
                                }}
                                className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 transition-colors duration-150
                              ${
                                subActive
                                  ? "bg-primary/10 text-primary font-medium"
                                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                              }
                            `}
                                style={{
                                  fontSize:
                                    "calc(var(--text-body) * parseFloat(var(--font-scale)) / 100)",
                                }}
                              >
                                <span
                                  className="shrink-0"
                                  style={{ fontSize: "var(--text-body)" }}
                                >
                                  {getIcon(sub.icon)}
                                </span>
                                {open && (
                                  <span className="min-w-0 flex-1 truncate text-left">
                                    {sub.label}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* ── Sidebar Footer ───────────────────────── */}
          <div
            onClick={() => navigate("/settings/myaccount")}
            className={cn(
              "flex shrink-0 items-center gap-2.5 border-t border-border/60 px-2.5 py-3 cursor-pointer transition-colors hover:bg-muted/50",
              !open && "justify-center px-2",
            )}
          >
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold uppercase text-primary"
              style={{
                fontSize:
                  "calc(var(--text-body) * parseFloat(var(--font-scale)) / 100)",
              }}
            >
              {user?.username?.charAt(0)?.toUpperCase() || "U"}
            </div>

            {open && (
              <div className="min-w-0 flex-1">
                <p
                  className="truncate font-medium text-foreground"
                  style={{
                    fontSize:
                      "calc(var(--text-body) * parseFloat(var(--font-scale)) / 100)",
                  }}
                >
                  {user?.username || "User"}
                </p>
                <p
                  className="truncate capitalize text-muted-foreground"
                  style={{
                    fontSize:
                      "calc(var(--text-caption) * parseFloat(var(--font-scale)) / 100)",
                  }}
                >
                  {user?.role?.replace(/_/g, " ") || ""}
                </p>
              </div>
            )}
          </div>
        </aside>

        {/* ════════════════════════════════════════════════
          MAIN CONTENT AREA
      ════════════════════════════════════════════════ */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* ── Header ─────────────────────────────── */}
          <header className="flex items-center justify-between border-b px-4 h-14 bg-background sticky top-0 z-20">
            {/* Left Section */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleDrawerToggle}
                className="
    group
    flex items-center justify-center
    w-10 h-10
    rounded-xl
    border border-border
    bg-card
    text-foreground
    hover:bg-accent
    hover:text-primary
    hover:border-primary/40
    hover:shadow-md
    transition-all duration-200
    active:scale-95
    focus:outline-none
    focus:ring-2
    focus:ring-ring
  "
                style={{
                  fontSize:
                    "calc(var(--text-heading-sub, 1rem) * parseFloat(var(--font-scale)) / 100)",
                  fontFamily: "var(--font-family)",
                }}
              >
                <Menu
                  size={18}
                  className="group-hover:scale-110 transition-transform duration-200"
                />
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="flex items-center justify-center h-8 w-8 rounded-md bg-primary text-primary-foreground hover:opacity-90 outline-none focus:outline-none border-0 ring-0 focus:ring-0"
                    style={{
                      fontFamily: "var(--font-family)",
                      fontSize:
                        "calc(var(--text-heading-sub) * parseFloat(var(--font-scale)) / 100)",
                      lineHeight: "1",
                    }}
                  >
                    +
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="start"
                  className="w-56 mt-2 rounded-xl overflow-hidden border bg-popover text-popover-foreground shadow-lg animate-in fade-in zoom-in-95"
                  style={{
                    fontFamily: "var(--font-family)",
                    fontSize:
                      "calc(var(--text-body) * parseFloat(var(--font-scale)) / 100)",
                  }}
                >
                  {plusMenuItems.length > 0 ? (
                    plusMenuItems.map((item, index) => (
                      <DropdownMenuItem
                        key={index}
                        onClick={() => handlePlusMenuClick(item)}
                        // onClick={() => {
                        //   if (item.label === "Account") handleDrawerOpen();
                        //   else if (item.label === "Contact")
                        //     handleContactDrawerOpen();
                        //   else if (item.label === "Invoice")
                        //     setInvoiceDrawer(true);
                        //   else if (item.label === "Chat")
                        //     handleChatDrawerOpen();
                        //   else if (item.label === "Jobs") handleJobDrawerOpen();
                        //   else if (item.label === "Task")
                        //     handleTasksDrawerOpen();
                        //   else navigate(item.path);
                        // }}
                        className="flex items-center gap-2 cursor-pointer text-foreground focus:bg-accent focus:text-accent-foreground"
                      >
                        {/* Synchronized icon sizing wrapped in a styled container */}
                        <span
                          className="flex items-center justify-center m-0 p-0 text-muted-foreground"
                          style={{
                            width:
                              "calc(var(--text-body) * parseFloat(var(--font-scale)) / 100)",
                            height:
                              "calc(var(--text-body) * parseFloat(var(--font-scale)) / 100)",
                          }}
                        >
                          {getIcon(item.icon)}
                        </span>

                        <span style={{ lineHeight: "1.2" }}>{item.label}</span>
                      </DropdownMenuItem>
                    ))
                  ) : (
                    <DropdownMenuItem
                      disabled
                      className="text-muted-foreground"
                    >
                      No items found
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              {/* Search */}
              <div className="w-[300px]">
                <SearchComponent />
              </div>
            </div>

            {/* Right Section */}
            <LogoutButton />
          </header>

          {/* ── Page Content ───────────────────────── */}
          <main className="flex-1 overflow-y-auto scrollbar-hide p-4">
            {/* <div className="bg-background border rounded-xl p-4 min-h-full shadow-sm"> */}
              <Outlet />
            {/* </div> */}
          </main>
        </div>

        {/* ════════════════════════════════════════════════
          PLUS MENU (ShadCN style)
      ════════════════════════════════════════════════ */}
        {plusAnchorEl && (
          <div
            className="fixed top-14 left-[260px] z-50 w-56 rounded-xl border shadow-lg animate-in fade-in zoom-in-95"
            style={{
              fontSize:
                "calc(var(--text-body) * parseFloat(var(--font-scale)) / 100)",
            }}
          >
            <div className="p-1">
              {plusMenuItems.length > 0 ? (
                plusMenuItems.map((item, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      if (item.label === "Account") handleDrawerOpen();
                      else if (item.label === "Contact")
                        handleContactDrawerOpen();
                      else if (item.label === "Invoice") setInvoiceDrawer(true);
                      else if (item.label === "Chat") handleChatDrawerOpen();
                      else if (item.label === "Jobs") handleJobDrawerOpen();
                      else if (item.label === "Task") handleTasksDrawerOpen();
                      else if (item.label === "Offline Payment")
                        setOfflinePaymentDrawerOpen(true);
                      else navigate(item.path);

                      handlePlusClose();
                    }}
                    className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-foreground hover:bg-accent transition"
                  >
                    <span style={{ fontSize: "var(--text-body)" }}>
                      {getIcon(item.icon)}
                    </span>
                    <span className="flex-1 text-left">{item.label}</span>
                  </button>
                ))
              ) : (
                <div className="p-3 text-muted-foreground/70">No items found</div>
              )}
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════
          DRAWERS (UNCHANGED)
      ════════════════════════════════════════════════ */}
        <AccountContactDrawer open={openDrawer} onClose={handleDrawerClose} />
        <NewContactDrawer
          open={contactDrawerOpen}
          onClose={handleContactDrawerClose}
        />
        <CreateInvoiceDrawer
          open={invoiceDrawer}
          onClose={() => setInvoiceDrawer(false)}
        />
        <NewChatDrawer
          open={chatDrawerOpen}
          handleClose={handleChatDrawerClose}
          accountwiseChatlist={() => {}}
          data={null}
          isActiveTrue={true}
        />
        <JobDrawer
          open={jobDrawerOpen}
          onClose={() => setJobDrawerOpen(false)}
        />
        <TasksDrawer
          open={tasksDrawerOpen}
          onClose={() => setTasksDrawerOpen(false)}
        />
        <OfflinePaymentDrawer
          open={offlinePaymentDrawerOpen}
          onClose={() => setOfflinePaymentDrawerOpen(false)}
        />
      </div>
    </>
  );
};

export default Dashboard;
