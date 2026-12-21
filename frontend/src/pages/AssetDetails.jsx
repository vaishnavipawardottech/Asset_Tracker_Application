import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, Pencil, UserRoundPlus } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import StatusBadge from "../components/StatusBadge";
import { getCurrentUser } from "../services/authService";
import {
    getAssetAssignmentInfo,
    getAssetById,
    markAssetLost,
    retireAsset,
} from "../services/assetService";

const formatDate = (date) => date
    ? new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    })
    : "—";

const Detail = ({ label, value }) => (
    <div>
        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
        <dd className="mt-1 break-words text-sm text-slate-200">{value || "—"}</dd>
    </div>
);

const AssetDetails = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const user = getCurrentUser() || {};
    const permissions = Array.isArray(user.permissions) ? user.permissions : [];
    const canUpdate = permissions.includes("asset.update");
    const canAssign = permissions.includes("asset.assign");

    const [data, setData] = useState({
        id: null,
        asset: null,
        assignment: null,
        error: "",
    });
    const [activeAction, setActiveAction] = useState("");

    const loadAsset = useCallback(async () => {
        const [assetResponse, assignmentResponse] = await Promise.all([
            getAssetById(id),
            getAssetAssignmentInfo(id),
        ]);
        return {
            asset: assetResponse.asset,
            assignment: assignmentResponse.assignment,
        };
    }, [id]);

    useEffect(() => {
        let isCurrent = true;

        const load = async () => {
            try {
                const assetData = await loadAsset();
                if (!isCurrent) return;
                setData({ id, ...assetData, error: "" });
            } catch (requestError) {
                if (isCurrent) {
                    setData({
                        id,
                        asset: null,
                        assignment: null,
                        error: requestError.message || "Failed to load asset details",
                    });
                }
            }
        };

        load();
        return () => {
            isCurrent = false;
        };
    }, [id, loadAsset]);

    const changeAssetStatus = async (action) => {
        const statusLabel = action === "retire" ? "retire" : "mark as lost";
        if (!window.confirm(`Are you sure you want to ${statusLabel} "${data.asset.name}"?`)) {
            return;
        }

        setActiveAction(action);
        setData((current) => ({ ...current, error: "" }));
        try {
            if (action === "retire") {
                await retireAsset(id);
            } else {
                await markAssetLost(id);
            }
            const assetData = await loadAsset();
            setData({ id, ...assetData, error: "" });
        } catch (requestError) {
            setData((current) => ({
                ...current,
                error: requestError.message || `Failed to ${statusLabel} asset`,
            }));
        } finally {
            setActiveAction("");
        }
    };

    if (data.id !== id) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
                Loading asset details...
            </div>
        );
    }

    if (!data.asset) {
        return (
            <div className="space-y-5">
                <button
                    type="button"
                    onClick={() => navigate("/assets")}
                    className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
                >
                    <ArrowLeft size={18} />
                    Back to Assets
                </button>
                <div className="rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300">
                    {data.error || "Asset not found"}
                </div>
            </div>
        );
    }

    const asset = data.asset;
    const status = asset.status?.toUpperCase();
    const canRetire = canUpdate &&
        ["AVAILABLE", "UNDER_MAINTENANCE"].includes(status) &&
        !asset.employeeId;
    const canMarkLost = canUpdate && !["RETIRED", "LOST"].includes(status);
    const canTakeAction = (canAssign && status === "AVAILABLE") || canRetire || canMarkLost;

    return (
        <div className="space-y-6">
            <button
                type="button"
                onClick={() => navigate("/assets")}
                className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
            >
                <ArrowLeft size={18} />
                Back to Assets
            </button>

            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-100">
                        {asset.name || "Asset details"}
                    </h1>
                </div>
                {canUpdate && (
                    <button
                        type="button"
                        onClick={() => navigate(`/assets/${id}/edit`)}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                    >
                        <Pencil size={16} />
                        Edit
                    </button>
                )}
            </div>

            {data.error && (
                <div className="rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300">
                    {data.error}
                </div>
            )}

            <section className={`flex flex-col rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-sm ${
                canTakeAction ? "min-h-[460px]" : ""
            }`}>
                <div className="flex items-center justify-between gap-4">
                    <h2 className="text-lg font-semibold text-slate-100">Asset information</h2>
                    <StatusBadge status={asset.status} />
                </div>
                <dl className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
                    <Detail label="Asset ID" value={asset.id} />
                    <Detail label="Type" value={asset.type} />
                    <Detail label="Serial number" value={asset.serialNumber} />
                    <Detail label="Status" value={asset.status?.replaceAll("_", " ")} />
                    <Detail label="Purchase date" value={formatDate(asset.purchaseDate)} />
                    <Detail label="Assigned to" value={asset.employeeName || "Unassigned"} />
                    <Detail label="Created at" value={formatDate(asset.createdAt)} />
                    <Detail label="Last updated" value={formatDate(asset.updatedAt)} />
                </dl>

                <div className="mt-8">
                    <h3 className="text-sm font-semibold text-slate-300">Assignment information</h3>
                    {data.assignment ? (
                        <dl className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                            <Detail label="Employee" value={data.assignment.name} />
                            <Detail label="Email" value={data.assignment.email} />
                            <Detail label="Phone" value={data.assignment.phone} />
                            <Detail label="Designation" value={data.assignment.designation} />
                            <Detail label="Department" value={data.assignment.department} />
                            <Detail label="Manager" value={data.assignment.manager} />
                        </dl>
                    ) : (
                        <p className="mt-2 text-sm text-slate-400">
                            This asset is currently unassigned.
                        </p>
                    )}
                </div>

                {canTakeAction && (
                    <div className="mt-auto flex flex-wrap gap-3 pt-8">
                        {canAssign && status === "AVAILABLE" && (
                            <button
                                type="button"
                                onClick={() => navigate(`/assets/${id}/assign`)}
                                className="inline-flex items-center gap-2 rounded-md bg-emerald-900/70 px-4 py-2 text-sm font-medium text-emerald-300 transition hover:bg-emerald-900"
                            >
                                <UserRoundPlus size={16} />
                                Assign
                            </button>
                        )}
                        {canRetire && (
                            <button
                                type="button"
                                onClick={() => changeAssetStatus("retire")}
                                disabled={Boolean(activeAction)}
                                className="inline-flex items-center gap-2 rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-700 disabled:opacity-50"
                            >
                                <ArrowUpRight size={16} />
                                {activeAction === "retire" ? "Retiring..." : "Retire"}
                            </button>
                        )}
                        {canMarkLost && (
                            <button
                                type="button"
                                onClick={() => changeAssetStatus("lost")}
                                disabled={Boolean(activeAction)}
                                className="rounded-md bg-red-900/70 px-4 py-2 text-sm font-medium text-red-300 transition hover:bg-red-900 disabled:opacity-50"
                            >
                                {activeAction === "lost" ? "Marking lost..." : "Mark as lost"}
                            </button>
                        )}
                    </div>
                )}
            </section>
        </div>
    );
};

export default AssetDetails;
