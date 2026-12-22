import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    CalendarDays,
    Package,
    Plus,
    UserRound,
} from "lucide-react";

import { getAssets, getMyAssets } from "../services/assetService";
import { getCurrentUser } from "../services/authService";
import CustomDropdown from "../components/CustomDropdown";
import StatusBadge from "../components/StatusBadge";

const Assets = () => {
    const navigate = useNavigate();
    const user = getCurrentUser() || {};
    const permissions = Array.isArray(user.permissions) ? user.permissions : [];
    const roles = Array.isArray(user.roles) ? user.roles : [];
    const canCreate = permissions.includes("asset.create");
    const showScopeTabs = roles.includes("MANAGER") || roles.includes("IT_ADMIN");

    const [assets, setAssets] = useState([]);
    const [assetScope, setAssetScope] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    useEffect(() => {
        let isCurrent = true;

        const loadAssets = async () => {
            try {
                setLoading(true);
                setError("");
                const assetList = showScopeTabs && assetScope === "my"
                    ? await getMyAssets()
                    : await getAssets();
                if (isCurrent) {
                    setAssets(Array.isArray(assetList) ? assetList : []);
                }
            } catch (requestError) {
                if (isCurrent) {
                    setError(requestError.message || "Failed to load assets");
                }
            } finally {
                if (isCurrent) setLoading(false);
            }
        };

        loadAssets();
        return () => {
            isCurrent = false;
        };
    }, [assetScope, showScopeTabs]);

    const statusOptions = [
        ...new Set(assets.map((asset) => asset.status).filter(Boolean)),
    ];
    const canViewAll = permissions.includes("asset.view_all");
    const tableColumnCount = 5 + (canViewAll ? 1 : 0);
    const filteredAssets = statusFilter === "all"
        ? assets
        : assets.filter((asset) => asset.status === statusFilter);

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                    <p className="text-sm font-medium text-slate-400">Loading assets...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-100">
                        {permissions.includes("asset.view_all") ? "Asset Management" : "My Assets"}
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        View asset details, assignments, and current status.
                    </p>
                </div>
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
                        ...statusOptions.map((status) => ({
                            value: status,
                            label: status.replaceAll("_", " "),
                        })),
                    ]}
                    className="w-48"
                />
                {canCreate && (
                    <button
                        type="button"
                        onClick={() => navigate("/assets/add")}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                        <Plus size={18} />
                        Add Asset
                    </button>
                )}
            </div>

            {showScopeTabs && (
                <div className="flex items-end gap-3 border-b border-slate-700" role="tablist" aria-label="Asset scope">
                    {[
                        { value: "all", label: "All assets" },
                        { value: "my", label: "My assets" },
                    ].map((tab) => (
                        <button
                            key={tab.value}
                            type="button"
                            role="tab"
                            aria-selected={assetScope === tab.value}
                            onClick={() => {
                                setError("");
                                setLoading(true);
                                setStatusFilter("all");
                                setAssetScope(tab.value);
                            }}
                            className={`relative rounded-t-lg px-4 py-2.5 text-base font-semibold transition ${
                                assetScope === tab.value
                                    ? "bg-blue-950/80 text-blue-200"
                                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                            }`}
                        >
                            {tab.label}
                            {assetScope === tab.value && (
                                <span className="absolute inset-x-0 bottom-[-1px] h-0.5 bg-blue-500" />
                            )}
                        </button>
                    ))}
                </div>
            )}

            <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-max text-left text-sm">
                        <thead className="bg-slate-800 text-sm tracking-wide text-slate-400">
                            <tr>
                                <th className="whitespace-nowrap px-5 py-4">Asset Name</th>
                                <th className="whitespace-nowrap px-5 py-4">Type</th>
                                <th className="whitespace-nowrap px-5 py-4">Serial Number</th>
                                <th className="whitespace-nowrap px-5 py-4">Status</th>
                                {canViewAll && (
                                    <th className="whitespace-nowrap px-5 py-4">Assigned To</th>
                                )}
                                <th className="whitespace-nowrap px-5 py-4">Purchase Date</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700">
                            {filteredAssets.map((asset) => {
                                const status = asset.status?.toUpperCase();
                                const assignedEmployee = asset.employeeName || asset.employee_name;

                                return (
                                    <tr key={asset.id} className="transition-colors hover:bg-slate-800/40">
                                        <td className="whitespace-nowrap px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-400">
                                                    <Package size={18} />
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => navigate(`/assets/${asset.id}`)}
                                                    aria-label={`View details for ${asset.name || "asset"}`}
                                                    className="text-left font-medium text-slate-100 transition hover:text-blue-300 hover:underline"
                                                >
                                                    {asset.name || "—"}
                                                </button>
                                            </div>
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                                            {asset.type || "—"}
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                                            {asset.serialNumber || asset.serial_number || "—"}
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4">
                                            <StatusBadge status={status} />
                                        </td>
                                        {canViewAll && (
                                            <td className="whitespace-nowrap px-5 py-4">
                                                <div className="flex items-center gap-2 text-slate-400">
                                                    <UserRound size={16} />
                                                    {assignedEmployee || "Unassigned"}
                                                </div>
                                            </td>
                                        )}
                                        <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                                            <div className="flex items-center gap-2">
                                                <CalendarDays size={16} />
                                                {asset.purchaseDate || asset.purchase_date
                                                    ? new Date(asset.purchaseDate || asset.purchase_date)
                                                        .toLocaleDateString("en-IN", {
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
                            {filteredAssets.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={tableColumnCount}
                                        className="px-6 py-16 text-center"
                                    >
                                        <div className="flex flex-col items-center gap-3">
                                            <Package size={28} className="text-slate-400" />
                                            <p className="font-medium text-slate-300">
                                                {statusFilter === "all"
                                                    ? "No assets found"
                                                    : "No assets match this status"}
                                            </p>
                                            {canCreate && statusFilter === "all" && (
                                                <p className="text-sm text-slate-400">
                                                    Use Add Asset to create the first asset.
                                                </p>
                                            )}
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

export default Assets;
