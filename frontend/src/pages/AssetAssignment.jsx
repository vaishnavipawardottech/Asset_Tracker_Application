import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Package, UserRound } from "lucide-react";

import StatusBadge from "../components/StatusBadge";
import { getAssetAssignmentInfo } from "../services/assetService";

const Detail = ({ label, value }) => (
    <div>
        <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
        <dd className="mt-1 text-sm text-slate-200">{value || "—"}</dd>
    </div>
);

const AssetAssignment = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadAssignment = async () => {
            try {
                const response = await getAssetAssignmentInfo(id);
                setData(response);
            } catch (requestError) {
                setError(requestError.message || "Failed to load assignment information");
            } finally {
                setLoading(false);
            }
        };

        loadAssignment();
    }, [id]);

    if (loading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
                Loading assignment information...
            </div>
        );
    }

    return (
        <div className="max-w-3xl space-y-6">
            <button
                type="button"
                onClick={() => navigate("/assets")}
                className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
            >
                <ArrowLeft size={18} />
                Back to Assets
            </button>

            <div>
                <h1 className="text-3xl font-bold text-slate-100">Assignment Information</h1>
                <p className="mt-1 text-sm text-slate-400">
                    Current assignment details for this asset.
                </p>
            </div>

            {error && (
                <div className="rounded-lg border border-red-800 bg-red-950 p-3 text-sm text-red-300">
                    {error}
                </div>
            )}

            {data && (
                <>
                    <section className="rounded-xl border border-slate-700 bg-slate-900 p-6">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-800 text-slate-300">
                                    <Package size={21} />
                                </div>
                                <div>
                                    <h2 className="font-semibold text-slate-100">{data.asset.name}</h2>
                                    <p className="mt-1 text-sm text-slate-400">
                                        {data.asset.type} · {data.asset.serialNumber}
                                    </p>
                                </div>
                            </div>
                            <StatusBadge status={data.asset.status} />
                        </div>
                        <dl className="mt-6 grid gap-5 border-t border-slate-700 pt-5 sm:grid-cols-2">
                            <Detail
                                label="Purchase Date"
                                value={data.asset.purchaseDate
                                    ? new Date(data.asset.purchaseDate).toLocaleDateString("en-IN")
                                    : "—"}
                            />
                            <Detail label="Asset ID" value={data.asset.id} />
                        </dl>
                    </section>

                    <section className="rounded-xl border border-slate-700 bg-slate-900 p-6">
                        <div className="flex items-center gap-2">
                            <UserRound size={19} className="text-blue-400" />
                            <h2 className="text-lg font-semibold text-slate-100">
                                Current Assignment
                            </h2>
                        </div>
                        {data.assignment ? (
                            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                                <Detail label="Employee" value={data.assignment.name} />
                                <Detail label="Email" value={data.assignment.email} />
                                <Detail label="Phone" value={data.assignment.phone} />
                                <Detail label="Designation" value={data.assignment.designation} />
                                <Detail label="Department" value={data.assignment.department} />
                                <Detail label="Manager" value={data.assignment.manager} />
                            </dl>
                        ) : (
                            <div className="mt-5 rounded-lg border border-slate-700 bg-slate-950/60 p-4 text-sm text-slate-400">
                                This asset is currently unassigned.
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
};

export default AssetAssignment;
