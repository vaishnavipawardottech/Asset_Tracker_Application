import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowUpRight,
    CalendarDays,
    Info,
    Package,
    Pencil,
    Plus,
    UserRound,
    UserRoundPlus,
} from "lucide-react";

import {
    getAssets,
    markAssetLost,
    retireAsset,
} from "../services/assetService";
import { getCurrentUser } from "../services/authService";
import CustomDropdown from "../components/CustomDropdown";
import StatusBadge from "../components/StatusBadge";

const Assets = () => {
    const navigate = useNavigate();
    const user = getCurrentUser() || {};
    const permissions = Array.isArray(user.permissions) ? user.permissions : [];
    const canCreate = permissions.includes("asset.create");
    const canUpdate = permissions.includes("asset.update");
    const canAssign = permissions.includes("asset.assign");
    const canManage = canUpdate || canAssign;

    const [assets, setAssets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [updatingAssetId, setUpdatingAssetId] = useState(null);

    const fetchAssets = async () => {
        try {
            setError("");
            const assetList = await getAssets();
            setAssets(Array.isArray(assetList) ? assetList : []);
        } catch (requestError) {
            setError(requestError.message || "Failed to load assets");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const loadAssets = async () => {
            try {
                const assetList = await getAssets();
                setAssets(Array.isArray(assetList) ? assetList : []);
            } catch (requestError) {
                setError(requestError.message || "Failed to load assets");
            } finally {
                setLoading(false);
            }
        };

        loadAssets();
    }, []);

    const statusOptions = [
        ...new Set(assets.map((asset) => asset.status).filter(Boolean)),
    ];
    const canViewAll = permissions.includes("asset.view_all");
    const tableColumnCount =
        5 +
        (canViewAll ? 1 : 0) +
        (canUpdate ? 3 : 0) +
        (canAssign ? 1 : 0) +
        1;
    const filteredAssets = statusFilter === "all"
        ? assets
        : assets.filter((asset) => asset.status === statusFilter);

    const changeAssetStatus = async (asset, action) => {
        const statusLabel = action === "retire" ? "retire" : "mark as lost";
        if (!window.confirm(`Are you sure you want to ${statusLabel} "${asset.name}"?`)) {
            return;
        }

        try {
            setUpdatingAssetId(asset.id);
            setError("");
            if (action === "retire") {
                await retireAsset(asset.id);
            } else {
                await markAssetLost(asset.id);
            }
            await fetchAssets();
        } catch (requestError) {
            setError(requestError.message || `Failed to ${statusLabel} asset`);
        } finally {
            setUpdatingAssetId(null);
        }
    };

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
                <span className="rounded-full bg-blue-900/70 px-3 py-1 text-xs font-semibold text-blue-300">
                    {filteredAssets.length} {filteredAssets.length === 1 ? "Asset" : "Assets"}
                </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-max text-left text-sm">
                        <thead className="bg-slate-800 text-xs uppercase tracking-wide text-slate-400">
                            <tr>
                                <th className="whitespace-nowrap px-5 py-4">Asset</th>
                                <th className="whitespace-nowrap px-5 py-4">Type</th>
                                <th className="whitespace-nowrap px-5 py-4">Serial Number</th>
                                <th className="whitespace-nowrap px-5 py-4">Status</th>
                                {canViewAll && (
                                    <th className="whitespace-nowrap px-5 py-4">Assigned To</th>
                                )}
                                <th className="whitespace-nowrap px-5 py-4">Purchase Date</th>
                                {canUpdate && (
                                    <th className="whitespace-nowrap px-5 py-4 text-center">Edit</th>
                                )}
                                {canAssign && (
                                    <th className="whitespace-nowrap px-5 py-4 text-center">Assign</th>
                                )}
                                {canUpdate && (
                                    <>
                                        <th className="whitespace-nowrap px-5 py-4 text-center">Retire</th>
                                        <th className="whitespace-nowrap px-5 py-4 text-center">Lost</th>
                                    </>
                                )}
                                <th className="whitespace-nowrap px-5 py-4 text-center">Info</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700">
                            {filteredAssets.map((asset) => {
                                const status = asset.status?.toUpperCase();
                                const assignedEmployee = asset.employeeName || asset.employee_name;
                                const busy = updatingAssetId === asset.id;
                                const canRetire = canUpdate &&
                                    ["AVAILABLE", "UNDER_MAINTENANCE"].includes(status) &&
                                    !asset.employeeId &&
                                    !asset.employee_id;
                                const canMarkLost = canUpdate &&
                                    !["RETIRED", "LOST"].includes(status);

                                return (
                                    <tr key={asset.id} className="transition hover:bg-slate-800/70">
                                        <td className="whitespace-nowrap px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-400">
                                                    <Package size={18} />
                                                </div>
                                                <span className="font-medium text-slate-100">
                                                    {asset.name || "—"}
                                                </span>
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
                                        {canUpdate && (
                                            <td className="whitespace-nowrap px-5 py-4 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => navigate(`/assets/${asset.id}/edit`)}
                                                    className="inline-flex items-center gap-1.5 text-blue-400 transition hover:text-blue-300"
                                                >
                                                    <Pencil size={16} />
                                                    Edit
                                                </button>
                                            </td>
                                        )}
                                        {canAssign && (
                                            <td className="whitespace-nowrap px-5 py-4 text-center">
                                                {status === "AVAILABLE" ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate(`/assets/${asset.id}/assign`)}
                                                        className="inline-flex items-center gap-1.5 text-emerald-400 transition hover:text-emerald-300"
                                                    >
                                                        <UserRoundPlus size={16} />
                                                        Assign
                                                    </button>
                                                ) : (
                                                    <span className="text-slate-600">—</span>
                                                )}
                                            </td>
                                        )}
                                        {canUpdate && (
                                            <>
                                                <td className="whitespace-nowrap px-5 py-4 text-center">
                                                    {canRetire ? (
                                                        <button
                                                            type="button"
                                                            disabled={busy}
                                                            onClick={() => changeAssetStatus(asset, "retire")}
                                                            className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-white disabled:opacity-50"
                                                        >
                                                            <ArrowUpRight size={16} />
                                                            Retire
                                                        </button>
                                                    ) : (
                                                        <span className="text-slate-600">—</span>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-5 py-4 text-center">
                                                    {canMarkLost ? (
                                                        <button
                                                            type="button"
                                                            disabled={busy}
                                                            onClick={() => changeAssetStatus(asset, "lost")}
                                                            className="text-red-400 transition hover:text-red-300 disabled:opacity-50"
                                                        >
                                                            Lost
                                                        </button>
                                                    ) : (
                                                        <span className="text-slate-600">—</span>
                                                    )}
                                                </td>
                                            </>
                                        )}
                                        <td className="whitespace-nowrap px-5 py-4 text-center">
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/assets/${asset.id}/assignment`)}
                                                title="View assignment information"
                                                aria-label={`View assignment information for ${asset.name}`}
                                                className="rounded-md p-1.5 text-slate-300 transition hover:bg-slate-700 hover:text-white"
                                            >
                                                <Info size={18} />
                                            </button>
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
            {!canManage && (
                <p className="text-xs text-slate-500">
                    Select Assignment to view details for any asset you can access.
                </p>
            )}
        </div>
    );
};

export default Assets;
