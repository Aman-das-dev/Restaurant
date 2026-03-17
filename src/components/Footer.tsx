import { UtensilsCrossed, MapPin, Phone, Mail } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchSiteSettings } from "@/lib/api";

const Footer = () => {
  const { data } = useQuery({
    queryKey: ["site-settings"],
    queryFn: fetchSiteSettings,
  });

  return (
    <footer className="border-t border-border py-16 px-6">
      <div className="container mx-auto grid grid-cols-1 md:grid-cols-3 gap-12">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <UtensilsCrossed className="h-5 w-5 text-primary" />
            <span className="font-display text-lg font-bold text-gold-gradient">{data?.brandName ?? "Spice & Soul"}</span>
          </div>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {data?.footerDescription ?? "Crafting authentic Indian flavors with passion and tradition since 2020."}
          </p>
        </div>
        <div>
          <h4 className="font-display font-semibold mb-4">Contact</h4>
          <div className="space-y-2 text-muted-foreground text-sm">
            <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> {data?.contactAddress ?? "123 Food Street, Mumbai"}</p>
            <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-primary" /> {data?.contactPhone ?? "+91 98765 43210"}</p>
            <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-primary" /> {data?.contactEmail ?? "hello@spiceandsoul.com"}</p>
          </div>
        </div>
        <div>
          <h4 className="font-display font-semibold mb-4">Hours</h4>
          <div className="space-y-1 text-muted-foreground text-sm">
            <p>{data?.hoursWeekday ?? "Mon - Fri: 11:00 AM - 11:00 PM"}</p>
            <p>{data?.hoursWeekend ?? "Sat - Sun: 10:00 AM - 12:00 AM"}</p>
          </div>
        </div>
      </div>
      <div className="container mx-auto mt-12 pt-6 border-t border-border text-center text-muted-foreground text-xs">
        {data?.copyrightText ?? "© 2025 Spice & Soul. All rights reserved."}
      </div>
    </footer>
  );
};

export default Footer;
