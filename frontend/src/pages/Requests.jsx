import { useEffect, useState } from "react";
import { CalendarDays, ClipboardList, UserRound } from "lucide-react";

import CustomDropdown from "../components/CustomDropdown";
import { getRequests } from "../services/requestService";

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
    const [requests, setRequests] = useState([]);
    const [statusFilter, setStatusFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadRequests = async () => {
            try {
                const requestList = await getRequests();
                setRequests(requestList);
            } catch (requestError) {
                setError(requestError.message || "Failed to load requests");
            } finally {
                setLoading(false);
            }
        };

        loadRequests();
    }, []);

    const filteredRequests = statusFilter === "all"
        ? requests
        : requests.filter(
            (request) => normalizeStatus(request.status) === statusFilter
        );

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
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-100">
                    Requests
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                    View and filter requests across your organization.
                </p>
            </div>

            {error && (
                <div className="rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300">
                    {error}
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
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700">
                            {filteredRequests.map((request) => {
                                const status = normalizeStatus(request.status);
                                const statusLabel = REQUEST_STATUSES.find(
                                    (item) => item.value === status
                                )?.label || request.status || "Unknown";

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
                                    </tr>
                                );
                            })}
                            {filteredRequests.length === 0 && (
                                <tr>
                                    <td colSpan={9} className="px-6 py-16 text-center">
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
