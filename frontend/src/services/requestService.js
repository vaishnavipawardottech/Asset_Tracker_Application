import { apiRequest } from "./api";

export const getRequests = async () => {
    const data = await apiRequest("/requests");
    return Array.isArray(data.requests) ? data.requests : [];
};

export const getRequestById = async (id) => {
    const data = await apiRequest(`/requests/${id}`);
    return data.request;
};

export const getMyRequests = async () => {
    const data = await apiRequest("/requests/my");
    return Array.isArray(data.requests) ? data.requests : [];
};

export const getPendingApprovals = async () => {
    const data = await apiRequest("/requests/pending-approvals");
    return Array.isArray(data.requests) ? data.requests : [];
};

export const getRequestHandlers = async () => {
    const data = await apiRequest("/requests/handlers");
    return Array.isArray(data.handlers) ? data.handlers : [];
};

export const getRequestees = async () => {
    const data = await apiRequest("/requests/requestees");
    return Array.isArray(data.users) ? data.users : [];
};

export const getAssignableAssets = async (id) => {
    const data = await apiRequest(`/requests/${id}/available-assets`);
    return Array.isArray(data.assets) ? data.assets : [];
};

export const getRequestComments = async (id) => {
    const data = await apiRequest(`/requests/${id}/comments`);
    return Array.isArray(data.comments) ? data.comments : [];
};

export const getRequestHistory = async (id) => {
    const data = await apiRequest(`/requests/${id}/history`);
    return Array.isArray(data.history) ? data.history : [];
};

export const createRequest = async (request) => {
    return await apiRequest("/requests", {
        method: "POST",
        body: JSON.stringify(request),
    });
};

export const approveRequest = async (id, comments = "") => {
    return await apiRequest(`/requests/${id}/approve`, {
        method: "PATCH",
        body: JSON.stringify({ comments }),
    });
};

export const rejectRequest = async (id, comments = "") => {
    return await apiRequest(`/requests/${id}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ comments }),
    });
};

export const cancelRequest = async (id, reason) => {
    return await apiRequest(`/requests/${id}/cancel`, {
        method: "PATCH",
        body: JSON.stringify({ reason }),
    });
};

export const addRequestComment = async (id, comment) => {
    return await apiRequest(`/requests/${id}/comments`, {
        method: "POST",
        body: JSON.stringify({ comment }),
    });
};

export const assignRequest = async (id, assignedTo) => {
    return await apiRequest(`/requests/${id}/assign`, {
        method: "PATCH",
        body: JSON.stringify({ assignedTo }),
    });
};

export const issueRequestAsset = async (id, assetId) => {
    return await apiRequest(`/requests/${id}/issue-asset`, {
        method: "PATCH",
        body: JSON.stringify({ assetId }),
    });
};

export const updateRequestStatus = async (id, status) => {
    return await apiRequest(`/requests/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
    });
};
