import { useCallback, useEffect, useState } from "react";
import {
    CalendarDays,
    Check,
    ClipboardList,
    Plus,
    UserRound,
    X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import CustomDropdown from "../components/CustomDropdown";
import { getCurrentUser } from "../services/authService";
import {
    approveRequest,
    assignRequest,
    getMyRequests,
    getPendingApprovals,
    getRequests,
    rejectRequest,
    updateRequestStatus,
} from "../services/requestService";

const REQUEST_STATUSES = [
    { value: "PENDING_APPROVAL", label: "Pending approval" },
    { value: "APPROVED", label: "Approved" },
    { value: "REJECTED", label: "Rejected" },
    { value: "IN_PROGRESS", label: "In progress" },
    { value: "COMPLETED", label: "Completed" },
    { value: "CANCELLED", label: "Cancelled" },
];

const STATUS_STYLES = {
    PENDING_APPROVAL: "bg-amber-900/70 text-amber-300",
    APPROVED: "bg-blue-900/70 text-blue-300",
    REJECTED: "bg-red-900/70 text-red-300",
    IN_PROGRESS: "bg-violet-900/70 text-violet-300",
    COMPLETED: "bg-emerald-900/70 text-emerald-300",
    CANCELLED: "bg-slate-800 text-slate-300",
};

const normalizeStatus = (status) => status?.toUpperCase().replaceAll(" ", "_");

const Requests = () => {
    const navigate = useNavigate();
    const user = getCurrentUser() || {};
    const roles = Array.isArray(user.roles) ? user.roles : [];
    const permissions = Array.isArray(user.permissions) ? user.permissions : [];
    const userId = Number(user.id ?? user.userId);
    const isEmployee = roles.includes("EMPLOYEE");
    const isManager = roles.includes("MANAGER");
    const isITAdmin = roles.includes("IT_ADMIN");
    const isSuperAdmin = roles.includes("SUPER_ADMIN");
    const canCreate = permissions.includes("request.create");
    const canApprove = (isManager || isSuperAdmin) &&
        permissions.includes("request.approve") &&
        permissions.includes("request.reject");
    const canAssign = permissions.includes("request.assign") && userId > 0;
    const canResolve = permissions.includes("request.resolve");
    const canViewMyRequests = [
        "request.view_own",
        "request.view_department",
        "request.view_all",
    ].some((permission) => permissions.includes(permission));
    const showScopeTabs = !isEmployee &&
        (isManager || isITAdmin || isSuperAdmin) &&
        canViewMyRequests;

    const [requests, setRequests] = useState([]);
    const [pendingApprovalIds, setPendingApprovalIds] = useState([]);
    const [requestScope, setRequestScope] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeAction, setActiveAction] = useState("");

    const fetchRequestData = useCallback(async () => {
        const requestsPromise = !showScopeTabs || requestScope === "my"
            ? getMyRequests()
            : getRequests();
        const approvalsPromise = canApprove
            ? getPendingApprovals()
            : Promise.resolve([]);
        const [requestList, pendingApprovals] = await Promise.all([
            requestsPromise,
            approvalsPromise,
        ]);
        return {
            requestList,
            pendingIds: pendingApprovals.map((request) => Number(request.id)),
        };
    }, [canApprove, requestScope, showScopeTabs]);

    const loadRequests = useCallback(async (showSpinner = true) => {
        if (showSpinner) setLoading(true);

        try {
            const data = await fetchRequestData();
            setError("");
            setRequests(data.requestList);
            setPendingApprovalIds(data.pendingIds);
        } catch (requestError) {
            setError(requestError.message || "Failed to load requests");
        } finally {
            if (showSpinner) setLoading(false);
        }
    }, [fetchRequestData]);

    useEffect(() => {
        let isCurrent = true;
        const load = async () => {
            try {
                const data = await fetchRequestData();
                if (!isCurrent) return;
                setError("");
                setRequests(data.requestList);
                setPendingApprovalIds(data.pendingIds);
            } catch (requestError) {
                if (isCurrent) {
                    setError(requestError.message || "Failed to load requests");
                }
            } finally {
                if (isCurrent) setLoading(false);
            }
        };

        load();
        return () => {
            isCurrent = false;
        };
    }, [fetchRequestData]);

    const handleAction = async (request, action) => {
        const actionKey = `${request.id}:${action}`;
        setActiveAction(actionKey);
        setError("");

        try {
            if (action === "approve") {
                await approveRequest(request.id);
            } else if (action === "reject") {
                await rejectRequest(request.id);
            } else if (action === "assign") {
                await assignRequest(request.id, userId);
            } else {
                await updateRequestStatus(request.id, "COMPLETED");
            }
            await loadRequests(false);
        } catch (requestError) {
            setError(requestError.message || "Failed to update request");
        } finally {
            setActiveAction("");
        }
    };

    const pendingIds = new Set(pendingApprovalIds);
    const filteredRequests = statusFilter === "all"
        ? requests
        : requests.filter(
            (request) => normalizeStatus(request.status) === statusFilter
        );
    const hasActions = canApprove || canAssign || canResolve;

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                    <p className="text-sm font-medium text-slate-400">Loading requests...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-100">
                        Requests
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Create, review, and track asset requests.
                    </p>
                </div>
                {canCreate && (
                    <button
                        type="button"
                        onClick={() => navigate("/requests/add")}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                        <Plus size={18} />
                        Create Request
                    </button>
                )}
            </div>

            {error && (
                <div className="rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300">
                    {error}
                </div>
            )}

            {showScopeTabs && (
                <div className="flex items-end gap-3 border-b border-slate-700" role="tablist" aria-label="Request scope">
                    {[
                        { value: "all", label: "All requests" },
                        { value: "my", label: "My requests" },
                    ].map((tab) => (
                        <button
                            key={tab.value}
                            type="button"
                            role="tab"
                            aria-selected={requestScope === tab.value}
                            onClick={() => {
                                setError("");
                                setLoading(true);
                                setRequestScope(tab.value);
                            }}
                            className={`relative rounded-t-lg px-4 py-2.5 text-base font-semibold transition ${
                                requestScope === tab.value
                                    ? "bg-blue-950/80 text-blue-200"
                                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                            }`}
                        >
                            {tab.label}
                            {requestScope === tab.value && (
                                <span className="absolute inset-x-0 bottom-[-1px] h-0.5 bg-blue-500" />
                            )}
                        </button>
                    ))}
                </div>
            )}

            <div className="flex items-center justify-between gap-4">
                <CustomDropdown
                    value={statusFilter}
                    onChange={setStatusFilter}
                    options={[
                        { value: "all", label: "All statuses" },
                        ...REQUEST_STATUSES,
                    ]}
                    className="w-52"
                />
                <span className="rounded-full bg-blue-900/70 px-3 py-1 text-xs font-semibold text-blue-300">
                    {filteredRequests.length}{" "}
                    {filteredRequests.length === 1 ? "Request" : "Requests"}
                </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-max text-left text-sm">
                        <thead className="bg-slate-800 text-xs uppercase tracking-wide text-slate-400">
                            <tr>
                                <th className="whitespace-nowrap px-5 py-4">Request</th>
                                <th className="whitespace-nowrap px-5 py-4">Subject</th>
                                <th className="whitespace-nowrap px-5 py-4">Type</th>
                                <th className="whitespace-nowrap px-5 py-4">Requested By</th>
                                <th className="whitespace-nowrap px-5 py-4">Requested For</th>
                                <th className="whitespace-nowrap px-5 py-4">Status</th>
                                <th className="whitespace-nowrap px-5 py-4">Priority</th>
                                <th className="whitespace-nowrap px-5 py-4">Assigned To</th>
                                <th className="whitespace-nowrap px-5 py-4">Created</th>
                                {hasActions && (
                                    <th className="whitespace-nowrap px-5 py-4">Actions</th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700">
                            {filteredRequests.map((request) => {
                                const status = normalizeStatus(request.status);
                                const statusLabel = REQUEST_STATUSES.find(
                                    (item) => item.value === status
                                )?.label || request.status || "Unknown";
                                const canComplete = canResolve &&
                                    status === "IN_PROGRESS" &&
                                    (Number(request.assignedTo) === userId || isSuperAdmin);
                                const hasRowAction =
                                    (canApprove && status === "PENDING_APPROVAL" &&
                                        pendingIds.has(Number(request.id))) ||
                                    (canAssign && status === "APPROVED") ||
                                    canComplete;

                                return (
                                    <tr key={request.id} className="transition hover:bg-slate-800/70">
                                        <td className="whitespace-nowrap px-5 py-4 font-medium text-blue-300">
                                            {request.requestNumber || "—"}
                                        </td>
                                        <td className="max-w-xs px-5 py-4 text-slate-100">
                                            <span className="line-clamp-2">
                                                {request.subject || "—"}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                                            {request.requestType?.replaceAll("_", " ") || "—"}
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                                            <div className="flex items-center gap-2">
                                                <UserRound size={15} className="text-slate-500" />
                                                {request.requesterName || "—"}
                                            </div>
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                                            {request.requestedForName || "—"}
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4">
                                            <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                STATUS_STYLES[status] || "bg-slate-800 text-slate-300"
                                            }`}>
                                                {statusLabel}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                                            {request.priority || "—"}
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                                            {request.assigneeName || "Unassigned"}
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                                            <div className="flex items-center gap-2">
                                                <CalendarDays size={15} />
                                                {request.createdAt
                                                    ? new Date(request.createdAt).toLocaleDateString("en-IN", {
                                                        day: "2-digit",
                                                        month: "short",
                                                        year: "numeric",
                                                    })
                                                    : "—"}
                                            </div>
                                        </td>
                                        {hasActions && (
                                            <td className="whitespace-nowrap px-5 py-4">
                                                {hasRowAction ? (
                                                    <div className="flex items-center gap-2">
                                                        {canApprove && status === "PENDING_APPROVAL" &&
                                                            pendingIds.has(Number(request.id)) && (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleAction(request, "approve")}
                                                                        disabled={Boolean(activeAction)}
                                                                        className="inline-flex items-center gap-1 rounded-md bg-emerald-900/70 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-900 disabled:opacity-50"
                                                                    >
                                                                        <Check size={14} />
                                                                        Approve
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleAction(request, "reject")}
                                                                        disabled={Boolean(activeAction)}
                                                                        className="inline-flex items-center gap-1 rounded-md bg-red-900/70 px-2.5 py-1.5 text-xs font-medium text-red-300 hover:bg-red-900 disabled:opacity-50"
                                                                    >
                                                                        <X size={14} />
                                                                        Reject
                                                                    </button>
                                                                </>
                                                            )}
                                                        {canAssign && status === "APPROVED" && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleAction(request, "assign")}
                                                                disabled={Boolean(activeAction)}
                                                                className="rounded-md bg-blue-900/70 px-2.5 py-1.5 text-xs font-medium text-blue-300 hover:bg-blue-900 disabled:opacity-50"
                                                            >
                                                                {activeAction === `${request.id}:assign`
                                                                    ? "Assigning..."
                                                                    : "Assign to me"}
                                                            </button>
                                                        )}
                                                        {canComplete && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleAction(request, "complete")}
                                                                disabled={Boolean(activeAction)}
                                                                className="rounded-md bg-emerald-900/70 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-900 disabled:opacity-50"
                                                            >
                                                                {activeAction === `${request.id}:complete`
                                                                    ? "Completing..."
                                                                    : "Mark complete"}
                                                            </button>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-500">—</span>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                            {filteredRequests.length === 0 && (
                                <tr>
                                    <td colSpan={hasActions ? 10 : 9} className="px-6 py-16 text-center">
                                        <div className="flex flex-col items-center gap-3">
                                            <ClipboardList size={28} className="text-slate-400" />
                                            <p className="font-medium text-slate-300">
                                                {statusFilter === "all"
                                                    ? "No requests found"
                                                    : `No ${REQUEST_STATUSES.find((item) => item.value === statusFilter)?.label.toLowerCase()} requests`}
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    );
};

export default Requests;
