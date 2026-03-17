import { useState } from "react";
import { ArrowLeft, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createPaymentOrder, verifyPayment } from "@/lib/api";
import { CartItem } from "@/contexts/CartContext";
import { toast } from "sonner";

type Props = {
  items: CartItem[];
  total: number;
  onBack: () => void;
  onPaymentStart: () => void;
  onPaymentCancel: () => void;
  onVerified: (result: {
    orderId: string;
    paymentId: string;
    customerName: string;
  }) => void;
};

type RazorpaySuccessResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
  prefill?: {
    name?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

const loadRazorpayScript = () =>
  new Promise<boolean>((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true), { once: true });
      existingScript.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const QRPayment = ({ items, total, onBack, onPaymentStart, onPaymentCancel, onVerified }: Props) => {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const orderItems = items.map((item) => ({
    name: item.name,
    qty: item.quantity,
    price: item.price,
  }));

  const handlePayNow = async () => {
    if (!customerName.trim() || !customerPhone.trim()) {
      toast.error("Please fill in your details");
      return;
    }

    setIsSubmitting(true);

    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        throw new Error("Unable to load Razorpay checkout.");
      }

      const paymentOrder = await createPaymentOrder({
        customerName,
        phone: customerPhone,
        items: orderItems,
      });

      const razorpay = new window.Razorpay({
        key: paymentOrder.keyId,
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        name: "Spice & Soul",
        description: "Order payment",
        order_id: paymentOrder.razorpayOrderId,
        prefill: {
          name: paymentOrder.customerName,
          contact: paymentOrder.customerPhone,
        },
        theme: {
          color: "#d97706",
        },
        modal: {
          ondismiss: () => {
            onPaymentCancel();
            setIsSubmitting(false);
          },
        },
        handler: async (response) => {
          try {
            const order = await verifyPayment({
              customerName,
              phone: customerPhone,
              items: orderItems,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });

            onVerified({
              orderId: order.id,
              paymentId: order.paymentId ?? response.razorpay_payment_id,
              customerName,
            });
            toast.success("Payment verified and order placed.");
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Unable to verify payment.",
            );
          } finally {
            setIsSubmitting(false);
          }
        },
      });

      onPaymentStart();
      razorpay.open();
    } catch (error) {
      setIsSubmitting(false);
      toast.error(error instanceof Error ? error.message : "Unable to start payment.");
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-4 mt-4">
      <Button variant="ghost" size="sm" onClick={onBack} className="self-start" disabled={isSubmitting}>
        <ArrowLeft className="h-4 w-4 mr-1" /> Back to Cart
      </Button>

      <h3 className="font-display text-lg font-bold">Your Details</h3>

      <div className="space-y-3">
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Name</label>
          <Input
            placeholder="Enter your name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="bg-secondary border-border"
          />
        </div>
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Phone Number</label>
          <Input
            placeholder="Enter phone number"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            className="bg-secondary border-border"
          />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-secondary/40 p-4">
        <div className="mb-3 flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-primary" />
          <p className="text-sm font-medium">Secure Razorpay checkout</p>
        </div>
        <p className="text-sm text-muted-foreground">
          We verify the payment on the server before creating your order, so only paid orders are confirmed.
        </p>
      </div>

      <div className="mt-auto">
        <div className="flex justify-between items-center mb-4 p-3 rounded-lg bg-secondary">
          <span className="text-sm">Amount to Pay</span>
          <span className="font-display font-bold text-primary">Rs {total}</span>
        </div>
        <Button
          className="w-full gold-gradient text-primary-foreground border-0 hover:opacity-90 font-semibold"
          size="lg"
          onClick={handlePayNow}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Starting Payment..." : "Pay with Razorpay"}
        </Button>
      </div>
    </div>
  );
};

export default QRPayment;
