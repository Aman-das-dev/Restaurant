import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, ChefHat, Clock, Package, Search, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Footer from "@/components/Footer";
import { fetchOrders } from "@/lib/api";
import { Order, OrderStatus } from "@/types/orders";
import { useSearchParams } from "react-router-dom";

const statusSteps: { key: OrderStatus; label: string; icon: typeof Clock }[] = [
  { key: "pending", label: "Order Received", icon: Package },
  { key: "preparing", label: "Preparing", icon: ChefHat },
  { key: "ready", label: "Ready for Pickup", icon: Truck },
  { key: "delivered", label: "Delivered", icon: CheckCircle2 },
];

const getStepIndex = (status: OrderStatus) =>
  statusSteps.findIndex((s) => s.key === status);

const normalizePhone = (value: string) => {
  const digits = value.replace(/\D/g, "");

  if (digits.length === 10) {
    return digits;
  }

  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }

  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }

  return "";
};

const normalizeOrderId = (value: string) => {
  const raw = value.trim().toUpperCase();

  if (/^ORD-\d+$/.test(raw)) {
    return `ORD-${raw.slice(4).padStart(3, "0")}`;
  }

  if (/^\d+$/.test(raw)) {
    return `ORD-${raw.padStart(3, "0")}`;
  }

  return "";
};

const TrackOrder = () => {
  const [searchValue, setSearchValue] = useState("");
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [searched, setSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchParams] = useSearchParams();

  const handleSearch = async (overrideValue?: string) => {
    const value = (overrideValue ?? searchValue).trim();
    const cleanedPhone = normalizePhone(value);
    const orderId = normalizeOrderId(value);
    const isPhoneLookup = cleanedPhone.length === 10;
    const isOrderLookup = orderId.length > 0;

    if (!isPhoneLookup && !isOrderLookup) {
      setOrders(null);
      setSearched(true);
      return;
    }

    setIsSearching(true);
    setSearched(true);

    try {
      const result = await fetchOrders(
        isPhoneLookup ? { phone: cleanedPhone } : { id: orderId },
      );
      const matchedOrders = result.filter((order) =>
        isPhoneLookup ? normalizePhone(order.phone) === cleanedPhone : normalizeOrderId(order.id) === orderId,
      );
      setOrders(matchedOrders.length > 0 ? matchedOrders : null);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    const orderId = searchParams.get("orderId");
    if (orderId) {
      setSearchValue(orderId);
      void handleSearch(orderId);
    }
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="container mx-auto px-6 max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 text-center"
        >
          <p className="text-primary tracking-[0.3em] uppercase text-sm mb-3">
            Track
          </p>
          <h1 className="font-display text-4xl font-bold mb-2">Order Status</h1>
          <p className="text-muted-foreground">
            Enter your phone number or order ID to track your order
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex gap-3 mb-10"
        >
          <Input
            placeholder="Enter phone number or order ID"
            value={searchValue}
            onChange={(e) => {
              setSearchValue(e.target.value);
              setOrders(null);
              setSearched(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="bg-secondary border-border text-lg h-12"
            type="text"
            maxLength={20}
          />
          <Button
            onClick={handleSearch}
            size="lg"
            disabled={isSearching}
            className="gold-gradient text-primary-foreground border-0 hover:opacity-90 px-6"
          >
            <Search className="h-5 w-5" />
          </Button>
        </motion.div>

        {searched && !orders && !isSearching && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <Package className="h-16 w-16 mx-auto text-muted-foreground/40 mb-4" />
            <h3 className="font-display text-xl font-semibold mb-2">No Orders Found</h3>
            <p className="text-muted-foreground text-sm">
              We couldn't find any orders with that phone number or order ID.
            </p>
          </motion.div>
        )}

        {orders && (
          <div className="space-y-6 pb-24">
            {orders.map((order, i) => {
              const currentStep = getStepIndex(order.status);

              return (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="glass-card rounded-xl p-6"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="font-display text-lg font-bold">{order.id}</h3>
                      <p className="text-muted-foreground text-sm">{order.time}</p>
                    </div>
                    <span className="font-display text-xl font-bold text-primary">
                      Rs {order.total}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mb-8 relative">
                    <div className="absolute top-5 left-[10%] right-[10%] h-0.5 bg-border" />
                    <div
                      className="absolute top-5 left-[10%] h-0.5 bg-primary transition-all duration-500"
                      style={{
                        width: `${(currentStep / (statusSteps.length - 1)) * 80}%`,
                      }}
                    />

                    {statusSteps.map((step, idx) => {
                      const Icon = step.icon;
                      const isActive = idx <= currentStep;
                      const isCurrent = idx === currentStep;

                      return (
                        <div
                          key={step.key}
                          className="flex flex-col items-center gap-2 relative z-10"
                        >
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                              isCurrent
                                ? "bg-primary text-primary-foreground scale-110 shadow-lg"
                                : isActive
                                ? "bg-primary/80 text-primary-foreground"
                                : "bg-secondary text-muted-foreground"
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <span
                            className={`text-xs text-center max-w-[70px] ${
                              isActive ? "text-foreground font-medium" : "text-muted-foreground"
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="bg-secondary/50 rounded-lg p-4 space-y-1">
                    {order.items.map((item, idx) => (
                      <p key={`${order.id}-${idx}`} className="text-sm text-muted-foreground">
                        {item.qty}x {item.name}
                      </p>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default TrackOrder;
