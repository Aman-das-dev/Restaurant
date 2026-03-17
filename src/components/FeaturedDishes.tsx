import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { fetchMenu } from "@/lib/api";
import { menuItems } from "@/data/menuData";
import MenuCard from "./MenuCard";

const FeaturedDishes = () => {
  const { data } = useQuery({
    queryKey: ["menu"],
    queryFn: fetchMenu,
  });
  const featured = (data ?? menuItems).slice(0, 4);

  return (
    <section className="py-24 px-6">
      <div className="container mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <p className="text-primary tracking-[0.3em] uppercase text-sm mb-3">
            Chef's Selection
          </p>
          <h2 className="font-display text-4xl md:text-5xl font-bold">
            Signature Dishes
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((item, i) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
            >
              <MenuCard item={item} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedDishes;
