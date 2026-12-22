const StatCard = ({ title, value, icon: Icon, color }) => {
    return (
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-3 shadow-sm">
            <div className="flex items-center justify-between">
                <p className="text-sm leading-4 font-medium text-slate-400">
                    {title}
                </p>

                <div className={`rounded-lg p-2 ${color}`}>
                    <Icon size={18} />
                </div>
            </div>

            <h2 className="mt-2 text-2xl leading-7 font-bold text-slate-100">
                {value}
            </h2>
        </div>
    );
};

export default StatCard;