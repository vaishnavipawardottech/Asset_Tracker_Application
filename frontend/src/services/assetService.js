import { apiRequest } from "./api";
import { getCurrentUser } from "./authService";

export const getAssets = async () => {
    const user = getCurrentUser();
    const canViewAll = user?.permissions?.includes("asset.view_all");
    const endpoint = canViewAll ? "/assets" : "/assets/my";
    const data = await apiRequest(endpoint);

    return Array.isArray(data)
        ? data
        : data.assets || [];
};

export const getMyAssets = async () => {
    const data = await apiRequest("/assets/my");
    return Array.isArray(data) ? data : data.assets || [];
};

export const createAsset = async (asset) => {
    return await apiRequest("/assets", {
        method: "POST",
        body: JSON.stringify(asset)
    });
};

export const getAssetById = async (id) => {
    return await apiRequest(`/assets/${id}`);
};

export const updateAsset = async (id, asset) => {
    return await apiRequest(`/assets/${id}`, {
        method: "PATCH",
        body: JSON.stringify(asset)
    });
};

export const assignAsset = async (id, employeeId) => {
    return await apiRequest(`/assets/${id}/assign`, {
        method: "PATCH",
        body: JSON.stringify({ employeeId })
    });
};

export const getAssetAssignmentInfo = async (id) => {
    return await apiRequest(`/assets/${id}/assignment`);
};

export const retireAsset = async (id) => {
    return await apiRequest(`/assets/${id}/retire`, {
        method: "PATCH"
    });
};

export const markAssetLost = async (id) => {
    return await apiRequest(`/assets/${id}/lost`, {
        method: "PATCH"
    });
};

export const deleteAsset = async (id) => {
    return await apiRequest(`/assets/${id}`, {
        method: "DELETE"
    });
};