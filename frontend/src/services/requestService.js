import { apiRequest } from "./api";

export const getRequests = async () => {
    const data = await apiRequest("/requests");
    return Array.isArray(data.requests) ? data.requests : [];
};

export const getMyRequests = async () => {
    const data = await apiRequest("/requests/my");
    return Array.isArray(data.requests) ? data.requests : [];
};

export const getPendingApprovals = async () => {
    const data = await apiRequest("/requests/pending-approvals");
    return Array.isArray(data.requests) ? data.requests : [];
};

export const createRequest = async (request) => {
    return await apiRequest("/requests", {
        method: "POST",
        body: JSON.stringify(request),
    });
};

export const approveRequest = async (id) => {
    return await apiRequest(`/requests/${id}/approve`, {
        method: "PATCH",
    });
};

export const rejectRequest = async (id) => {
    return await apiRequest(`/requests/${id}/reject`, {
        method: "PATCH",
    });
};

export const assignRequest = async (id, assignedTo) => {
    return await apiRequest(`/requests/${id}/assign`, {
        method: "PATCH",
        body: JSON.stringify({ assignedTo }),
    });
};

export const updateRequestStatus = async (id, status) => {
    return await apiRequest(`/requests/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
    });
};
