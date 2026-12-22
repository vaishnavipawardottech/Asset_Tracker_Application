import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserRound } from "lucide-react";

import { getMyProfile } from "../services/authService";

const formatDate = (date) => date
    ? new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    })
    : "—";

const Profile = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isCurrent = true;

        getMyProfile()
            .then((currentUser) => {
                if (!isCurrent) return;
                setUser(currentUser);
            })
            .catch((requestError) => {
                if (isCurrent) setError(requestError.message || "Failed to load profile");
            })
            .finally(() => {
                if (isCurrent) setLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    if (loading) {
        return <p className="py-20 text-center text-slate-400">Loading profile...</p>;
    }

    if (!user) {
        return (
            <div className="rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300">
                {error || "Unable to load your profile."}
            </div>
        );
    }

    const details = [
        ["Department", user.departmentName],
        ["Designation", user.designation],
        ["Reporting Manager", user.managerName],
        ["Role", user.roles?.map((role) => role.replaceAll("_", " ")).join(", ")],
        ["Account status", user.is_active === true ? "Active" : "Inactive"],
        ["Member since", formatDate(user.createdAt)],
    ];

    return (
        <div className="max-w-4xl space-y-6">
            <header>
                <h1 className="text-3xl font-bold text-slate-100">My Profile</h1>
            </header>

            {error && (
                <div
                    role="alert"
                    className="rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300"
                >
                    {error}
                </div>
            )}

            <section className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
                <div className="flex items-center gap-4 border-b border-slate-700 p-6">
                    <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-xl font-semibold text-white">
                            {(user.name || user.email || "U")[0].toUpperCase()}
                        </div>
                        <div>
                            <h2 className="text-xl font-semibold text-slate-100">{user.name}</h2>
                            <p className="text-sm text-slate-400">{user.email}</p>
                        </div>
                    </div>
                </div>

                <div className="grid gap-6 p-6 sm:grid-cols-2">
                    <Detail icon={UserRound} label="Phone" value={user.phone} />
                    {details.map(([label, value]) => (
                        <Detail key={label} label={label} value={value} />
                    ))}
                </div>

                <div className="flex flex-wrap gap-3 border-t border-slate-700 p-6">
                    <button
                        type="button"
                        onClick={() => navigate("/profile/edit")}
                        className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                        Edit Profile
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate("/profile/change-password")}
                        className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                        Change Password
                    </button>
                </div>
            </section>
        </div>
    );
};

const Detail = ({ icon: Icon, label, value }) => (
    <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
        <p className="mt-1 flex items-center gap-2 font-medium text-slate-100">
            {Icon && <Icon size={16} className="text-slate-400" />}
            {value || "—"}
        </p>
    </div>
);

export default Profile;
