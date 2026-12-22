import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { getMyProfile, updateMyProfile } from "../services/authService";
import RequiredMark from "../components/RequiredMark";

const inputClass = "mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-4 py-3 text-base text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-900";

const ProfileEdit = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState({ name: "", email: "", phone: "" });
    const [loading, setLoading] = useState(true);
    const [profileLoaded, setProfileLoaded] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let isCurrent = true;

        getMyProfile()
            .then((user) => {
                if (!isCurrent) return;
                setProfile({
                    name: user.name || "",
                    email: user.email || "",
                    phone: user.phone || "",
                });
                setProfileLoaded(true);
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

    const saveProfile = async (event) => {
        event.preventDefault();
        setError("");
        setSaving(true);

        try {
            await updateMyProfile({
                name: profile.name.trim(),
                email: profile.email.trim(),
                phone: profile.phone.trim() || null,
            });
            navigate("/profile", { replace: true });
        } catch (requestError) {
            setError(requestError.message || "Failed to update profile");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <p className="py-20 text-center text-slate-400">Loading profile...</p>;
    }

    if (!profileLoaded) {
        return (
            <div className="max-w-4xl space-y-4">
                <div role="alert" className="rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300">
                    {error || "Unable to load your profile."}
                </div>
                <button
                    type="button"
                    onClick={() => navigate("/profile")}
                    className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
                >
                    <ArrowLeft size={18} />
                    Back to Profile
                </button>
            </div>
        );
    }

    return (
        <div className="max-w-3xl space-y-6">
            <header>
                <h1 className="text-3xl font-bold text-slate-100">Edit Profile</h1>
                <p className="mt-1 text-sm text-slate-400">Update your contact information.</p>
            </header>

            {error && (
                <div role="alert" className="rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300">
                    {error}
                </div>
            )}

            <form onSubmit={saveProfile} className="space-y-5 rounded-xl border border-slate-700 bg-slate-900 p-6">
                <label className="block text-sm font-medium text-slate-300">
                    Full name <RequiredMark />
                    <input
                        className={inputClass}
                        value={profile.name}
                        onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
                        maxLength={150}
                        required
                        autoComplete="name"
                    />
                </label>
                <label className="block text-sm font-medium text-slate-300">
                    Email address <RequiredMark />
                    <input
                        type="email"
                        className={inputClass}
                        value={profile.email}
                        onChange={(event) => setProfile((current) => ({ ...current, email: event.target.value }))}
                        maxLength={255}
                        required
                        autoComplete="email"
                    />
                </label>
                <label className="block text-sm font-medium text-slate-300">
                    Phone
                    <input
                        type="tel"
                        className={inputClass}
                        value={profile.phone}
                        onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))}
                        maxLength={20}
                        autoComplete="tel"
                    />
                </label>
                <div className="flex flex-wrap gap-3 pt-2">
                    <button
                        type="button"
                        onClick={() => navigate("/profile")}
                        className="rounded-lg border border-slate-600 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {saving ? "Updating..." : "Update Profile"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ProfileEdit;
