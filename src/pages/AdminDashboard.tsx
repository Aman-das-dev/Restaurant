import type { SVGProps } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Clock, ChefHat, IndianRupee, UtensilsCrossed } from "lucide-react";
import { fetchDashboardStats } from "@/lib/api";

function ClipboardIcon(props: SVGProps<SVGSVGElement>) {
  return <UtensilsCrossed {...props} />;
}

const AdminDashboard = () => {
  const { data } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: fetchDashboardStats,
  });

  const stats = [
    { label: "Total Orders", value: String(data?.total ?? 0), icon: ClipboardIcon, color: "text-primary" },
    { label: "Pending", value: String(data?.pending ?? 0), icon: Clock, color: "text-yellow-400" },
    { label: "Preparing", value: String(data?.preparing ?? 0), icon: ChefHat, color: "text-blue-400" },
    { label: "Revenue Today", value: `Rs ${data?.revenue ?? 0}`, icon: IndianRupee, color: "text-green-400" },
  ];

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="font-display text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Overview of your restaurant</p>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="rounded-lg border border-border bg-card p-5"
            >
              <div className="flex items-center gap-3 mb-2">
                <Icon className={`h-5 w-5 ${stat.color}`} />
                <p className="text-muted-foreground text-sm">{stat.label}</p>
              </div>
              <p className={`text-2xl font-display font-bold ${stat.color}`}>{stat.value}</p>
            </motion.div>
          );
        })}
      </div>

      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="font-display text-lg font-semibold mb-2">Quick Actions</h2>
        <p className="text-muted-foreground text-sm">Use the sidebar to manage orders and menu items.</p>
      </div>
    </div>
  );
};

export default AdminDashboard;
