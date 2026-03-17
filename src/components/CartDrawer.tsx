import { useState } from "react";
import { CheckCircle2, Copy, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useCart } from "@/contexts/CartContext";
import QRPayment from "./QRPayment";
import { toast } from "sonner";

type CompletedPayment = {
  orderId: string;
  paymentId: string;
  customerName: string;
};

const CartDrawer = () => {
  const navigate = useNavigate();
  const { items, updateQuantity, removeItem, total, itemCount, clearCart } = useCart();
  const [open, setOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<"cart" | "payment" | "success">("cart");
  const [completedPayment, setCompletedPayment] = useState<CompletedPayment | null>(null);
  const [preserveCheckoutState, setPreserveCheckoutState] = useState(false);
  const [isPaymentSessionActive, setIsPaymentSessionActive] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPaymentSessionActive && nextOpen) {
      return;
    }

    setOpen(nextOpen);

    if (!nextOpen && !preserveCheckoutState) {
      setCheckoutStep("cart");
      setCompletedPayment(null);
    }
  };

  const handleTrackOrder = () => {
    if (!completedPayment) {
      return;
    }

    setCheckoutStep("cart");
    setCompletedPayment(null);
    setOpen(false);
    navigate(`/track?orderId=${encodeURIComponent(completedPayment.orderId)}`);
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full gold-gradient border-0 text-primary-foreground shadow-lg hover:opacity-90"
          disabled={isPaymentSessionActive}
        >
          <ShoppingCart className="h-5 w-5" />
          {itemCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px] bg-destructive border-0 text-destructive-foreground">
              {itemCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="bg-card border-border w-full sm:max-w-md flex flex-col">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl">Your Cart</SheetTitle>
        </SheetHeader>

        {checkoutStep === "success" && completedPayment ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 mt-4">
            <CheckCircle2 className="h-16 w-16 text-green-500" />
            <h3 className="font-display text-xl font-bold">Payment Confirmed!</h3>
            <p className="text-muted-foreground text-center text-sm">
              Thank you, {completedPayment.customerName}! Your order is confirmed and being prepared.
            </p>
            <div className="w-full rounded-lg bg-secondary px-4 py-3 text-center">
              <p className="text-xs text-muted-foreground">Track your order with this ID</p>
              <p className="text-sm font-semibold text-primary">{completedPayment.orderId}</p>
            </div>
            <div className="w-full rounded-lg border border-border px-4 py-3 text-center">
              <p className="text-xs text-muted-foreground">Payment ID</p>
              <p className="text-sm font-semibold break-all">{completedPayment.paymentId}</p>
            </div>
            <div className="grid w-full gap-3">
              <Button
                type="button"
                className="gold-gradient text-primary-foreground border-0 hover:opacity-90"
                onClick={async () => {
                  await navigator.clipboard.writeText(completedPayment.paymentId);
                  toast.success("Payment ID copied.");
                }}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy Payment ID
              </Button>
              <Button type="button" variant="outline" onClick={handleTrackOrder}>
                Track Order
              </Button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-muted-foreground">Your cart is empty</p>
          </div>
        ) : checkoutStep === "payment" ? (
          <QRPayment
            items={items}
            total={total}
            onBack={() => setCheckoutStep("cart")}
            onPaymentStart={() => {
              setIsPaymentSessionActive(true);
              setPreserveCheckoutState(true);
              setOpen(false);
            }}
            onPaymentCancel={() => {
              setIsPaymentSessionActive(false);
              setPreserveCheckoutState(false);
              setCheckoutStep("payment");
              setOpen(true);
            }}
            onVerified={(result) => {
              setIsPaymentSessionActive(false);
              setPreserveCheckoutState(false);
              clearCart();
              setCompletedPayment(result);
              setCheckoutStep("success");
              setOpen(true);
            }}
          />
        ) : (
          <>
            <div className="flex-1 overflow-y-auto space-y-4 mt-4">
              {items.map((item) => (
                <div key={item.id} className="flex gap-3 items-center">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-16 h-16 rounded-md object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{item.name}</p>
                    <p className="text-primary text-sm">Rs {item.price}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="text-sm w-4 text-center">{item.quantity}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive"
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-auto pt-4">
              <Separator className="mb-4" />
              <div className="flex justify-between items-center mb-4">
                <span className="font-display text-lg">Total</span>
                <span className="font-display text-xl font-bold text-primary">
                  Rs {total}
                </span>
              </div>
              <Button
                className="w-full gold-gradient text-primary-foreground border-0 hover:opacity-90 font-semibold"
                size="lg"
                onClick={() => setCheckoutStep("payment")}
              >
                Pay with UPI
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default CartDrawer;
