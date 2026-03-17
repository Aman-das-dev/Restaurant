import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { MenuItem } from "@/data/menuData";
import { toast } from "sonner";

const MenuCard = ({ item }: { item: MenuItem }) => {
  const { addItem } = useCart();
  const [isAnimating, setIsAnimating] = useState(false);

  const handleAdd = () => {
    setIsAnimating(true);
    addItem(item);
    toast.success(`${item.name} added to cart`);
    window.setTimeout(() => setIsAnimating(false), 700);
  };

  return (
    <motion.div
      animate={
        isAnimating
          ? {
              y: [0, -8, 0],
              scale: [1, 1.02, 1],
            }
          : undefined
      }
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="group glass-card rounded-lg overflow-hidden hover:border-primary/30 transition-all duration-300"
    >
      <div className="relative aspect-square overflow-hidden">
        <img
          src={item.image}
          alt={item.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <motion.div
          aria-hidden="true"
          animate={
            isAnimating
              ? {
                  opacity: [0, 0.85, 0],
                  scale: [0.7, 1.15, 1.35],
                }
              : undefined
          }
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="absolute inset-0 bg-gradient-to-tr from-primary/20 via-primary/10 to-transparent"
        />
        <div className="absolute top-3 left-3">
          <span
            className={`inline-block w-3 h-3 rounded-full border ${
              item.isVeg
                ? "border-green-500 bg-green-500"
                : "border-red-500 bg-red-500"
            }`}
          />
        </div>
        <AnimatePresence>
          {isAnimating ? (
            <motion.div
              key="added-badge"
              initial={{ opacity: 0, scale: 0.7, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: -12 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="absolute right-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow-lg"
            >
              <span className="flex items-center gap-1">
                <Check className="h-3.5 w-3.5" />
                Added
              </span>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-display text-lg font-semibold">{item.name}</h3>
          <span className="text-primary font-semibold whitespace-nowrap">
            ₹{item.price}
          </span>
        </div>
        <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
          {item.description}
        </p>
        <motion.div
          animate={
            isAnimating
              ? {
                  scale: [1, 0.96, 1.03, 1],
                }
              : undefined
          }
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
        <Button
          onClick={handleAdd}
          size="sm"
          className="w-full gold-gradient text-primary-foreground border-0 hover:opacity-90"
        >
          <motion.span
            animate={isAnimating ? { rotate: [0, -12, 12, 0] } : undefined}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="mr-1 inline-flex"
          >
            {isAnimating ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </motion.span>
          {isAnimating ? "Added to Cart" : "Add to Cart"}
        </Button>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default MenuCard;
