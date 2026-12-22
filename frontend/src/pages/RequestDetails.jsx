import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { getCurrentUser } from "../services/authService";
import RequiredMark from "../components/RequiredMark";
import {
    approveRequest,
    addRequestComment,
    assignRequest,
    cancelRequest,
    getAssignableAssets,
    getRequestComments,
    getRequestHandlers,
    getRequestHistory,
    getPendingApprovals,
    getRequestById,
    issueRequestAsset,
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
const formatStatus = (status) => REQUEST_STATUSES.find(
    (item) => item.value === normalizeStatus(status)
)?.label || status?.replaceAll("_", " ") || "Unknown";

const formatDate = (date) => date
    ? new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    })
    : "—";

const Detail = ({ label, value }) => (
    <div className="space-y-1">
        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
        <dd className="break-words text-sm font-medium leading-5 text-slate-100">{value || "—"}</dd>
    </div>
);

const RequestDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const user = getCurrentUser() || {};
    const roles = Array.isArray(user.roles) ? user.roles : [];
    const permissions = Array.isArray(user.permissions) ? user.permissions : [];
    const userId = Number(user.id ?? user.userId);
    const isSuperAdmin = roles.includes("SUPER_ADMIN");
    const canApprove = (roles.includes("MANAGER") || isSuperAdmin) &&
        permissions.includes("request.approve") &&
        permissions.includes("request.reject");
    const canAssign = permissions.includes("request.assign") && userId > 0;
    const canResolve = permissions.includes("request.resolve");
    const canComment = permissions.includes("request.comment");

    const [requestData, setRequestData] = useState({
        id: null,
        request: null,
        isPendingApproval: false,
        comments: [],
        history: [],
        handlers: [],
        availableAssets: [],
        error: "",
    });
    const [activeAction, setActiveAction] = useState("");
    const [decisionComment, setDecisionComment] = useState("");
    const [comment, setComment] = useState("");
    const [cancelReason, setCancelReason] = useState("");
    const [selectedHandler, setSelectedHandler] = useState("");
    const [selectedAsset, setSelectedAsset] = useState("");

    const loadRequest = useCallback(async () => {
        const request = await getRequestById(id);
        const [pendingApprovals, comments, history, handlers, availableAssets] = await Promise.all([
            canApprove ? getPendingApprovals() : Promise.resolve([]),
            getRequestComments(id),
            getRequestHistory(id),
            canAssign && request.status === "APPROVED"
                ? getRequestHandlers()
                : Promise.resolve([]),
            request.status === "IN_PROGRESS" &&
                request.requestType === "ASSET_REQUEST" &&
                (Number(request.assignedTo) === userId ||
                    (isSuperAdmin && canResolve))
                ? getAssignableAssets(id)
                : Promise.resolve([]),
        ]);
        return {
            request,
            isPendingApproval: pendingApprovals.some(
                (item) => Number(item.id) === Number(id)
            ),
            comments,
            history,
            handlers,
            availableAssets,
        };
    }, [canApprove, canAssign, canResolve, id, isSuperAdmin, userId]);

    useEffect(() => {
        let isCurrent = true;

        const load = async () => {
            try {
                const data = await loadRequest();
                if (!isCurrent) return;
                setRequestData({
                    id,
                    request: data.request,
                    isPendingApproval: data.isPendingApproval,
                    comments: data.comments,
                    history: data.history,
                    handlers: data.handlers,
                    availableAssets: data.availableAssets,
                    error: "",
                });
            } catch (requestError) {
                if (isCurrent) {
                    setRequestData({
                        id,
                        request: null,
                        isPendingApproval: false,
                        comments: [],
                        history: [],
                        handlers: [],
                        availableAssets: [],
                        error: requestError.message || "Failed to load request",
                    });
                }
            }
        };

        load();
        return () => {
            isCurrent = false;
        };
    }, [id, loadRequest]);

    const handleAction = async (action) => {
        setActiveAction(action);
        setRequestData((current) => ({ ...current, error: "" }));

        try {
            if (action === "approve") {
                await approveRequest(id, decisionComment);
            } else if (action === "reject") {
                await rejectRequest(id, decisionComment);
            } else if (action === "assign") {
                await assignRequest(id, Number(selectedHandler));
            } else if (action === "issue") {
                await issueRequestAsset(id, Number(selectedAsset));
            } else if (action === "cancel") {
                await cancelRequest(id, cancelReason.trim());
            } else {
                await updateRequestStatus(id, "COMPLETED");
            }
            const data = await loadRequest();
            setRequestData({
                id,
                request: data.request,
                isPendingApproval: data.isPendingApproval,
                comments: data.comments,
                history: data.history,
                handlers: data.handlers,
                availableAssets: data.availableAssets,
                error: "",
            });
            setDecisionComment("");
            setCancelReason("");
            setSelectedHandler("");
            setSelectedAsset("");
        } catch (requestError) {
            setRequestData((current) => ({
                ...current,
                error: requestError.message || "Failed to update request",
            }));
        } finally {
            setActiveAction("");
        }
    };

    const handleAddComment = async (event) => {
        event.preventDefault();
        if (!comment.trim()) return;

        setActiveAction("comment");
        setRequestData((current) => ({ ...current, error: "" }));
        try {
            await addRequestComment(id, comment.trim());
            setComment("");
            const data = await loadRequest();
            setRequestData({
                id,
                request: data.request,
                isPendingApproval: data.isPendingApproval,
                comments: data.comments,
                history: data.history,
                handlers: data.handlers,
                availableAssets: data.availableAssets,
                error: "",
            });
        } catch (requestError) {
            setRequestData((current) => ({
                ...current,
                error: requestError.message || "Failed to add comment",
            }));
        } finally {
            setActiveAction("");
        }
    };

    if (requestData.id !== id) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <p className="text-sm font-medium text-slate-400">Loading request...</p>
            </div>
        );
    }

    const request = requestData.request;
    if (!request) {
        return (
            <div className="space-y-5">
                <button
                    type="button"
                    onClick={() => navigate("/requests")}
                    className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
                >
                    <ArrowLeft size={18} />
                    Back to Requests
                </button>
                <div className="rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300">
                    {requestData.error || "Request not found"}
                </div>
            </div>
        );
    }

    const status = normalizeStatus(request.status);
    const statusLabel = REQUEST_STATUSES.find((item) => item.value === status)?.label ||
        request.status || "Unknown";
    const canProcess = status === "IN_PROGRESS" &&
        (Number(request.assignedTo) === userId ||
            (isSuperAdmin && canResolve));
    const canPostComment = canComment || canProcess;
    const canTakeAction = (
        (canApprove && status === "PENDING_APPROVAL" && requestData.isPendingApproval) ||
        (canAssign && status === "APPROVED") ||
        canProcess
    );

    return (
        <div className="space-y-6">
            <button
                type="button"
                onClick={() => navigate("/requests")}
                className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
            >
                <ArrowLeft size={18} />
                Back to Requests
            </button>

            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-100">
                        {request.subject || "Request details"}
                    </h1>
                </div>
                <span className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                    STATUS_STYLES[status] || "bg-slate-800 text-slate-300"
                }`}>
                    {statusLabel}
                </span>
            </div>

            {requestData.error && (
                <div className="rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300">
                    {requestData.error}
                </div>
            )}

            <section className={`flex flex-col rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-sm ${
                canTakeAction ? "min-h-[520px]" : ""
            }`}>
                <h2 className="text-lg font-semibold text-slate-100">Request information</h2>
                <div className="mt-8 grid grid-cols-1 gap-10 sm:grid-cols-3">
                    <dl className="flex flex-col gap-8">
                        <Detail label="Request number" value={request.requestNumber} />
                        <Detail label="Requested asset" value={request.requestedAssetType} />
                        <Detail label="Requested for" value={request.requestedForName} />
                        <Detail label="Created at" value={formatDate(request.createdAt)} />
                    </dl>
                    <dl className="flex flex-col gap-8">
                        <Detail
                            label="Type"
                            value={request.requestType?.replaceAll("_", " ")}
                        />
                        <Detail label="Asset ID" value={request.assetId} />
                        <Detail label="Department" value={request.departmentName} />
                        <Detail label="Last updated" value={formatDate(request.updatedAt)} />
                    </dl>
                    <dl className="flex flex-col gap-8">
                        <Detail label="Priority" value={request.priority} />
                        <Detail label="Requested by" value={request.requesterName} />
                        <Detail label="Assigned to" value={request.assigneeName || "Unassigned"} />
                        <Detail label="Closed at" value={formatDate(request.closedAt)} />
                    </dl>
                </div>

                <div className="mt-8 py-6">
                    <h3 className="text-sm font-semibold text-slate-300">Description</h3>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-400">
                        {request.description || "No description provided."}
                    </p>
                </div>

                {canApprove && status === "PENDING_APPROVAL" &&
                    requestData.isPendingApproval && (
                    <div className="mt-2">
                        <label
                            htmlFor="decision-comment"
                            className="mb-2 block text-sm font-semibold text-slate-300"
                        >
                            Approval or rejection comment (optional)
                        </label>
                        <textarea
                            id="decision-comment"
                            value={decisionComment}
                            onChange={(event) => setDecisionComment(event.target.value)}
                            rows={3}
                            className="w-full rounded-lg border border-slate-600 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none focus:border-blue-500"
                            placeholder="Add a note for the requester"
                        />
                    </div>
                )}

                {canAssign && status === "APPROVED" && (
                    <div className="mt-4 max-w-xl">
                        <label
                            htmlFor="request-handler"
                            className="mb-2 block text-sm font-semibold text-slate-300"
                        >
                            Assign to IT handler
                        </label>
                        <div className="flex flex-wrap gap-3">
                            <select
                                id="request-handler"
                                value={selectedHandler}
                                onChange={(event) => setSelectedHandler(event.target.value)}
                                className="min-w-64 flex-1 rounded-lg border border-slate-600 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 outline-none focus:border-blue-500"
                            >
                                <option value="">Select an IT handler</option>
                                {requestData.handlers.map((handler) => (
                                    <option key={handler.id} value={handler.id}>
                                        {handler.name} ({handler.email})
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={() => handleAction("assign")}
                                disabled={!selectedHandler || Boolean(activeAction)}
                                className="rounded-md bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-600 disabled:opacity-50"
                            >
                                {activeAction === "assign" ? "Assigning..." : "Assign request"}
                            </button>
                        </div>
                        {requestData.handlers.length === 0 && (
                            <p className="mt-2 text-sm text-amber-300">
                                No active IT handlers are available.
                            </p>
                        )}
                    </div>
                )}

                {canProcess && request.requestType === "ASSET_REQUEST" && (
                    <div className="mt-4 max-w-xl">
                        <label
                            htmlFor="request-asset"
                            className="mb-2 block text-sm font-semibold text-slate-300"
                        >
                            Issue an available asset
                        </label>
                        <div className="flex flex-wrap gap-3">
                            <select
                                id="request-asset"
                                value={selectedAsset}
                                onChange={(event) => setSelectedAsset(event.target.value)}
                                className="min-w-64 flex-1 rounded-lg border border-slate-600 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 outline-none focus:border-blue-500"
                            >
                                <option value="">Select an available asset</option>
                                {requestData.availableAssets.map((asset) => (
                                    <option key={asset.id} value={asset.id}>
                                        {asset.name} — {asset.type} ({asset.serialNumber})
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={() => handleAction("issue")}
                                disabled={!selectedAsset || Boolean(activeAction)}
                                className="rounded-md bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-600 disabled:opacity-50"
                            >
                                {activeAction === "issue" ? "Issuing..." : "Issue asset"}
                            </button>
                        </div>
                        {requestData.availableAssets.length === 0 && (
                            <p className="mt-2 text-sm text-amber-300">
                                No available assets can be issued right now.
                            </p>
                        )}
                    </div>
                )}

                {canProcess && (
                    <div className="mt-4 max-w-xl space-y-3">
                        <label
                            htmlFor="cancel-reason"
                            className="block text-sm font-semibold text-slate-300"
                        >
                            Cancellation reason <RequiredMark />
                        </label>
                        <textarea
                            id="cancel-reason"
                            value={cancelReason}
                            onChange={(event) => setCancelReason(event.target.value)}
                            rows={3}
                            className="w-full rounded-lg border border-slate-600 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none focus:border-red-500"
                            placeholder="Explain why this request is being cancelled"
                        />
                        <button
                            type="button"
                            onClick={() => handleAction("cancel")}
                            disabled={!cancelReason.trim() || Boolean(activeAction)}
                            className="rounded-md bg-red-900/70 px-4 py-2 text-sm font-medium text-red-300 transition hover:bg-red-900 disabled:opacity-50"
                        >
                            {activeAction === "cancel" ? "Cancelling..." : "Cancel request"}
                        </button>
                    </div>
                )}

                {canTakeAction && (
                    <div className="mt-auto flex flex-wrap justify-start gap-3 pt-8">
                        {canApprove && status === "PENDING_APPROVAL" &&
                            requestData.isPendingApproval && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => handleAction("approve")}
                                    disabled={Boolean(activeAction)}
                                    className="min-w-24 rounded-md bg-emerald-900/70 px-4 py-2 text-sm font-medium text-emerald-300 transition hover:bg-emerald-900 disabled:opacity-50"
                                >
                                    {activeAction === "approve" ? "Approving..." : "Approve"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleAction("reject")}
                                    disabled={Boolean(activeAction)}
                                    className="min-w-24 rounded-md bg-red-900/70 px-4 py-2 text-sm font-medium text-red-300 transition hover:bg-red-900 disabled:opacity-50"
                                >
                                    {activeAction === "reject" ? "Rejecting..." : "Reject"}
                                </button>
                            </>
                        )}
                        {canProcess && request.requestType === "MAINTENANCE" && (
                            <button
                                type="button"
                                onClick={() => handleAction("complete")}
                                disabled={Boolean(activeAction)}
                                className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-600 disabled:opacity-50"
                            >
                                {activeAction === "complete" ? "Completing..." : "Mark complete"}
                            </button>
                        )}
                    </div>
                )}
            </section>

            <div className="space-y-6">
                <section className="rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-100">Progress and comments</h2>
                    {canPostComment && (
                        <form onSubmit={handleAddComment} className="mt-4 space-y-3">
                            <label htmlFor="request-comment" className="sr-only">
                                Add a progress update or comment
                            </label>
                            <textarea
                                id="request-comment"
                                value={comment}
                                onChange={(event) => setComment(event.target.value)}
                                rows={3}
                                className="w-full rounded-lg border border-slate-600 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none focus:border-blue-500"
                                placeholder="Add a progress update or comment"
                            />
                            <div className="flex justify-start">
                                <button
                                    type="submit"
                                    disabled={!comment.trim() || Boolean(activeAction)}
                                    className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-600 disabled:opacity-50"
                                >
                                    {activeAction === "comment" ? "Adding..." : "Add update"}
                                </button>
                            </div>
                        </form>
                    )}

                    <div className="mt-6 space-y-4">
                        {requestData.comments.map((item) => (
                            <article key={`comment-${item.id}`} className="rounded-lg border border-slate-700 bg-slate-950/60 p-4">
                                <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-400">
                                    <span className="font-semibold text-slate-300">{item.userName}</span>
                                    <time>{formatDate(item.createdAt)}</time>
                                </div>
                                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-200">
                                    {item.comment}
                                </p>
                            </article>
                        ))}
                        {requestData.comments.length === 0 && (
                            <p className="text-sm text-slate-400">No comments yet.</p>
                        )}
                    </div>
                </section>
                <section className="rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-100">History</h2>
                    <div className="mt-6 space-y-4">
                        {requestData.history.map((item) => {
                            const oldStatus = item.oldStatus
                                ? normalizeStatus(item.oldStatus)
                                : null;
                            const newStatus = normalizeStatus(item.newStatus);

                            return (
                                <article key={`history-${item.id}`} className="rounded-lg border border-slate-700 bg-slate-950/60 p-4">
                                    <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-400">
                                        <span className="font-semibold text-slate-300">{item.changedByName}</span>
                                        <time>{formatDate(item.createdAt)}</time>
                                    </div>
                                    {item.remarks && (
                                        <p className="mt-3 whitespace-pre-wrap text-sm leading-5 text-slate-100">
                                            {item.remarks}
                                        </p>
                                    )}
                                    <div className="mt-3 flex flex-wrap items-center gap-2">
                                        {oldStatus && (
                                            <>
                                                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[oldStatus] || "bg-slate-800 text-slate-300"}`}>
                                                    {formatStatus(oldStatus)}
                                                </span>
                                                <ArrowRight size={15} className="text-slate-500" aria-hidden="true" />
                                            </>
                                        )}
                                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[newStatus] || "bg-slate-800 text-slate-300"}`}>
                                            {formatStatus(newStatus)}
                                        </span>
                                    </div>
                                </article>
                            );
                        })}
                        {requestData.history.length === 0 && (
                            <p className="text-sm text-slate-400">No history yet.</p>
                        )}
                    </div>
                </section>
            </div>

        </div>
    );
};

export default RequestDetails;
