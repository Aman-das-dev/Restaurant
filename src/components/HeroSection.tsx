import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/hero-restaurant.jpg";
import HeroCanvas from "@/components/HeroCanvas";
import { fetchSiteSettings } from "@/lib/api";

const HeroSection = () => {
  const { data } = useQuery({
    queryKey: ["site-settings"],
    queryFn: fetchSiteSettings,
  });

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt="Premium dining experience"
          className="w-full h-full object-cover"
        />
        <HeroCanvas />
        <div className="absolute inset-0 bg-background/70" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
      </div>

      {/* Content */}
      <div className="relative z-10 text-center max-w-3xl mx-auto px-6">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-primary font-medium tracking-[0.3em] uppercase text-sm mb-4"
        >
          {data?.heroBadge ?? "Authentic Indian Cuisine"}
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="font-display text-5xl md:text-7xl font-bold mb-6 leading-tight"
        >
          {data?.heroTitleLineOne ?? "Where Every Bite"}
          <br />
          <span className="text-gold-gradient">{data?.heroTitleHighlight ?? "Tells a Story"}</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="text-muted-foreground text-lg mb-10 max-w-xl mx-auto"
        >
          {data?.heroDescription ?? "Experience the rich flavors of India crafted with love, tradition, and the finest ingredients."}
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="flex gap-4 justify-center"
        >
          <Button asChild size="lg" className="gold-gradient text-primary-foreground font-semibold px-8 hover:opacity-90 transition-opacity border-0">
            <Link to="/menu">Explore Menu</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="border-primary text-primary hover:bg-primary hover:text-primary-foreground">
            <Link to="/menu">Order Now</Link>
          </Button>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
