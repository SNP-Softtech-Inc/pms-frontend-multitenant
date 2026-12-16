import axios from "axios";
import {
  getAccessToken,
   setAccessToken as saveAccessToken,
  // getAccessToken,
  clearAccessToken,
} from "../services/tokenService";
import logger from "../lib/logger";
// ================= BASE URLs =================
const AUTH_USER_URL = process.env.REACT_APP_AUTH_USER;
const SIDEBAR_URL = process.env.REACT_APP_SIDEBAR;
const TEMPLATE_URL = process.env.REACT_APP_TEMPLATE;
const ACCOUNT_CONTACT_URL = process.env.REACT_APP_ACCOUNT_CONTACT;
const PROPOSAL_URL = process.env.REACT_APP_PROPOSAL;
const ORGANIZER_URL = process.env.REACT_APP_ORGANIZER;
const FOLDER_MANAGEMENT_URL = process.env.REACT_APP_FOLDER_MANAGEMENT;
const CHAT_URL = process.env.REACT_APP_CHAT; // add in .env
const INVOICE_URL = process.env.REACT_APP_INVOICE;
const JOBS_URL = process.env.REACT_APP_JOBS;
const ACCOUNT_TASKS_URL = process.env.REACT_APP_ACCOUNT_TASKS;
const INTERNAL_CHAT_URL = process.env.REACT_APP_TEAMMATES_CHAT;
const EMAIL_SYNC = process.env.REACT_APP_EMAIL_SYNC;
const ACCOUNT_NOTE = process.env.REACT_APP_ACCOUNT_NOTE;
const SIGNATURE_API = process.env.REACT_APP_ESIGNATURE_API;
// ================= AXIOS INSTANCES =================
const authUserApi = axios.create({
  baseURL: AUTH_USER_URL,
      withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});

const sidebarApi = axios.create({
  baseURL: SIDEBAR_URL,
      withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});

const templateApi = axios.create({
  baseURL: TEMPLATE_URL, // include /temp here
      withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});

const accountcontactApi = axios.create({
  baseURL: ACCOUNT_CONTACT_URL,
      withCredentials: true,

  headers: {

    "Content-Type": "application/json",
  },
});

const proposalApi = axios.create({
  baseURL: PROPOSAL_URL, // e.g. http://localhost:8023/api/proposals
     withCredentials: true,
 headers: {
    "Content-Type": "application/json",
  },
});
const organizerApi = axios.create({
  baseURL: ORGANIZER_URL,
      withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});

const folderManagementApi = axios.create({
  baseURL: FOLDER_MANAGEMENT_URL,
      withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});
const chatApi = axios.create({
  baseURL: CHAT_URL,
      withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});
const invoiceApi = axios.create({
  baseURL: INVOICE_URL,
      withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});

const jobsApi = axios.create({
  baseURL: JOBS_URL,
      withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});
const accountTasksApi = axios.create({
  baseURL: ACCOUNT_TASKS_URL,
      withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});
const internalChatApi = axios.create({
  baseURL: INTERNAL_CHAT_URL,
      withCredentials: true,

  headers: {
    "Content-Type": "application/json",
  },
});
const emailSyncApi = axios.create({
  baseURL: EMAIL_SYNC,
      withCredentials: true,

  headers:{
    "Content-Type": "application/json",
  }
});
const accNoteApi = axios.create({
  baseURL: ACCOUNT_NOTE,
      withCredentials: true,

  headers:{
        "Content-Type": "application/json",

  }
});
const signatureApi = axios.create({ 
  baseURL: SIGNATURE_API,
   withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});
// ================= COMMON INTERCEPTORS =================


// =================== REFRESH STATE ===================

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });

  failedQueue = [];
};

// =================== ATTACH INTERCEPTORS ===================

const attachInterceptors = (api) => {
  // Request
  api.interceptors.request.use(
    (config) => {
      const token = getAccessToken();

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    },
    (error) => Promise.reject(error)
  );

  // Response
  api.interceptors.response.use(
    (response) => response,

    async (error) => {
      const originalRequest = error.config;

      
if (
  error.response?.status !== 401 ||
  originalRequest._retry ||
  originalRequest.url.includes("/api/auth/login") ||
  originalRequest.url.includes("/api/auth/refresh-token") ||
  originalRequest.url.includes("/api/auth/validate-activation") ||
  originalRequest.url.includes("/api/auth/activate-team-member") ||
  originalRequest.url.includes("/api/auth/forgot-password") ||
  originalRequest.url.includes("/api/auth/reset-password")
) {
  return Promise.reject(error);
}
      originalRequest._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      isRefreshing = true;

      try {
        // const { data } = await authAPI.refresh();
const { data } = await axios.post(
  `${AUTH_USER_URL}/api/auth/refresh-token`,
  {},
  {
    withCredentials: true,
  }
);
      //  setAccessToken(data.accessToken);
saveAccessToken(data.accessToken);
        processQueue(null, data.accessToken);

        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;

        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);

        // Only a genuine 401/403 from the refresh-token endpoint means the
        // session itself is actually invalid/expired - force logout then.
        // Anything else (network blip, timeout, transient 5xx/CORS hiccup)
        // is not proof the session ended, so don't wipe the token or force
        // a redirect for those - just fail this one request and let the
        // user keep working; the next request will retry the refresh.
        const refreshStatus = refreshError?.response?.status;
        if (refreshStatus === 401 || refreshStatus === 403) {
          clearAccessToken();

          localStorage.removeItem("user");

          window.location.href = "/admin/login";
        }

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
  );
};
// // Apply interceptors
attachInterceptors(authUserApi);
attachInterceptors(sidebarApi);
attachInterceptors(accountcontactApi);
attachInterceptors(proposalApi);
attachInterceptors(organizerApi);
attachInterceptors(folderManagementApi);
attachInterceptors(chatApi);
attachInterceptors(invoiceApi);
attachInterceptors(jobsApi);
attachInterceptors(accountTasksApi);
attachInterceptors(internalChatApi);
attachInterceptors(emailSyncApi);
attachInterceptors(accNoteApi);
attachInterceptors(signatureApi);
attachInterceptors(templateApi)

// Where a mailbox sign-in starts, per provider (authAPI.connectMailProvider).
const MAIL_CONNECT_PATHS = Object.freeze({
  google: "/api/googleauth/google/connect",
  microsoft: "/api/emailsync/microsoft/connect",
  zoho: "/api/emailsync/zoho/connect",
});

// ================= AUTH + USER APIs =================
export const authAPI = {
  // OTP
  sendOTP: (email) => authUserApi.post("/api/auth/send-otp", { email }),
  verifyOTP: (email, otp) =>
    authUserApi.post("/api/auth/verify-otp", { email, otp }),
  resendOTP: (email) => authUserApi.post("/api/auth/resend-otp", { email }),

  // Register
  registerAdmin: (data) => authUserApi.post("/api/auth/register/admin", data),
  registerTeamMember: (data) =>
    authUserApi.post("/api/auth/register/team-member", data),

  // // Login
  // login: (email, password, expiryTime) =>
  //   authUserApi.post("/api/auth/login", { email, password, expiryTime }),
  // Login
login: ({ email, password, expiryTime, userId }) =>
  authUserApi.post("/api/auth/login", {
    email,
    password,
    expiryTime,
    userId,
  }),

  getUsersByEmail: (email) =>
    authUserApi.post("/api/auth/get-users", { email }),

   // Get Current Logged-in User
getCurrentUser: () => authUserApi.get("/api/auth/me"),
  // ✅ NEW API
  // params (status/page/limit/search) must go as axios request config, not
  // the POST body - the backend reads them from req.query. Passing
  // `{ params }` as the body meant status:"active" never reached the
  // server, so every caller of this (Job Assignees, Pipeline Access, and
  // several other pickers) silently got back inactive/deleted users too.
  getAllUsers: (params) => authUserApi.post("/api/auth/users", {}, { params }),
  getSingleUser: (id) => authUserApi.get(`/api/auth/user/${id}`),
  // ✅ NEW: UPDATE MY PROFILE (BEST PRACTICE 🚀)
  updateMyProfile: (data) => {
    const formData = new FormData();

    Object.keys(data).forEach((key) => {
      formData.append(key, data[key]);
    });

    return authUserApi.patch("/api/auth/my-profile", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },
  // ✅ UPDATE EMAIL SYNC EMAIL
  updateEmailSyncEmail: (data) =>
    authUserApi.patch("/api/auth/email-sync", data),
  // Logout
  logout: () => authUserApi.post("/api/auth/logout"),

  forgotPassword: (data) => authUserApi.post("/api/auth/forgot-password", data),
refresh: () =>
    authUserApi.post("/api/auth/refresh-token"),
  resetPassword: (id, token, data) =>
    // v1.92.0: id and token in the body, not the URL nginx logs (signup-login v1.53.0).
    authUserApi.post("/api/auth/reset-password", { ...data, id, token }),

  verifyPassword: (data) => authUserApi.post("/api/auth/verify-password", data),
changePassword: (data) => authUserApi.post("/api/auth/change-password", data),
updateLoginDetails: (data) => authUserApi.patch("/api/auth/login-details", data),
  // ======================= GROUPED USERS APIs ===============================

  getGroupedUsers: () =>
    authUserApi.get("/api/auth/grouped-users"),

  // ======================= TEAMMEMBERS APIs ===============================

  // Activation endpoints
  validateActivationToken: (id, token) =>
    authUserApi.get(`/api/teammember/validate-activation/${id}/${token}`),

  activateTeamMember: (id, token, password, confirmPassword) =>
    authUserApi.post(`/api/teammember/activate-team-member/${id}/${token}`, {
      password,
      confirmPassword,
    }),

  resendActivation: (teamMemberId) =>
    authUserApi.post("/api/teammember/resend-activation", { teamMemberId }),

  // Get all team members
  getTeamMembers: () => authUserApi.get("/api/teammember/"),

    // Get active team members
  getActiveTeamMembers: () =>
    authUserApi.get("/api/teammember/active"),

  // Get inactive team members
  getInactiveTeamMembers: () =>
    authUserApi.get("/api/teammember/inactive"),


  deactivateTeamMember: (id) =>
  authUserApi.patch(`/api/teammember/${id}/deactivate`),

  // The way back from deactivate (signup-login v1.36.0). 409 for a member
  // who never accepted the invitation - resend it instead.
  reactivateTeamMember: (id) =>
    authUserApi.patch(`/api/teammember/${id}/reactivate`),


  // Get single team member
  getTeamMemberById: (id) => authUserApi.get(`/api/teammember/${id}`),

  // Update team member
  updateTeamMember: (id, data) =>
    authUserApi.put(`/api/teammember/${id}`, data),

  // Delete team member
  deleteTeamMember: (id) => authUserApi.delete(`/api/teammember/${id}`),

  // ======================= NOTIFICATIONS APIs ===============================

  // Get all notifications for logged-in tenant
  getNotifications: () => authUserApi.get("/api/notifications/"),

  // Get a single notification by ID
  getNotification: (id) => authUserApi.get(`/api/notifications/${id}`),

  // Get notification by user ID
  getNotificationByUser: (userid) =>
    authUserApi.get(`/api/notifications/user/${userid}`),

  // Create a new notification
  createNotification: (data) => authUserApi.post("/api/notifications/", data),

  // // Update a notification

  updateNotification: (notificationDocId, notificationId, data) =>
    authUserApi.put(
      `/api/notifications/${notificationDocId}/${notificationId}`,
      data,
    ),
  // Delete a notification
  deleteNotification: (id) => authUserApi.delete(`/api/notifications/${id}`),

  // ======================= GROUP APIs ===============================

  // Create group
  createGroup: (data) => authUserApi.post("/api/groups/", data),

  // Get all groups
  getGroups: () => authUserApi.get("/api/groups/"),

  // Add members to group
  addMembersToGroup: (groupId, memberIds) =>
    authUserApi.post(`/api/groups/${groupId}/add-members`, {
      memberIds,
    }),

  // Remove members from group
  removeMembersFromGroup: (groupId, memberIds) =>
    authUserApi.post(`/api/groups/${groupId}/remove-members`, {
      memberIds,
    }),

  // Change group leader
  changeGroupLeader: (groupId, newLeaderId) =>
    authUserApi.put(`/api/groups/${groupId}/change-leader`, {
      newLeaderId,
    }),
  updateGroup: (groupId, data) =>
    authUserApi.put(`/api/groups/${groupId}`, data),
  deleteGroup: (groupId) => authUserApi.delete(`/api/groups/groups/${groupId}`),


  // ======================= EMAIL SYNC APIs ===============================

// Get notification emails
// getEmailNotifications: () =>
//   authUserApi.get("/api/emailsync/notifications"),
// In your authAPI or API service file
getEmailNotifications: (archived = false, page = undefined) => {
  // Pass archived as query parameter. `page` ({ page, limit, q, keywords,
  // sort }) asks for one page plus both views' counts (signup-login v1.58.0).
  return authUserApi.get("/api/emailsync/notifications", {
    params: { archived, ...(page || {}) },
  });
},

// ---- Connected mailboxes (multi-provider) ----
//
// All under /api/emailsync because that prefix is already proxied on both
// servers; the provider routes were moved there for the same reason, so none
// of this needs a new nginx location block.
//
// The login token is NOT put on any of these URLs (v1.91.0). authUserApi
// already sends it in the Authorization header (attachInterceptors). It used to
// go in the query string as well - nginx's access log kept it - and after a 401
// the retry refreshed the header but kept the expired ?token=, which the
// server reads first, so the retry failed. Any trailing `token` argument an old
// caller still passes is ignored.

// Start a Google / Microsoft / Zoho sign-in. The server prepares it (the
// signed, browser-bound state, as before) and answers {url}: the provider's
// own sign-in page, which pages/Settings/providerConnect.js checks before the
// browser goes there. Replaces sending the browser to
// /api/googleauth/google?token=<login token>.
connectMailProvider: (provider) => {
  const path = MAIL_CONNECT_PATHS[provider];
  if (!path) throw new Error(`Unknown mail provider: ${provider}`);
  return authUserApi.post(path);
},

// Every connected mailbox, whatever the provider, in one list.
getMailAccounts: () =>
  authUserApi.get("/api/emailsync/mailaccounts"),

// Which providers this server can actually connect right now, so the UI can
// disable a button rather than offer one that answers 503.
getMailProviders: () =>
  authUserApi.get("/api/emailsync/mailaccounts/providers"),

// Find the mailbox's server from its address: known providers, the SRV
// record, the MX record, then naming conventions - each actually connected to
// before being offered. Replaces a one-line guess of imap.<domain>, which was
// wrong for every Plesk and cPanel domain.
discoverImapHost: (email) =>
  authUserApi.get(
    `/api/emailsync/imap/discover?email=${encodeURIComponent(email)}`,
  ),

// Verified server-side by actually opening INBOX before anything is stored.
connectImapMailbox: (data) =>
  authUserApi.post("/api/emailsync/imap/connect", data),

disconnectImapMailbox: (email) =>
  authUserApi.post("/api/emailsync/imap/disconnect", { email }),

// A Zoho mailbox connected by signing in with Zoho. Kept, marked
// disconnected, its tokens dropped. A POST naming the mailbox in the body;
// it was a GET with the token and address in the URL.
disconnectZohoMailbox: (email) =>
  authUserApi.post("/api/emailsync/zoho/disconnect", { email }),
// Get communication emails - one account's (v1.81.0). With the account the
// server sends only that account's emails, about 0.1-0.8 MB; without it,
// every account's, which was 40 MB on staging. axios leaves an undefined
// accountId out of the URL.
getEmailCommunications: (accountId) =>
  authUserApi.get("/api/emailsync/communications", { params: { accountId } }),

  // Mark thread as read
  markThreadAsRead: (
    threadId
  ) =>
    emailSyncApi.put(
      `/api/emailsync/mark-read/${threadId}`
    ),
// Send email reply
replyEmail: (data) =>
  authUserApi.post("/api/emailsync/reply", data),
  // Archive thread
  archiveThread: (
    threadId
  ) =>
    emailSyncApi.put(
      `/api/emailsync/archive/${threadId}`
    ),

  // Unarchive thread
  unarchiveThread: (
    threadId
  ) =>
    emailSyncApi.put(
      `/api/emailsync/unarchive/${threadId}`
    ),
    // Get attachment data by attachment ID
  //
  // Encoded, because the id goes into the PATH. Gmail's attachment ids are
  // opaque strings - usually base64url, which is path-safe, but anything
  // carrying a +, / or = would otherwise be read as part of the route and
  // 404 with no indication why. They are also several hundred characters
  // long, so an id that breaks is not something anyone spots by eye.
  getAttachmentData: (attachmentId) =>
    authUserApi.get(
      `/api/emailsync/attachment/${encodeURIComponent(attachmentId)}`,
    ),

 

};

// ================= SIDEBAR APIs =================
export const sidebarAPI = {
  getSidebar: () => sidebarApi.get("/api/sidebar/"),
};

export const leftSidebarAPI = {
  getLeftSidebar: () => sidebarApi.get("/api/newsidebar/"),
};
// ================= TEMPLATE APIs =================
export const templateAPI = {
  // ================= CLIENTFACINGJOB STATUS =================
  createJobStatus: (data) =>
    templateApi.post("/temp/clientfacing/newstatus", data),

  getAllJobStatus: () => templateApi.get("/temp/clientfacing/"),

  getJobStatusById: (id) => templateApi.get(`/temp/clientfacing/${id}`),

  updateJobStatus: (id, data) =>
    templateApi.patch(`/temp/clientfacing/${id}`, data),

  deleteJobStatus: (id) => templateApi.delete(`/temp/clientfacing/${id}`),

  // ================= TAGS =================
  getAllTags: () => templateApi.get("/temp/tags/"),

  getTagById: (id) => templateApi.get(`/temp/tags/${id}`),

  createTags: (data) => templateApi.post("/temp/tags/", data),

  updateTags: (id, data) => templateApi.patch(`/temp/tags/${id}`, data),

  deleteTags: (id) => templateApi.delete(`/temp/tags/${id}`),

  findTagsByName: (name) =>
    templateApi.get(`/temp/tags/find?name=${encodeURIComponent(name)}`),
  getAccountCountOfTag: () =>
    templateApi.get("/temp/tags/accountcountoftag/account"),
  // ✅ NEW: Get default tags (Incomplete Data & Imported Account)
  getDefaultTags: () => templateApi.get("/temp/tags/default-tags"),

  // ================= TASKS =================
  // CREATE
  createTaskTemplate: (data) => templateApi.post("/temp/tasks/", data),

  // GET ALL
  getAllTaskTemplates: () => templateApi.get(`/temp/tasks`),

  // GET SINGLE
  getTaskTemplateById: (id) => templateApi.get(`/temp/tasks/${id}`),

  // UPDATE
  updateTaskTemplate: (id, data) =>
    templateApi.patch(`/temp/tasks/${id}`, data),

  // DELETE (Soft delete)
  deleteTaskTemplate: (id) => templateApi.delete(`/temp/tasks/${id}`),

  // ================= EMAIL TEMPLATES =================

  // GET ALL
  getEmailTemplates: () => templateApi.get("/temp/emails/emailtemplate"),

  // GET SINGLE
  getEmailTemplateById: (id) =>
    templateApi.get(`/temp/emails/emailtemplate/${id}`),

  // GET LIST (custom)
  getEmailTemplateList: (id) =>
    templateApi.get(`/temp/emails/emailtemplate/emailtemplateList/${id}`),

  // CREATE (with file upload)
  createEmailTemplate: (data) => {
    logger.log("data", data);

    return templateApi.post("/temp/emails/emailtemplate", data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  },

  // UPDATE (with file upload)
  updateEmailTemplate: (id, data) =>
    templateApi.patch(`/temp/emails/emailtemplate/${id}`, data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }),

  // DELETE TEMPLATE
  deleteEmailTemplate: (id) =>
    templateApi.delete(`/temp/emails/emailtemplate/${id}`),

  // DELETE ATTACHMENT
  deleteAttachment: (templateId, filename) =>
    templateApi.delete(
      `/temp/emails/deleteattachments/${templateId}/${filename}`,
    ),

  // CHECK NAME
  checkTemplateNameExists: (name) =>
    templateApi.get(`/temp/emails/check-name?name=${encodeURIComponent(name)}`),

  // ================= CHAT TEMPLATES =================

  getAllChatTemplates: () => templateApi.get("/temp/chats/chattemplate"),
  getChatTemplateById: (id) =>
    templateApi.get(`/temp/chats/chattemplate/${id}`),
  getChatTemplateList: (id) =>
    templateApi.get(`/temp/chats/chattemplate/chattemplateList/${id}`),
  createChatTemplate: (data) =>
    templateApi.post("/temp/chats/chattemplate", data),
  updateChatTemplate: (id, data) =>
    templateApi.patch(`/temp/chats/chattemplate/${id}`, data),
  deleteChatTemplate: (id) =>
    templateApi.delete(`/temp/chats/chattemplate/${id}`),
  checkChatTemplateNameExists: (name) =>
    templateApi.get(`/temp/chats/check-name?name=${encodeURIComponent(name)}`),

  // ================= SERVICE TEMPLATES =================
  getAllServiceTemplates: () =>
    templateApi.get("/temp/service/servicetemplate"),
  getServiceTemplateById: (id) =>
    templateApi.get(`/temp/service/servicetemplate/${id}`),
  getServiceTemplateDetailedById: (id) =>
    templateApi.get(`/temp/service/servicetemplate/servicetemplatebyid/${id}`),
  createServiceTemplate: (data) =>
    templateApi.post("/temp/service/servicetemplate", data),
  updateServiceTemplate: (id, data) =>
    templateApi.patch(`/temp/service/servicetemplate/${id}`, data),
  deleteServiceTemplate: (id) =>
    templateApi.delete(`/temp/service/servicetemplate/${id}`),

  // ================= CATEGORY =================
  getAllCategories: () => templateApi.get("/temp/category/categorys"),
  getCategoryById: (id) => templateApi.get(`/temp/category/category/${id}`),
  createCategory: (data) =>
    templateApi.post("/temp/category/newcategory", data),
  updateCategory: (id, data) =>
    templateApi.patch(`/temp/category/category/${id}`, data),
  deleteCategory: (id) => templateApi.delete(`/temp/category/category/${id}`),

  // ================= INVOICE TEMPLATES =================

  // GET ALL
  getAllInvoiceTemplates: () =>
    templateApi.get("/temp/invoice/invoicetemplate"),

  // GET SINGLE
  getInvoiceTemplateById: (id) =>
    templateApi.get(`/temp/invoice/invoicetemplate/${id}`),

  // CREATE
  createInvoiceTemplate: (data) =>
    templateApi.post("/temp/invoice/invoicetemplate", data),

  // UPDATE
  updateInvoiceTemplate: (id, data) =>
    templateApi.patch(`/temp/invoice/invoicetemplate/${id}`, data),

  // DELETE
  deleteInvoiceTemplate: (id) =>
    templateApi.delete(`/temp/invoice/invoicetemplate/${id}`),

  // CHECK NAME
  checkInvoiceTemplateNameExists: (name) =>
    templateApi.get(
      `/temp/invoice/check-name?name=${encodeURIComponent(name)}`,
    ),

  // ================= JOB TEMPLATES =================

  // GET ALL
  getAllJobTemplates: () => templateApi.get("/temp/jobs/jobtemplate"),

  // GET SINGLE
  getJobTemplateById: (id) => templateApi.get(`/temp/jobs/jobtemplate/${id}`),

  // GET LIST
  getJobTemplateList: (id) =>
    templateApi.get(`/temp/jobs/jobtemplate/jobtemplatelist/${id}`),

  // CREATE
  createJobTemplate: (data) => templateApi.post("/temp/jobs/jobtemplate", data),

  // UPDATE
  updateJobTemplate: (id, data) =>
    templateApi.patch(`/temp/jobs/jobtemplate/${id}`, data),

  // DELETE
  deleteJobTemplate: (id) => templateApi.delete(`/temp/jobs/jobtemplate/${id}`),

  // CHECK NAME
  checkJobTemplateNameExists: (name) =>
    templateApi.get(`/temp/jobs/check-name?name=${encodeURIComponent(name)}`),

  // ================= PIPELINE =================

  // GET ALL PIPELINES
  getAllPipelines: () => templateApi.get("/temp/pipeline/pipelines"),

  // GET PIPELINES BY USER
  getPipelinesByUser: (userId) =>
    templateApi.get(`/temp/pipeline/pipelines/${userId}`),

  // GET SINGLE PIPELINE
  getPipelineById: (id) => templateApi.get(`/temp/pipeline/pipeline/${id}`),

  // CREATE PIPELINE
  createPipeline: (data) =>
    templateApi.post("/temp/pipeline/createpipeline", data),

  // UPDATE PIPELINE
  updatePipeline: (id, data) =>
    templateApi.patch(`/temp/pipeline/pipeline/${id}`, data),

  // DELETE PIPELINE
  deletePipeline: (id) => templateApi.delete(`/temp/pipeline/pipeline/${id}`),

  // GET PIPELINE TEMPLATE LIST (with automations populated)
  getPipelineTemplateList: (id) =>
    templateApi.get(`/temp/pipeline/pipeline/pipelinelist/${id}`),

  // GET PIPELINES WITH ACTIVE JOB COUNT
  getPipelinesWithCount: () =>
    templateApi.get("/temp/pipeline/pipelines/count"),

  // CHECK NAME EXISTS
  checkPipelineNameExists: (name) =>
    templateApi.get(
      `/temp/pipeline/check-name?name=${encodeURIComponent(name)}`,
    ),

  // NEW: GET PIPELINE STAGES (with automations)
  getPipelineStages: (pipelineId) =>
    templateApi.get(`/temp/pipeline/stages/${pipelineId}`),

  // ================= SORT JOBS BY =================

  // GET ALL
  getAllSortJobsBy: () => templateApi.get("/temp/sortjobs/sortjobby"),

  // GET SINGLE
  getSortJobById: (id) => templateApi.get(`/temp/sortjobs/sortjobby/${id}`),

  // CREATE
  createSortJobsBy: (data) =>
    templateApi.post("/temp/sortjobs/sortjobby", data),

  // UPDATE
  updateSortJobsBy: (id, data) =>
    templateApi.patch(`/temp/sortjobs/sortjobby/${id}`, data),

  // DELETE
  deleteSortJobsBy: (id) =>
    templateApi.delete(`/temp/sortjobs/sortjobby/${id}`),
};

// ================= ACCOUNTS APIs =================

export const customFieldAPI = {
  getCustomFields: (entityType = "contact") =>
    accountcontactApi.get(`/api/customfields?entityType=${entityType}`),

  createCustomField: (data) => accountcontactApi.post("/api/customfields", data),

  updateCustomField: (id, data) =>
    accountcontactApi.patch(`/api/customfields/${id}`, data),

  deleteCustomField: (id) => accountcontactApi.delete(`/api/customfields/${id}`),
};

export const accountsAPI = {
  // ================= CREATE =================
  createAccount: (data) => accountcontactApi.post("/api/clientaccounts/", data),

  // v1.87.0: is this name free in the firm? Asked before anything is created
  // (account-contact v1.15.0). { available } or { available: false, error, ... }.
  checkAccountName: (accountName) =>
    accountcontactApi.get("/api/clientaccounts/name-check", { params: { accountName } }),

  createAccountFromCSV: (data) =>
    accountcontactApi.post("/api/clientaccounts/csv-import", data),

  // ================= UPDATE =================
  updateAccount: (id, data) =>
    accountcontactApi.put(`/api/clientaccounts/${id}`, data),

  updateAccountTags: (id, data) =>
    accountcontactApi.patch(
      `/api/clientaccounts/accountdetails/updateaccounttags/${id}`,
      data,
    ),

  updateAccountActiveStatus: (data) =>
    accountcontactApi.patch(`/api/clientaccounts/update-active`, data),

  // ================= GET =================
  getAccounts: () => accountcontactApi.get("/api/clientaccounts/"),

  // getAccountsList: () =>
  //   accountcontactApi.get("/accounts/list"),
  getAccountsList: (active = true) =>
    accountcontactApi.get(`/api/clientaccounts/list?active=${active}`),

  getAccountById: (id) => accountcontactApi.get(`/api/clientaccounts/${id}`),

  getMultipleAccountsByIds: (data) =>
    accountcontactApi.post("/api/clientaccounts/multiple", data),

getAccountsByTeamMember: (active) =>
  accountcontactApi.get(`/api/clientaccounts/byTeam?active=${active}`),

  getAccountNames: () =>
    accountcontactApi.get("/api/clientaccounts/accountlist/names"),

  // getAccountNamesByStatus: () =>
  //   accountcontactApi.get("/api/accounts/accountlist/names-by-status"),
  // getAccountNamesByStatus: (active = true) =>
  //   accountcontactApi.get(
  //     `/api/clientaccounts/accountlist/names-by-status?active=${active}`,
  //   ),
  getAccountNamesByStatus: (params) =>
  accountcontactApi.get(
    `/api/clientaccounts/accountlist/names-by-status`,
    { params } // ✅ THIS is the correct way
  ),
  
  getAccountsByTeamMemberName : (params) =>
  accountcontactApi.get(
    `/api/clientaccounts/accountlist/teams-by-status`,
    { params } // ✅ THIS is the correct way
  ),
  getAccountNamesWithEmails: () =>
    accountcontactApi.get("/api/clientaccounts/accounts-by-status-with-emails"),

  getAccountContactEmails: (id) =>
    accountcontactApi.get(`/api/clientaccounts/contacts-emails/${id}`),

  getAccountsWithImportedAndIncompleteTags: () =>
    accountcontactApi.get("/api/clientaccounts/imported-incomplete"),
  getAccountsWithOnlyImportedTag: (active = true) =>
    accountcontactApi.get(`/api/clientaccounts/only-imported?active=${active}`),
  // ================= DELETE =================
  deleteMultipleAccounts: (data) =>
    accountcontactApi.delete(
      "/api/clientaccounts/accounts/deleteMultipleAccounts",
      {
        data,
      },
    ),

  // ================= PROFILE =================
  uploadProfilePicture: (id, data) =>
    accountcontactApi.patch(`/api/clientaccounts/${id}/profile-picture`, data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }),

  // ================= CONTACTS =================
  getAccountContacts: (accountId) =>
    accountcontactApi.get(`/api/clientaccounts/${accountId}/contacts`),

  addContactsToAccount: (accountId, data) =>
    accountcontactApi.post(`/api/clientaccounts/${accountId}/contacts`, data),

  removeContactFromAccount: (accountId, contactId) =>
    accountcontactApi.delete(
      `/api/clientaccounts/${accountId}/contact/${contactId}`,
    ),

  toggleContactLogin: (accountId, contactId, data) =>
    accountcontactApi.patch(
      `/api/clientaccounts/${accountId}/contact/${contactId}`,
      data,
    ),

  // ================= BULK TAGS =================
  assignBulkTags: (data) =>
    accountcontactApi.post(
      "/api/clientaccounts/assignbulktags/tomultipleaccount",
      data,
    ),

  removeBulkTags: (data) =>
    accountcontactApi.post(
      "/api/clientaccounts/assignbulktags/removetags",
      data,
    ),

  // ================= TEAM MEMBERS =================
  assignTeamMembers: (data) =>
    accountcontactApi.post(
      "/api/clientaccounts/manageteammember/teamMembertomultipleaccount",
      data,
    ),

  removeTeamMembers: (data) =>
    accountcontactApi.post(
      "/api/clientaccounts/manageteammember/removeteammember",
      data,
    ),

  // ================= EMAIL =================
  sendBulkEmails: (data) =>
    accountcontactApi.post("/api/clientaccounts/sendBulkEmails", data),

  sendComposeEmail: (data) =>
    accountcontactApi.post("/api/clientaccounts/sendComposeEmail", data),

  // v1.107.0: activation emails for up to 15 accounts at once. The server
  // emails only Login-on, not-activated contacts with an email, and answers
  // { summary, results } with every contact's outcome.
  sendActivationEmails: (accountIds) =>
    accountcontactApi.post("/api/clientaccounts/send-activation-emails", { accountIds }),

  // v1.108.0: Activate from file. preview changes nothing; send (at most 15
  // emails per call) turns Login on for each matched contact on all their
  // accounts and sends the activation email.
  previewActivationByEmail: (emails) =>
    accountcontactApi.post("/api/clientaccounts/activation-by-email/preview", { emails }),

  sendActivationByEmail: (emails) =>
    accountcontactApi.post("/api/clientaccounts/activation-by-email/send", { emails }),

  // v1.110.0: Send welcome email (before activation). preview changes
  // nothing; send (at most 15 per call) emails the portal welcome email.
  previewWelcomeByEmail: (emails) =>
    accountcontactApi.post("/api/clientaccounts/welcome-by-email/preview", { emails }),

  sendWelcomeByEmail: (emails) =>
    accountcontactApi.post("/api/clientaccounts/welcome-by-email/send", { emails }),
};

// ================= CONTACT APIs =================
export const contactsAPI = {
  // ================= CREATE =================
  createContact: (data) => accountcontactApi.post("/api/contacts/", data),

  // v1.87.0: which contacts about to be created already exist. Read-only.
  // { duplicates: [{ index, contactName, email, reasons }] }
  checkDuplicateContacts: (contacts) =>
    accountcontactApi.post("/api/contacts/duplicate-check", { contacts }),

  createBulkContacts: (data) =>
    accountcontactApi.post("/api/contacts/bulk-save", data),

  // ================= UPDATE =================
  updateContact: (id, data) =>
    accountcontactApi.put(`/api/contacts/${id}`, data),

  updateContactWithoutPassword: (id, data) =>
    accountcontactApi.put(`/api/contacts/contact/${id}`, data),

  // ================= GET =================
  getContacts: () => accountcontactApi.get("/api/contacts/"),

  getContactById: (id) => accountcontactApi.get(`/api/contacts/contact/${id}`),

  // getContactNames: () => accountcontactApi.get("/api/contacts/contact-names"),
  getContactNames: (params) =>
  accountcontactApi.get("/api/contacts/contact-names", { params }),

   // ✅ NEW: Get contacts by email
  getContactsByEmail: (email) =>
    accountcontactApi.get(`/api/contacts/by-email`, {
      params: { email },
    }),
  // ================= DELETE =================
  deleteContacts: (data) =>
    accountcontactApi.delete("/api/contacts/delete-multiple", {
      data,
    }),

  // ================= ACTIVATION =================
  verifyActivationToken: (token) =>
    accountcontactApi.get(`/api/contacts/activate/verify/${token}`),

  activateAndSetPassword: (token, data) =>
    accountcontactApi.post(
      `/api/contacts/activate/set-password/${token}`,
      data,
    ),

  // resendActivationEmail: (contactId) =>
  //   accountcontactApi.post(`/api/contacts/${contactId}/resend-activation`),
  resendActivationEmail: (contactId, data) =>
  accountcontactApi.post(
    `/api/contacts/${contactId}/resend-activation`,
    data
  ),

  // ================= PASSWORD RESET =================
  // v1.100.0: the contact's reset email, as the client portal's "Forgot
  // password" page sends it. { email } → 200 or { error }.
  forgotPassword: (data) =>
    accountcontactApi.post("/api/contactauth/forgot-password", data),
};

// ================= PROPOSALS APIs =================
export const proposalAPI = {
  // CREATE
  createProposal: (data) => proposalApi.post("/api/proposals/", data),

  // GET ALL
  getAllProposals: () => proposalApi.get("/api/proposals/"),

  // GET SINGLE
  getProposalById: (id) => proposalApi.get(`/api/proposals/${id}`),

  // UPDATE
  updateProposal: (id, data) => proposalApi.put(`/api/proposals/${id}`, data),

  // DELETE
  deleteProposal: (id) => proposalApi.delete(`/api/proposals/${id}`),

  // ===== ACCOUNT PROPOSALS (MAIN MODULE) =====

  // CREATE
  createAccountProposal: (data) =>
    proposalApi.post("/account/proposals/", data),

  // GET ALL
  getAllAccountProposals: () => proposalApi.get("/account/proposals/"),

  // GET SINGLE
  getAccountProposalById: (id) => proposalApi.get(`/account/proposals/${id}`),

  // UPDATE
  updateAccountProposal: (id, data) =>
    proposalApi.put(`/account/proposals/${id}`, data),

  // DELETE SINGLE
  deleteAccountProposal: (id) => proposalApi.delete(`/account/proposals/${id}`),

  // ===== FILTERS =====

  // GET PENDING
  getPendingAccountProposals: () =>
    proposalApi.get("/account/proposals/status/pending"),

  // GET BY ACCOUNT (MULTIPLE IDS SUPPORT)
  getAccountProposalsByAccountIds: (accountIds) =>
    proposalApi.get(`/account/proposals/byaccount/${accountIds.join(",")}`),

  // v1.111.0: All Proposals. The firm's accounts with this Active status are
  // found on the server (every account id in the address got 414).
  getFirmProposals: (accountsActive) =>
    proposalApi.get(`/account/proposals/firm?active=${accountsActive ? "true" : "false"}`),

  getPendingAccountProposalsByAccountId: (accountId) =>
  proposalApi.get(`/account/proposals/byaccount/${accountId}/status/pending`),

  // ===== BULK =====

  // DELETE MULTIPLE
  deleteMultipleAccountProposals: (data) =>
    proposalApi.delete("/account/proposals/delete-multiple", {
      data, // { proposalIds: [] }
    }),

  // ===== ACTIONS =====

  // SIGN PROPOSAL
  signAccountProposal: (id, data) =>
    proposalApi.post(`/account/proposals/sign/${id}`, data),

  // AUTOMATION
  runProposalAutomation: (data) =>
    proposalApi.post(`/account/proposals/automation`, data),
};

// ================= ORGANIZER TEMPLATE APIs =================
export const organizerAPI = {
  // GET ALL
  getOrganizerTemplates: () =>
    organizerApi.get("/api/organizertemp/organizertemplate"),

  // GET SINGLE
  getOrganizerTemplateById: (id) =>
    organizerApi.get(`/api/organizertemp/organizertemplate/${id}`),

  // CREATE
  createOrganizerTemplate: (data) =>
    organizerApi.post("/api/organizertemp/organizertemplate", data),

  // UPDATE
  updateOrganizerTemplate: (id, data) =>
    organizerApi.patch(`/api/organizertemp/organizertemplate/${id}`, data),

  // DELETE
  deleteOrganizerTemplate: (id) =>
    organizerApi.delete(`/api/organizertemp/organizertemplate/${id}`),

  // CHECK NAME
  checkTemplateNameExists: (name) =>
    organizerApi.get(
      `/api/organizertemp/check-name?name=${encodeURIComponent(name)}`,
    ),
  // DUPLICATE ✅
  duplicateOrganizerTemplate: (id) =>
    organizerApi.post(`/api/organizertemp/organizertemplate/duplicate/${id}`),

  // ================= ACCOUNT-WISE ORGANIZER APIs =================

  // GET ALL
  getOrganizerAccountWises: () =>
    organizerApi.get("/api/orgaccwise/organizeraccountwise"),

  // GET SINGLE
  getOrganizerAccountWiseById: (id) =>
    organizerApi.get(`/api/orgaccwise/organizeraccountwise/${id}`),

  // CREATE
  createOrganizerAccountWise: (data) =>
    organizerApi.post("/api/orgaccwise/organizeraccountwise/org", data),

  // DELETE
  deleteOrganizerAccountWise: (id) =>
    organizerApi.delete(`/api/orgaccwise/organizeraccountwise/${id}`),

  // GET BY ACCOUNT ID
  getOrganizerByAccountId: (accountId) =>
    organizerApi.get(
      `/api/orgaccwise/organizeraccountwise/organizerbyaccount/${accountId}`,
    ),

  // GET ACTIVE BY ACCOUNT ID
  getActiveOrganizerByAccountId: (accountId, isActive) =>
    organizerApi.get(
      `/api/orgaccwise/organizeraccountwise/organizerbyaccount/${accountId}/${isActive}`,
    ),

  // UPDATE
  updateOrganizerAccountWise: (id, data) =>
    organizerApi.patch(`/api/orgaccwise/organizeraccountwise/${id}`, data),

  // ACTIVE / ARCHIVE
  updateOrganizerStatus: (id, data) =>
    organizerApi.patch(
      `/api/orgaccwise/organizeraccountwise/active-archive/${id}`,
      data,
    ),

  // COMPLETE & NOTIFY
  completeAndNotifyOrganizer: (id, data) =>
    organizerApi.patch(
      `/api/orgaccwise/organizeraccountwise/completeandnotify/${id}`,
      data,
    ),

  // UPDATE STATUS (SUBMITTED)
  updateOrganizerSubmissionStatus: (id, isSubmitted) =>
    organizerApi.patch(
      `/api/orgaccwise/organizeraccountwise/organizeraccountwisestatus/${id}/${isSubmitted}`,
    ),

  // GET PENDING
  getPendingOrganizersByAccountId: (accountId) =>
    organizerApi.get(`/api/orgaccwise/organizer/pending/${accountId}`),

  // UPDATE FORM ELEMENT ACTIVE STATUS
  updateFormElementActiveStatus: (
    organizerId,
    sectionId,
    formElementId,
    data,
  ) =>
    organizerApi.patch(
      `/api/orgaccwise/${organizerId}/sections/${sectionId}/form-elements/${formElementId}`,
      data,
    ),

  // AUTO SAVE
  autoSaveOrganizer: (id, data) =>
    organizerApi.patch(`/api/orgaccwise/autosave/${id}`, data),

  // RENAME
  renameOrganizerAccountWise: (id, data) =>
    organizerApi.patch(`/api/orgaccwise/rename/${id}`, data),
};

// ================= FOLDER MANAGEMENT APIs =================gfvF
export const folderManagementAPI = {
  // CREATE
  createFolderTemplate: (data) =>
    folderManagementApi.post("/tempfolder/foldertemp/folder-template", data),

  // GET ALL
  getFolderTemplates: () =>
    folderManagementApi.get("/tempfolder/foldertemp/templatelist"),

  // GET SINGLE
  getFolderTemplateById: (id) =>
    folderManagementApi.get(`/tempfolder/foldertemp/${id}`),

  // RENAME
  renameFolderTemplate: (id, data) =>
    folderManagementApi.patch(`/tempfolder/foldertemp/rename/${id}`, data),

  // DELETE
  deleteFolderTemplate: (id) =>
    folderManagementApi.delete(`/tempfolder/foldertemp/delete/${id}`),
};


// ================= ESIGN APIs =================

export const esignAPI = {
  // Generate DocuSeal token
  generateToken: (params) =>
    signatureApi.get("/api/generate-token", {
      params,
    }),

  // Send a built template for signature. This replaces the builder's own Send
  // button: DocuSeal defaults a submission to order "preserved", where the
  // second signer is only emailed once the first has signed, and the builder
  // gives no way to change it. The server creates the submission with
  // order "random" so everyone is invited at once.
  // /api/submissions is proxied by nginx and prefix-matches, so this is
  // reachable without a server-side change. On its own path
  // (/api/send-submission) it was not proxied at all - nginx answered with
  // its default page and the request never reached the backend, so pressing
  // Send appeared to do nothing.
  sendSubmission: (data) =>
    signatureApi.post("/api/submissions/send", data),

  // DocuSeal embedded token
  getDocusealToken: (templateId) =>
    signatureApi.get("/api/docuseal-token", {
      params: { templateId },
    }),

  // Get signed submission file
  getSubmissionFile: (submissionId) =>
    signatureApi.get("/api/get-submission-file", {
      params: { submissionId },
    }),

  // Get DocuSeal submissions
  getSubmissions: () =>
    signatureApi.get("/api/submissions"),

  // Notify admin
  notifyAdmin: (data) =>
    signatureApi.post("/notify-admin", data),

  // Get signature by ID
  getSignatureById: (id) =>
    signatureApi.get(`/signature/byid/${id}`),

  // Cancel signature request
  cancelSignature: (id, data) =>
    signatureApi.delete(`/signature/cancel/${id}`, {
      data,
    }),

  // Pending signatures by account
  getSignatureList: (accountId) =>
    signatureApi.get(`/signautrelist/${accountId}`),

  // Signature records by externalId
  getSignatureListByExternalId: (externalId) =>
    signatureApi.get(`/signautrelist/list/${externalId}`),

  // Check completion status
  checkCompletion: (externalId) =>
    signatureApi.get(
      `/signautrelist/check-completion/${externalId}`
    ),

  // Update signature status
  updateSignature: (externalId, data) =>
    signatureApi.patch(
      `/signautrelist/update/${externalId}`,
      data
    ),

  // Update submitter status
  updateSubmitterStatus: (externalId, data) =>
    signatureApi.patch(
      `/signautrelist/update-submitter/${externalId}`,
      data
    ),
};
// ================= DOC MANAGEMENT APIs =================
export const docAPI = {
  // ================= FOLDER =================

  // Create folder
  createFolder: (data) =>
    folderManagementApi.post("/tempfolder/docManagement/folder", data),

  // Lock / Unlock folder
  setFolderReadOnly: (data) =>
    folderManagementApi.post("/tempfolder/docManagement/folder/readonly", data),

  // Upload folder (multiple files structure)
  uploadFolderStructure: (data) =>
    folderManagementApi.post("/tempfolder/docManagement/folder/upload", data),

  // Upload ZIP folder
  uploadFolderZip: (formData) =>
    folderManagementApi.post(
      "/tempfolder/docManagement/upload-folder",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    ),

  // ================= FILE =================

  // Upload single file
  uploadFile: (formData, folderPath) =>
    folderManagementApi.post(
      `/tempfolder/docManagement/file/upload?folderPath=${encodeURIComponent(folderPath)}`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    ),

  // Lock / Unlock file
  setFileReadOnly: (data) =>
    folderManagementApi.post("/tempfolder/docManagement/file/readonly", data),

  // ================= COMMON =================

  // Delete file or folder
  deleteItem: (data) =>
    folderManagementApi.post("/tempfolder/docManagement/delete", data),

  // Move file or folder
  moveItem: (data) =>
    folderManagementApi.post("/tempfolder/docManagement/move", data),

  // Rename file or folder
  renameItem: (data) =>
    folderManagementApi.post("/tempfolder/docManagement/rename", data),

  // Update metadata
  updateMeta: (data) =>
    folderManagementApi.post("/tempfolder/docManagement/meta", data),

  // Update status
  updateStatus: (data) =>
    folderManagementApi.post("/tempfolder/docManagement/updateStatus", data),

  // ================= LISTING =================

  // List folder content
  listFolderContent: (folderPath) =>
    folderManagementApi.get(
      `/tempfolder/docManagement/list?folderPath=${folderPath}`,
    ),

  // List full tree (folders + files)
  listFoldersAndFiles: (folderPath) =>
    folderManagementApi.get(
      `/tempfolder/docManagement/files/list?folderPath=${folderPath}`,
    ),

  // ================= TEMPLATE =================

  // Apply template to account
  applyTemplateToAccount: (data) =>
    folderManagementApi.post("/tempfolder/docManagement/apply-template", data),
};

export const accountDocsAPI = {
  // ================= FOLDER =================

  // Create folder
  createFolder: (data) =>
    folderManagementApi.post("/accounts/docs/folder", data),

  // Lock / Unlock folder
  setFolderReadOnly: (data) =>
    folderManagementApi.post("/accounts/docs/folder/readonly", data),

  // Upload folder structure (nested)
  uploadFolderStructure: (data) =>
    folderManagementApi.post("/accounts/docs/folder/upload", data),

  // Upload ZIP folder
  uploadFolderZip: (formData, onUploadProgress, { signal } = {}) =>
    folderManagementApi.post("/accounts/docs/upload-folder", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
      signal,
    }),

  // Upload several folders as one ZIP. A separate endpoint because
  // /upload-folder strips each entry's root folder, which would merge them.
  uploadMultiFolderZip: (formData, onUploadProgress, { signal } = {}) =>
    folderManagementApi.post("/accounts/docs/upload-multi-folder", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
      signal,
    }),

  // Upload ZIP & merge to account
  uploadAccountFolderZip: (formData) =>
    folderManagementApi.post("/accounts/docs/account-upload-folder", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),

  // Migration import, one file per request (folder-management v1.9.0):
  // the browser reads the ZIP and sends its files - see Import/zipImport.js.
  importPrepare: (data) =>
    folderManagementApi.post("/accounts/docs/import/prepare", data),

  importFile: (accountId, path, blob) => {
    const formData = new FormData();
    formData.append("file", blob, path.split("/").pop());
    return folderManagementApi.post("/accounts/docs/import/file", formData, {
      params: { accountId, path },
      headers: { "Content-Type": "multipart/form-data" },
    });
  },

  importFinish: (accountId) =>
    folderManagementApi.post("/accounts/docs/import/finish", { accountId }),

  // Delete entire account folder
  deleteAccountFolder: (data) =>
    folderManagementApi.delete("/accounts/docs/delete-account-folder", {
      data,
    }),

  // ================= FILE =================

  // Upload single file
  uploadFile: (formData, folderPath, { signal } = {}) =>
    folderManagementApi.post(
      `/accounts/docs/file/upload?folderPath=${encodeURIComponent(folderPath)}`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
        signal,
      },
    ),
// View document (creates VIEW audit trail)
viewDocument: (data) =>
  folderManagementApi.post("/accounts/docs/view", data),
  // Lock / Unlock file
  setFileReadOnly: (data) =>
    folderManagementApi.post("/accounts/docs/file/readonly", data),

  // Remove "new" tag
  removeNewTag: (data) =>
    folderManagementApi.patch("/accounts/docs/remove-new-tag", data),

  // Approval toggle
  toggleApproval: (data) =>
    folderManagementApi.post("/accounts/docs/file/approval-toggle", data),
  // ================= NOTES =================
  // Notes are stored in the file's .meta.json (admin / team members only).

  // Get all notes on a file
  getFileNotes: (filePath) =>
    folderManagementApi.get("/accounts/docs/notes", {
      params: { filePath },
    }),

  // Add a note to a file
  // data: { filePath, content, accountId?, accountName? }
  addFileNote: (data) =>
    folderManagementApi.post("/accounts/docs/notes", data),

  // Edit an existing note
  // data: { filePath, content, accountId?, accountName? }
  updateFileNote: (noteId, data) =>
    folderManagementApi.put(
      `/accounts/docs/notes/${encodeURIComponent(noteId)}`,
      data,
    ),
  // ================= DESCRIPTION =================
  // One description per file, stored in its .meta.json.

  // getFileDescription: (filePath) =>
  //   folderManagementApi.get("/accounts/docs/file/description", {
  //     params: { filePath },
  //   }),
   getFileDescription: (filePath) =>
    folderManagementApi.get("/accounts/docs/file/description", {
      params: { filePath },
      timeout: 15000, // fail instead of spinning forever
    }),

  // data: { filePath, content, accountId?, accountName? }
  // Empty content clears the description.
  saveFileDescription: (data) =>
    folderManagementApi.put("/accounts/docs/file/description", data, {
      timeout: 15000,
    }),
  // ================= COMMON =================

  // Delete file/folder
  deleteItem: (data) => folderManagementApi.post("/accounts/docs/delete", data),

  // Move to trash
  trashItem: (data) => folderManagementApi.patch("/accounts/docs/trash", data),

  bulkTrashItems: (data) =>
    folderManagementApi.post("/accounts/docs/bulktrash", data),

  // Restore item
  restoreItem: (data) =>
    folderManagementApi.patch("/accounts/docs/restore", data),

  // Move item
  moveItem: (data) => folderManagementApi.post("/accounts/docs/move", data),

  // Rename item
  renameItem: (data) => folderManagementApi.post("/accounts/docs/rename", data),

  // Update metadata
  updateMeta: (data) => folderManagementApi.post("/accounts/docs/meta", data),

  // Update status
  updateStatus: (data) =>
    folderManagementApi.post("/accounts/docs/updateStatus", data),

  // // Download
  // downloadItems: (data) =>
  //   folderManagementApi.post("/accounts/docs/download", data),
  // Download
  downloadItems: (data) =>
    folderManagementApi.post("/accounts/docs/download", data, {
      responseType: "blob", // ✅ THIS FIXES YOUR ERROR
    }),

  // ================= LISTING =================

  // List folder content
  listFolderContent: (folderPath) =>
    folderManagementApi.get(
      `/accounts/docs/list?folderPath=${encodeURIComponent(folderPath)}`,
    ),

  // List full tree
  listFoldersAndFiles: (folderPath) =>
    folderManagementApi.get(
      `/accounts/docs/files/list?folderPath=${encodeURIComponent(folderPath)}`,
    ),

  // Client view
  clientListFoldersAndFiles: (folderPath) =>
    folderManagementApi.get(
      `/accounts/docs/files/list/clientView?folderPath=${encodeURIComponent(
        folderPath,
      )}`,
    ),

  // Trashed items
  // listTrashedItems: () =>
  //   folderManagementApi.get("/accounts/docs/list-trashed"),
 listTrashedItems: (folderPath) =>
  folderManagementApi.get(
    `/accounts/docs/list-trashed?folderPath=${encodeURIComponent(folderPath)}`
  ),
  // ================= DOCUMENT STATES =================

  // New tagged docs
  // getNewTaggedDocs: () =>
  //   folderManagementApi.get("/accounts/docs/documents/new-tagged"),
  getNewTaggedDocs: (config) =>
  folderManagementApi.get(
    "/accounts/docs/documents/new-tagged",
    config
  ),

  // Pending approvals
  getPendingApprovals: () =>
    folderManagementApi.get("/accounts/docs/documents/pending-approvals"),

  // Pending signatures
  getPendingSignatures: () =>
    folderManagementApi.get("/accounts/docs/documents/pending-signature"),

  // ================= INVOICE =================

  // Lock / Unlock invoice
  lockUnlockInvoice: (data) =>
    folderManagementApi.post("/accounts/docs/invoice/lock-unlock", data),

  // ================= BULK =================

  bulkDeleteItems: (data) =>
    folderManagementApi.post("/accounts/docs/bulk-delete", data),

  bulkSetReadOnly: (data) =>
    folderManagementApi.post("/accounts/docs/bulk-lock", data),

  bulkMoveItems: (data) =>
    folderManagementApi.post("/accounts/docs/bulk-move", data),

  // ================= APPROVALS =================

  // Request approval
  requestApproval: (data) =>
    folderManagementApi.post("/approvals/request-approval", data),

  // Get approvals by client email
  getClientApprovals: (email) =>
    folderManagementApi.get(`/approvals/client-approvals/${email}`),

  // Get approval by ID
  getApprovalById: (id) =>
    folderManagementApi.get(`/approvals/approvals/${id}`),

  // Update approval status (approve/reject)
  updateApprovalStatus: (id, data) =>
    folderManagementApi.patch(`/approvals/client-approvals/${id}`, data),

  // Get approvals by accountId
  getApprovalsByAccount: (accountId) =>
    folderManagementApi.get(`/approvals/approvalList/byaccountid/${accountId}`),

  // Get pending approvals by accountId
  getPendingApprovalsByAccount: (accountId) =>
    folderManagementApi.get(`/approvals/approvalList/${accountId}/pending`),

  // Delete approval
  deleteApproval: (id) => folderManagementApi.delete(`/approvals/${id}`),

  // ================= DOCUMENT AUDIT TRAIL =================

  // Create audit log
  createAudit: (data) =>
    folderManagementApi.post("/audittrail", data),

  // Get all audit logs
  getAllAudits: () =>
    folderManagementApi.get("/audittrail"),

  // Get audit history of a document
  getDocumentAudit: (documentId) =>
    folderManagementApi.get(`/audittrail/document/${documentId}`),

  // Get account-wise audit history
  getAccountAudit: (accountId) =>
    folderManagementApi.get(`/audittrail/account/${accountId}`),

  // Delete audit log
  deleteAudit: (id) =>
    folderManagementApi.delete(`/audittrail/${id}`),
};

export const chatAPI = {
  // ================= CHAT =================

  getAllChats: () => chatApi.get("/chats/chatsaccountwise"),

  getChatById: (id,role) => chatApi.get(`/chats/chatsaccountwise/${id}?role=${role}`),

  getChatsByAccount: (accountId) =>
    chatApi.get(`/chats/chatsaccountwise/chatlistbyaccount/${accountId}`),

  getChatsByAccountAndStatus: (accountId, isactive,role) =>
    chatApi.get(
      `/chats/chatsaccountwise/isactivechat/${accountId}/${isactive}?role=${role}`,
    ),
  createChat: (data) => chatApi.post("/chats/chatsaccountwise", data),

  createChatAdmin: (data) =>
    chatApi.post("/chats/chatsaccountwise/admin", data),

  deleteChat: (id) => chatApi.delete(`/chats/chatsaccountwise/${id}`),

  updateChat: (id, data) =>
    chatApi.patch(`/chats/chatsaccountwise/${id}`, data),
  // ✅ NEW
  deleteChatForAdmin: (id) =>
    chatApi.put(`/chats/delete-chat-for-admin/${id}`),
  // ================= MESSAGES =================

  updateMessage: (data) =>
    chatApi.patch(
      `/chats/chatsaccountwise/chatmessage/bymessageid/update`,
      data,
    ),

  deleteMessage: (data) =>
    chatApi.delete(`/chats/chatsaccountwise/chatmessage/bymessageid/delete`, {
      data,
    }),
// Delete individual message for admin
  deleteMessageForAdmin: (chatId, messageId) =>
    chatApi.delete(
      `/chats/chat/${chatId}/message/${messageId}/admin`,
    ),

  // Delete individual message for client
  deleteMessageForClient: (chatId, messageId) =>
    chatApi.delete(
      `/chats/chat/${chatId}/message/${messageId}/client`,
    ),
  sendMessageFromClient: (id, data) =>
    chatApi.patch(`/chats/chatsaccountwise/chatmessagefromclient/${id}`, data),

  updateChatDescription: (id, data) =>
    chatApi.patch(`/chats/chatsaccountwise/chatupdatemessage/${id}`, data),

  // ================= TASK =================

  addClientTask: (data) =>
    chatApi.post(`/chats/chatsaccountwise/addclienttask`, data),

  updateTaskCheckedStatus: (data) =>
    chatApi.post(`/chats/chatsaccountwise/updateTaskCheckedStatus`, data),

  // ================= UNREAD =================

  getUnreadChats: () => chatApi.get(`/chats/unreadmessages`),

  getUnreadByAccount: (accountId) => chatApi.get(`/chats/unread/${accountId}`),

  getUnreadMessages: (accountId, fromwhome) =>
    chatApi.get(`/chats/unread/${accountId}/${fromwhome}`),

  markMessageAsRead: (chatId, messageId) =>
    chatApi.patch(`/mark-as-read/${chatId}/${messageId}`),

  markAllAsRead: (chatId, accountId, fromwhome) =>
    chatApi.patch(
      `/chats/mark-all-read/${chatId}/accounts/${accountId}/${fromwhome}`,
    ),
// ================= THREAD READ/UNREAD =================

markThreadAsRead: (chatId) =>
  chatApi.put(`/chats/${chatId}/mark-read`),

markThreadAsUnread: (chatId) =>
  chatApi.put(`/chats/${chatId}/mark-unread`),
  // ================= STATUS =================

  updateChatStatus: (id, data) =>
    chatApi.post(`/chats/accountchat/updatestatus/${id}`, data),

  // For chatsend
  sendSecureChat: (data) => chatApi.post("/chats/securechatsend", data),

  // For chat message send
  sendSecureMessage: (data) =>
    chatApi.post("/chatsend/securemessagechatsend", data),

// in your chatAPI file
getAdminUnreadCount: (params) =>
  chatApi.get("/chats/admin/unread-count", { params }),

};

// ================= INVOICE APIs =================
export const invoiceAPI = {
  // ================= CREATE =================
  createInvoice: (data) =>
    invoiceApi.post("/account/invoicelist/invoice", data),
 // ================= OFFLINE PAYMENT =================
  offlinePayment: (data) =>
    invoiceApi.post(
      "/account/invoicelist/offline-payment",
      data
    ),
  payAdminInvoice: (data) =>
    invoiceApi.post(
      "/account/invoicelist/pay-admin-invoice",
      data
    ),

  // ================= GET =================
  getInvoices: () => invoiceApi.get("/account/invoicelist/invoice"),

  getInvoiceById: (id) => invoiceApi.get(`/account/invoicelist/invoice/${id}`),

  getInvoiceCount: () => invoiceApi.get("/account/invoicelist/invoicecount"),

  getInvoiceStatusCount: () =>
    invoiceApi.get("/account/invoicelist/invoicestatuscount"),

  getInvoiceSummary: () =>
    invoiceApi.get("/account/invoicelist/invoicesummary"),

  getInvoiceList: () =>
    invoiceApi.get("/account/invoicelist/invoice/invoicelist"),

  getInvoiceListById: (id) =>
    invoiceApi.get(
      `/account/invoicelist/invoice/invoicelist/invoicelistbyid/${id}`,
    ),

  getInvoiceListByAccountId: (id) =>
    invoiceApi.get(
      `/account/invoicelist/invoice/invoicelistby/accountid/${id}`,
    ),

  // v1.111.0: All Invoices. The firm's accounts with this Active status are
  // found on the server (every account id in the address got 414).
  getFirmInvoices: (accountsActive) =>
    invoiceApi.get(
      `/account/invoicelist/invoice/invoicelist/firm?active=${accountsActive ? "true" : "false"}`,
    ),

  getPendingInvoicesByAccountId: (id) =>
    invoiceApi.get(
      `/account/invoicelist/invoice/pending/invoicelistby/accountid/${id}`,
    ),

  getInvoiceForPrint: (id) =>
    invoiceApi.get(`/account/invoicelist/invoice/invoiceforprint/${id}`),

  // PMS-116: the one invoice template, rendered by invoice-backend.
  getInvoiceViewHtml: (id) =>
    invoiceApi.get(`/account/invoicelist/invoice/${id}/view`, { responseType: "text" }),
  getInvoicePdf: (id) =>
    invoiceApi.get(`/account/invoicelist/invoice/${id}/pdf`, { responseType: "blob" }),
  previewInvoiceHtml: (data) =>
    invoiceApi.post("/account/invoicelist/invoice/preview", data, { responseType: "text" }),

  getNextInvoiceNumber: () =>
    invoiceApi.get("/account/invoicelist/next-invoice-number"),

  // ================= UPDATE =================
  updateInvoice: (id, data) =>
    invoiceApi.patch(`/account/invoicelist/invoice/${id}`, data),

  updateInvoiceStatus: (invoiceNumber, data) =>
    invoiceApi.patch(
      `/account/invoicelist/invoicestatus/${invoiceNumber}`,
      data,
    ),

  // ================= DELETE =================
  deleteInvoice: (id) =>
    invoiceApi.delete(`/account/invoicelist/invoice/${id}`),

  deleteInvoicesByAccountId: (id) =>
    invoiceApi.delete(`/account/invoicelist/invoices/by-account/${id}`),


// ================= OFFLINE PAYMENT APIs =================

// Create Offline Payment
createOfflinePayment: (data) =>
  invoiceApi.post("/account/offline-payments", data),

// Get All Offline Payments
getOfflinePayments: () =>
  invoiceApi.get("/account/offline-payments"),

// Get Offline Payment By ID
getOfflinePaymentById: (id) =>
  invoiceApi.get(`/account/offline-payments/${id}`),

// Get Offline Payments By Account ID
getOfflinePaymentsByAccountId: (accountId) =>
  invoiceApi.get(`/account/offline-payments/account/${accountId}`),

// ================= PAYMENT OPTIONS (firm payment links) =================
listPaymentOptions: () => invoiceApi.get("/account/invoicelist/payment-options"),
createPaymentOption: (data) => invoiceApi.post("/account/invoicelist/payment-options", data),
updatePaymentOption: (id, data) => invoiceApi.patch(`/account/invoicelist/payment-options/${id}`, data),
deletePaymentOption: (id) => invoiceApi.delete(`/account/invoicelist/payment-options/${id}`),
// CPACharge automatic payments (Option C): firm admins only.
getCpacharge: () => invoiceApi.get("/account/invoicelist/payment-options/cpacharge"),
connectCpacharge: (data) => invoiceApi.put("/account/invoicelist/payment-options/cpacharge", data),
disconnectCpacharge: () => invoiceApi.delete("/account/invoicelist/payment-options/cpacharge"),
checkCpachargeNow: () => invoiceApi.post("/account/invoicelist/payment-options/cpacharge/check-now"),
dismissCpachargePayment: (id) =>
  invoiceApi.patch(`/account/invoicelist/payment-options/cpacharge/payments/${encodeURIComponent(id)}`, { status: "dismissed" }),

// Update Offline Payment
updateOfflinePayment: (id, data) =>
  invoiceApi.put(`/account/offline-payments/${id}`, data),

// Delete Offline Payment
deleteOfflinePayment: (id) =>
  invoiceApi.delete(`/account/offline-payments/${id}`),
};

// ================= JOB APIs =================
export const jobAPI = {
  // ================= BASIC =================

  // GET ALL JOBS
  getJobs: () => jobsApi.get("/workflow/jobs/jobs"),

  // GET JOB COUNT
  getJobsCount: () => jobsApi.get("/workflow/jobs/jobs/count"),

  // ACTIVE / INACTIVE COUNTS
  getActiveJobCount: () => jobsApi.get("/workflow/jobs/jobs/count/active"),
  getInactiveJobCount: () => jobsApi.get("/workflow/jobs/jobs/count/inactive"),

  // GET SINGLE JOB
  getJobById: (id) => jobsApi.get(`/workflow/jobs/jobs/${id}`),

  // CREATE JOB
  createJob: (data) => jobsApi.post("/workflow/jobs/jobs", data),

  // UPDATE JOB
  updateJob: (id, data) => jobsApi.patch(`/workflow/jobs/jobs/${id}`, data),

  // DELETE JOB
  deleteJob: (id) => jobsApi.delete(`/workflow/jobs/jobs/${id}`),

  // ================= LISTS =================

  // ACTIVE / INACTIVE LIST
  getActiveJobList: (isActive = true) =>
    jobsApi.get(`/workflow/jobs/jobs/list/status/${isActive}`),

  // BY USER
  getJobsByUser: (userId, isActive = true) =>
    jobsApi.get(`/workflow/jobs/jobs/list/user/${userId}/${isActive}`),

  // BY ACCOUNT IDS (GET - comma separated)
  getJobsByAccountIds: (accountId, isActive) =>
    jobsApi.get(`/workflow/jobs/jobs/list/account/${accountId}/${isActive}`),
  pipelineJoblist: (accountId, isActive) =>
    jobsApi.get(`/workflow/jobs/pipeline-jobs/${isActive}/${accountId}`),
  // v1.111.0: Jobs list and Pipelines board. The jobs on the firm's active
  // accounts, found on the server (every account id in the address got 414).
  // isActive is the job's own Active/Inactive toggle, as before.
  getFirmJobs: (isActive) =>
    jobsApi.get(`/workflow/jobs/jobs/list/firm?active=${isActive ? "true" : "false"}`),
  getFirmPipelineJobs: (isActive) =>
    jobsApi.get(`/workflow/jobs/pipeline-jobs/firm?active=${isActive ? "true" : "false"}`),
  pipelineJobsByAccount: (accountId, isActive) =>
    jobsApi.get(
      `/workflow/jobs/pipeline-jobs/byaccount/${accountId}/${isActive}`,
    ),
  // POST FILTER (ACCOUNT IDS ARRAY)
  getJobsByAccountsPost: (data) =>
    jobsApi.post(`/workflow/jobs/jobs/list/account`, data),

  // ================= DETAIL =================

  // GET FULL JOB DETAIL
  getJobDetail: (id) => jobsApi.get(`/workflow/jobs/jobs/details/${id}`),

  // ================= ACCOUNT =================

  // GET JOBS BY ACCOUNT
  getJobsByAccount: (accountId, isActive) =>
    jobsApi.get(`/workflow/jobs/accounts/${accountId}/jobs/${isActive}`),

  // DELETE JOBS BY ACCOUNT
  deleteJobsByAccount: (accountId) =>
    jobsApi.delete(`/workflow/jobs/accounts/${accountId}/jobs`),

  // ================= PIPELINES =================

  // GET PIPELINES FROM JOB LIST
  getPipelinesFromJobs: (userId, isActive = true) =>
    jobsApi.get(`/workflow/jobs/jobs/pipelines/${userId}/${isActive}`),

  // ================= STAGE =================

  // UPDATE STAGE
  updateJobStage: (id, data) =>
    jobsApi.patch(`/workflow/jobs/jobs/${id}/stage`, data),

  // RUN STAGE AUTOMATION + MOVE
  runStageAutomation: (data) =>
    jobsApi.post(`/workflow/jobs/jobs/stage/automations`, data),

  // ================= BULK =================

  // CREATE BULK JOB
  createBulkJob: (data) => jobsApi.post(`/workflow/jobs/jobs/bulk`, data),
};

// ================= ACCOUNT TASKS APIs =================
export const accountTasksAPI = {
  // GET ALL TASKS
  getAllTasks: () => accountTasksApi.get("/accounts-tasks/"),

  // CREATE TASK
  createTask: (data) => accountTasksApi.post("/accounts-tasks/newtask", data),

  // TASK LIST (ACTIVE / INACTIVE)
  getTaskList: (isActive) =>
    accountTasksApi.get(`/accounts-tasks/tasklist/${isActive}`),

  // GET TASK BY ID
  getTaskById: (id) => accountTasksApi.get(`/accounts-tasks/taskbyid/${id}`),

  // DELETE TASK
  deleteTask: (id) =>
    accountTasksApi.delete(`/accounts-tasks/taskdelete/${id}`),

  // UPDATE TASK
  updateTask: (id, data) =>
    accountTasksApi.patch(`/accounts-tasks/updatatasks/${id}`, data),

  // GET TASK LIST BY ID
  getTaskListById: (id) =>
    accountTasksApi.get(`/accounts-tasks/task/listbyid/${id}`),

  // GET COMPLETED TASK LIST
  getCompleteTaskList: () =>
    accountTasksApi.get(`/accounts-tasks/tasks/tasklist/completed`),

  // TASKS BY ACCOUNT
  getTaskListByAccountId: (accountId) =>
    accountTasksApi.get(
      `/accounts-tasks/tasks/taskslist/byaccount/${accountId}`,
    ),

  // COMPLETED TASKS BY ACCOUNT
  getCompleteTaskListByAccount: (accountId) =>
    accountTasksApi.get(
      `/accounts-tasks/tasks/tasklist/byaccount/completed/${accountId}`,
    ),

  // BULK STATUS UPDATE
  bulkUpdateTaskStatus: (data) =>
    accountTasksApi.post(`/accounts-tasks/tasks/updatestatus`, data),
  // ✅ ALL PENDING TASKS
  getPendingTasks: () => accountTasksApi.get(`/accounts-tasks/pending`),

  // ✅ ALL COMPLETED TASKS
  getCompletedTasks: () => accountTasksApi.get(`/accounts-tasks/completed`),

  // ✅ PENDING TASKS BY ACCOUNT
  getPendingTasksByAccount: (accountId) =>
    accountTasksApi.get(`/accounts-tasks/pending/account/${accountId}`),

  // ✅ COMPLETED TASKS BY ACCOUNT
  getCompletedTasksByAccount: (accountId) =>
    accountTasksApi.get(`/accounts-tasks/completed/account/${accountId}`),
};
// ================= INTERNAL CHAT APIs =================

export const internalChatAPI = {
  // ================= CHAT =================

  // Send message (create chat or add message)
  sendMessage: (data) => internalChatApi.post("/api/internalchat/send", data),

  // Get all chats
  getAllChats: () => internalChatApi.get("/api/internalchat/"),

  // Get chat by ID
  getChatById: (chatId) => internalChatApi.get(`/api/internalchat/${chatId}`),

  // Get chat by participants
  getChatByParticipants: (params) =>
    internalChatApi.get("/api/internalchat/by-participants", { params }),

  // Get chats by user ID
  getChatsByUserId: (userId) =>
    internalChatApi.get(`/api/internalchat/user/${userId}`),

  // ================= MESSAGES =================

  // Add message to existing chat
  addMessageToChat: (chatId, data) =>
    internalChatApi.patch(`/api/internalchat/${chatId}/message`, data),

  // Mark single message as read
  markMessageAsRead: (chatId, messageId) =>
    internalChatApi.patch(`/api/internalchat/${chatId}/read/${messageId}`),

  // Mark all messages as read
  markAllMessagesAsRead: (chatId) =>
    internalChatApi.patch(`/api/internalchat/${chatId}/markAllRead`),

  // Delete specific message
  deleteMessage: (chatId, data) =>
    internalChatApi.delete(
      `/api/internalchat/${chatId}/message/bymessageid/delete`,
      { data },
    ),

  // ================= CHAT DELETE =================

  // Delete full chat
  deleteChat: (chatId) => internalChatApi.delete(`/api/internalchat/${chatId}`),

  // ================= (OPTIONAL BUT NEEDED) =================

  // ✅ UPDATE MESSAGE (you MUST add backend for this if not exists)
  updateMessage: (chatId, data) =>
    internalChatApi.patch(`/api/internalchat/${chatId}/message/update`, data),
};
export const emailSyncAPI = {
  // ================= EMAIL THREADS =================

  // Get all # notification threads
  getMessageNotifications: () =>
    emailSyncApi.get("/emailsync/messagesList/messagesnotification"),

  // Get threads by emails
  getMessagesByEmails: (emails) =>
    emailSyncApi.post("/emailsync/messagesList/messages", {
      emails,
    }),

  // ================= UNREAD =================

  // Get unread count for # subjects
  getUnreadCount: () =>
    emailSyncApi.get("/emailsync/messagesList/messages/unread-count"),

  // ================= THREAD ACTIONS =================

  // Mark thread as read
  markThreadAsRead: (threadId) =>
    emailSyncApi.patch("/emailsync/messagesList/threads/mark-read", {
      threadId,
    }),

  // Archive / Unarchive thread
  archiveThread: (threadId, archived = true) =>
    emailSyncApi.patch("/emailsync/messagesList/threads/archive", {
      threadId,
      archived,
    }),
};
// ================= ACCOUNT NOTE APIs =================
export const accountNoteAPI = {
  // Create Note
  createNote: (data) =>
    accNoteApi.post("/account/notes/", data),

  // Get All Notes
  getAllNotes: () =>
    accNoteApi.get("/account/notes/"),

  // Get Single Note
  getNoteById: (id) =>
    accNoteApi.get(`/account/notes/${id}`),

  // Update Note
  updateNote: (id, data) =>
    accNoteApi.patch(`/account/notes/${id}`, data),

  // Delete Note
  deleteNote: (id) =>
    accNoteApi.delete(`/account/notes/${id}`),

  // Get Notes By Account Id
  getNotesByAccountId: (accountId) =>
    accNoteApi.get(`/account/notes/account/${accountId}`),

  // Append one entry to a reviewer note's log. The only write a reviewer note
  // accepts - there is no counterpart that edits or removes an entry. The
  // author and timestamp are stamped server-side from the session, so only
  // the text is sent.
  appendReviewerLog: (id, text) =>
    accNoteApi.post(`/account/notes/${id}/logs`, { text }),
};