import { useEffect, useState } from "react";
import {
  Laptop,
  UserCheck,
  Wrench,
  Users,
  ShieldCheck,
  MonitorCog,
  Clock3,
  ClipboardList,
} from "lucide-react";

import { apiRequest } from "../services/api";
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

const AdminDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await apiRequest("/dashboard/admin");
        setDashboard(data);
      } catch (err) {
        setError(err.message || "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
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

  const assets = dashboard?.assets || {};
  const requests = dashboard?.requests || {};
  const recentUsers = dashboard?.recentUsers || [];
  const recentRequests = dashboard?.recentRequests || [];
  const assetStatusSummary = dashboard?.assetStatusSummary || [];
  const requestStatusSummary = dashboard?.requestStatusSummary || [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">
          Dashboard
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
        <StatCard title="Total Employees" value={dashboard?.totalEmployees || 0} icon={Users} color="bg-violet-100 text-violet-600" />
        <StatCard title="Total Managers" value={dashboard?.totalManagers || 0} icon={ShieldCheck} color="bg-blue-100 text-blue-600" />
        <StatCard title="Total IT Admins" value={dashboard?.totalITAdmins || 0} icon={MonitorCog} color="bg-cyan-100 text-cyan-600" />
        <StatCard title="Total Assets" value={assets.total || 0} icon={Laptop} color="bg-slate-200 text-slate-700" />
        <StatCard title="Available Assets" value={assets.available || 0} icon={Laptop} color="bg-emerald-100 text-emerald-600" />
        <StatCard title="Assigned Assets" value={assets.assigned || 0} icon={UserCheck} color="bg-indigo-100 text-indigo-600" />
        <StatCard title="Under Maintenance" value={assets.underMaintenance || 0} icon={Wrench} color="bg-amber-100 text-amber-600" />
        <StatCard title="Total Requests" value={requests.total || 0} icon={ClipboardList} color="bg-sky-100 text-sky-600" />
        <StatCard title="Pending Approvals" value={requests.pendingApprovals || 0} icon={Clock3} color="bg-orange-100 text-orange-600" />
        <StatCard title="Requests in Progress" value={requests.inProgress || 0} icon={Wrench} color="bg-purple-100 text-purple-600" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SummaryPanel title="Recently Created Users">
          {recentUsers.map((user) => (
            <div key={user.id} className="flex items-center justify-between px-6 py-4">
              <div>
                <p className="text-sm font-medium text-slate-100">{user.name}</p>
                <p className="text-xs text-slate-400">{user.email}</p>
              </div>
              <span className="text-xs text-slate-400">{user.roles?.join(", ")}</span>
            </div>
          ))}
          {recentUsers.length === 0 && (
            <p className="px-6 py-10 text-center text-sm text-slate-400">
              No users found.
            </p>
          )}
        </SummaryPanel>

        <SummaryPanel title="Recent Requests">
          {recentRequests.map((request) => (
            <div key={request.id} className="flex items-center justify-between gap-4 px-6 py-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-100">
                  {request.requestNumber || request.subject}
                </p>
                <p className="text-xs text-slate-400">{request.requesterName}</p>
              </div>
              <RequestStatusBadge status={request.status} />
            </div>
          ))}
          {recentRequests.length === 0 && (
            <p className="px-6 py-10 text-center text-sm text-slate-400">
              No requests found.
            </p>
          )}
        </SummaryPanel>

        <SummaryPanel title="Asset Summary">
          {assetStatusSummary.map((item) => (
            <div key={item.status} className="flex items-center justify-between px-6 py-4">
              <StatusBadge status={item.status} />
              <span className="text-sm font-semibold text-slate-100">{item.count}</span>
            </div>
          ))}
          {assetStatusSummary.length === 0 && (
            <p className="px-6 py-10 text-center text-sm text-slate-400">
              No asset statuses found.
            </p>
          )}
        </SummaryPanel>

        <SummaryPanel title="Requests Summary">
          {requestStatusSummary.map((item) => (
            <div key={item.status} className="flex items-center justify-between px-6 py-4">
              <RequestStatusBadge status={item.status} />
              <span className="text-sm font-semibold text-slate-100">{item.count}</span>
            </div>
          ))}
          {requestStatusSummary.length === 0 && (
            <p className="px-6 py-10 text-center text-sm text-slate-400">
              No request statuses found.
            </p>
          )}
        </SummaryPanel>
      </div>
    </div>
  );
};

export default AdminDashboard;

const SummaryPanel = ({ title, children }) => (
  <section className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
    <div className="border-b border-slate-700 px-6 py-4">
      <h2 className="font-semibold text-slate-100">{title}</h2>
    </div>
    <div className="divide-y divide-slate-700">{children}</div>
  </section>
);

const RequestStatusBadge = ({ status }) => (
  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
    REQUEST_STATUS_STYLES[status] || "bg-slate-800 text-slate-300"
  }`}>
    {formatStatus(status)}
  </span>
);
