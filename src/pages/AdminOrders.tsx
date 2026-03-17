import { motion } from "framer-motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChefHat, Clock, Trash2, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { deleteOrder, fetchOrders, updateOrderStatus } from "@/lib/api";
import { OrderStatus } from "@/types/orders";
import { toast } from "sonner";

const statusConfig: Record<OrderStatus, { label: string; icon: typeof Clock; color: string }> = {
  pending: { label: "Pending", icon: Clock, color: "bg-yellow-500/20 text-yellow-400" },
  preparing: { label: "Preparing", icon: ChefHat, color: "bg-blue-500/20 text-blue-400" },
  ready: { label: "Ready", icon: Truck, color: "bg-green-500/20 text-green-400" },
  delivered: { label: "Delivered", icon: CheckCircle2, color: "bg-muted text-muted-foreground" },
};

const nextStatus: Record<OrderStatus, OrderStatus | null> = {
  pending: "preparing",
  preparing: "ready",
  ready: "delivered",
  delivered: null,
};

const AdminOrders = () => {
  const queryClient = useQueryClient();
  const { data: orders = [] } = useQuery({
    queryKey: ["orders"],
    queryFn: () => fetchOrders(),
  });

  const advanceMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      updateOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast.success("Order removed.");
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const stats = {
    total: orders.length,
    pending: orders.filter((o) => o.status === "pending").length,
    preparing: orders.filter((o) => o.status === "preparing").length,
    ready: orders.filter((o) => o.status === "ready").length,
  };

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h1 className="font-display text-3xl font-bold">Orders</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage incoming orders</p>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Total", value: stats.total, color: "text-foreground" },
          { label: "Pending", value: stats.pending, color: "text-yellow-400" },
          { label: "Preparing", value: stats.preparing, color: "text-blue-400" },
          { label: "Ready", value: stats.ready, color: "text-green-400" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-lg border border-border bg-card p-4 text-center">
            <p className={`text-2xl font-display font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-muted-foreground text-xs mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {orders.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center text-muted-foreground">
            No live orders yet.
          </div>
        ) : null}

        {orders.map((order, i) => {
          const config = statusConfig[order.status];
          const Icon = config.icon;
          const next = nextStatus[order.status];

          return (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="rounded-lg border border-border bg-card p-5"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <h3 className="font-display font-semibold">{order.id}</h3>
                    <Badge className={`${config.color} border-0`}>
                      <Icon className="h-3 w-3 mr-1" />
                      {config.label}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {order.customerName} • {order.phone} • {order.time}
                  </p>
                </div>
                <span className="font-display text-lg font-bold text-primary">Rs {order.total}</span>
              </div>

              <Separator className="mb-3" />

              <div className="flex items-end justify-between gap-4">
                <div className="space-y-1">
                  {order.items.map((item, idx) => (
                    <p key={`${order.id}-${idx}`} className="text-sm text-muted-foreground">
                      {item.qty}x {item.name} <span className="text-foreground">Rs {item.price * item.qty}</span>
                    </p>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  {next ? (
                    <Button
                      onClick={() => advanceMutation.mutate({ id: order.id, status: next })}
                      size="sm"
                      disabled={advanceMutation.isPending || deleteMutation.isPending}
                      className="gold-gradient text-primary-foreground border-0 hover:opacity-90"
                    >
                      Mark as {statusConfig[next].label}
                    </Button>
                  ) : null}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={advanceMutation.isPending || deleteMutation.isPending}
                    className="text-destructive hover:text-destructive"
                    onClick={() => deleteMutation.mutate(order.mongoId ?? order.id)}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Remove
                  </Button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default AdminOrders;
