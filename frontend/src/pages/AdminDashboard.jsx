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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-100">
          Super Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Overall application overview.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
        <section className="rounded-xl border border-slate-700 bg-slate-900">
          <div className="border-b border-slate-700 px-6 py-4">
            <h2 className="font-semibold text-slate-100">Recently Created Users</h2>
          </div>
          <div className="divide-y divide-slate-700">
            {recentUsers.map((user) => (
              <div key={user.id} className="flex items-center justify-between px-6 py-4">
                <div>
                  <p className="text-sm font-medium text-slate-100">{user.name}</p>
                  <p className="text-xs text-slate-400">{user.email}</p>
                </div>
                <span className="text-xs text-slate-400">{user.roles?.join(", ")}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-700 bg-slate-900">
          <div className="border-b border-slate-700 px-6 py-4">
            <h2 className="font-semibold text-slate-100">Recent Requests</h2>
          </div>
          <div className="divide-y divide-slate-700">
            {recentRequests.map((request) => (
              <div key={request.id} className="flex items-center justify-between px-6 py-4">
                <div>
                  <p className="text-sm font-medium text-slate-100">
                    {request.requestNumber || request.subject}
                  </p>
                  <p className="text-xs text-slate-400">{request.requesterName}</p>
                </div>
                <span className="text-xs text-slate-400">{request.status}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminDashboard;
