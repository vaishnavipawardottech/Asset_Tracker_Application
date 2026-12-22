const StatusBadge = ({ status }) => {
    const styles = {
        AVAILABLE: "bg-emerald-900/70 text-emerald-300",
        ASSIGNED: "bg-blue-900/70 text-blue-300",
        UNDER_MAINTENANCE: "bg-amber-900/70 text-amber-300",
        RETIRED: "bg-slate-800 text-slate-300",
        LOST: "bg-red-900/70 text-red-300",
    };
    const normalizedStatus = status?.toUpperCase().replaceAll(" ", "_");
    const label = normalizedStatus?.replaceAll("_", " ");

    return (
        <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
                styles[normalizedStatus] || "bg-slate-800 text-slate-300"
            }`}
        >
            {label || "Unknown"}
        </span>
    );
};

export default StatusBadge;