import { useEffect, useState } from "react";
import {
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    Laptop,
    Package,
    ShieldCheck,
    Users,
    Wrench,
    XCircle,
    Clock3,
} from "lucide-react";

import { getCurrentUser } from "../services/authService";
import { getRoleDashboard } from "../services/dashboardService";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";

const REQUEST_STATUS_STYLES = {
    PENDING_APPROVAL: "bg-amber-900/70 text-amber-300",
    APPROVED: "bg-blue-900/70 text-blue-300",
    REJECTED: "bg-red-900/70 text-red-300",
    IN_PROGRESS: "bg-violet-900/70 text-violet-300",
    COMPLETED: "bg-emerald-900/70 text-emerald-300",
    CANCELLED: "bg-slate-800 text-slate-300",
};

const formatStatus = (status) =>
    status?.replaceAll("_", " ").toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase()) ||
    "Unknown";

const formatDate = (date) => date
    ? new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    })
    : "—";

const Dashboard = () => {
    const user = getCurrentUser() || {};
    const roles = Array.isArray(user.roles) ? user.roles : [];
    const role = roles.includes("MANAGER")
        ? "MANAGER"
        : roles.includes("IT_ADMIN")
            ? "IT_ADMIN"
            : roles.includes("EMPLOYEE")
                ? "EMPLOYEE"
                : "";
    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isCurrent = true;

        const loadDashboard = async () => {
            try {
                const result = await getRoleDashboard(role);
                if (isCurrent) {
                    setDashboard(result);
                    setError("");
                }
            } catch (requestError) {
                if (isCurrent) {
                    setError(requestError.message || "Failed to load dashboard data");
                }
            } finally {
                if (isCurrent) setLoading(false);
            }
        };

        loadDashboard();
        return () => {
            isCurrent = false;
        };
    }, [role]);

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                    <p className="text-sm font-medium text-slate-400">Loading dashboard...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="rounded-xl border border-red-800 bg-red-950 p-5">
                <h2 className="font-semibold text-red-300">Unable to load dashboard</h2>
                <p className="mt-1 text-sm text-red-400">{error}</p>
            </div>
        );
    }

    if (role === "MANAGER") {
        const departmentSummary = dashboard?.departmentRequestSummary || [];

        return (
            <div className="space-y-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-100">
                        Manager Dashboard
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Overview of your team and department request activity.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard title="Employees Reporting to Me" value={dashboard?.totalEmployeesReporting || 0} icon={Users} color="bg-violet-100 text-violet-600" />
                    <StatCard title="Pending Approvals" value={dashboard?.pendingApprovals || 0} icon={Clock3} color="bg-amber-100 text-amber-600" />
                    <StatCard title="Approved Requests" value={dashboard?.approvedRequests || 0} icon={CheckCircle2} color="bg-emerald-100 text-emerald-600" />
                    <StatCard title="Rejected Requests" value={dashboard?.rejectedRequests || 0} icon={XCircle} color="bg-red-100 text-red-600" />
                    <StatCard title="Requests Awaiting Action" value={dashboard?.requestsAwaitingAction || 0} icon={ClipboardList} color="bg-blue-100 text-blue-600" />
                </div>

                <section className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
                    <div className="border-b border-slate-700 px-6 py-4">
                        <h2 className="font-semibold text-slate-100">Department Request Summary</h2>
                    </div>
                    <div className="divide-y divide-slate-700">
                        {departmentSummary.map((item) => (
                            <div key={item.status} className="flex items-center justify-between px-6 py-4">
                                <span className="text-sm text-slate-300">{formatStatus(item.status)}</span>
                                <span className="text-sm font-semibold text-slate-100">{item.count}</span>
                            </div>
                        ))}
                        {departmentSummary.length === 0 && (
                            <p className="px-6 py-10 text-center text-sm text-slate-400">
                                No department requests found.
                            </p>
                        )}
                    </div>
                </section>
            </div>
        );
    }

    if (role === "IT_ADMIN") {
        const assets = dashboard?.assets || {};

        return (
            <div className="space-y-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-100">
                        IT Admin Dashboard
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Overview of asset inventory and request processing.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard title="Total Assets" value={assets.total || 0} icon={Laptop} color="bg-slate-200 text-slate-700" />
                    <StatCard title="Available Assets" value={assets.available || 0} icon={Package} color="bg-emerald-100 text-emerald-600" />
                    <StatCard title="Assigned Assets" value={assets.assigned || 0} icon={Users} color="bg-indigo-100 text-indigo-600" />
                    <StatCard title="Under Maintenance" value={assets.underMaintenance || 0} icon={Wrench} color="bg-amber-100 text-amber-600" />
                    <StatCard title="Retired Assets" value={assets.retired || 0} icon={Laptop} color="bg-slate-200 text-slate-700" />
                    <StatCard title="Lost Assets" value={assets.lost || 0} icon={XCircle} color="bg-red-100 text-red-600" />
                    <StatCard title="Approved Requests Waiting" value={dashboard?.approvedRequestsWaitingForProcessing || 0} icon={Clock3} color="bg-blue-100 text-blue-600" />
                    <StatCard title="Requests In Progress" value={dashboard?.requestsInProgress || 0} icon={Wrench} color="bg-violet-100 text-violet-600" />
                    <StatCard title="Completed Requests" value={dashboard?.completedRequests || 0} icon={CheckCircle2} color="bg-emerald-100 text-emerald-600" />
                </div>
            </div>
        );
    }

    if (role === "EMPLOYEE") {
        const assets = dashboard?.assets || [];
        const recentRequests = dashboard?.recentRequests || [];

        return (
            <div className="space-y-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-100">
                        Employee Dashboard
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Overview of your assigned assets and requests.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard title="Assigned Assets" value={dashboard?.totalAssignedAssets || 0} icon={Laptop} color="bg-blue-100 text-blue-600" />
                    <StatCard title="Pending Requests" value={dashboard?.pendingRequests || 0} icon={Clock3} color="bg-amber-100 text-amber-600" />
                    <StatCard title="Approved Requests" value={dashboard?.approvedRequests || 0} icon={ShieldCheck} color="bg-emerald-100 text-emerald-600" />
                    <StatCard title="Requests In Progress" value={dashboard?.requestsInProgress || 0} icon={Wrench} color="bg-violet-100 text-violet-600" />
                    <StatCard title="Completed Requests" value={dashboard?.completedRequests || 0} icon={CheckCircle2} color="bg-cyan-100 text-cyan-600" />
                </div>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                    <section className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
                        <div className="border-b border-slate-700 px-6 py-4">
                            <h2 className="font-semibold text-slate-100">My Assets</h2>
                        </div>
                        <div className="divide-y divide-slate-700">
                            {assets.map((asset) => (
                                <div key={asset.id} className="flex items-center justify-between gap-4 px-6 py-4">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-slate-100">{asset.name}</p>
                                        <p className="mt-1 text-xs text-slate-400">
                                            {asset.type} · {asset.serialNumber || "No serial number"}
                                        </p>
                                    </div>
                                    <StatusBadge status={asset.status} />
                                </div>
                            ))}
                            {assets.length === 0 && (
                                <p className="px-6 py-10 text-center text-sm text-slate-400">
                                    No assigned assets found.
                                </p>
                            )}
                        </div>
                    </section>

                    <section className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
                        <div className="border-b border-slate-700 px-6 py-4">
                            <h2 className="font-semibold text-slate-100">Recently Submitted Requests</h2>
                        </div>
                        <div className="divide-y divide-slate-700">
                            {recentRequests.map((request) => (
                                <div key={request.id} className="flex items-center justify-between gap-4 px-6 py-4">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-slate-100">
                                            {request.requestNumber || request.subject}
                                        </p>
                                        <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                                            <CalendarDays size={13} />
                                            {formatDate(request.createdAt)}
                                        </p>
                                    </div>
                                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                                        REQUEST_STATUS_STYLES[request.status] || "bg-slate-800 text-slate-300"
                                    }`}>
                                        {formatStatus(request.status)}
                                    </span>
                                </div>
                            ))}
                            {recentRequests.length === 0 && (
                                <p className="px-6 py-10 text-center text-sm text-slate-400">
                                    No recent requests found.
                                </p>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        );
    }

    return (
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-5 text-sm text-slate-300">
            No dashboard is available for this account role.
        </div>
    );
};

export default Dashboard;
