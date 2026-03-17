import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { fetchSiteSettings, updateSiteSettings } from "@/lib/api";
import { SiteSettings } from "@/types/site";
import { toast } from "sonner";

const emptySettings: SiteSettings = {
  brandName: "",
  heroBadge: "",
  heroTitleLineOne: "",
  heroTitleHighlight: "",
  heroDescription: "",
  footerDescription: "",
  contactAddress: "",
  contactPhone: "",
  contactEmail: "",
  hoursWeekday: "",
  hoursWeekend: "",
  copyrightText: "",
};

const AdminSiteContent = () => {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["site-settings"],
    queryFn: fetchSiteSettings,
  });
  const [form, setForm] = useState<SiteSettings>(emptySettings);

  useEffect(() => {
    if (data) {
      setForm(data);
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: updateSiteSettings,
    onSuccess: (settings) => {
      queryClient.setQueryData(["site-settings"], settings);
      toast.success("Site content updated.");
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const handleChange = (key: keyof SiteSettings, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <h1 className="font-display text-3xl font-bold">Site Content</h1>
        <p className="text-muted-foreground text-sm mt-1">Edit hero, footer, and brand details shown on the site.</p>
      </motion.div>

      <div className="rounded-xl border border-border bg-card p-6 space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Brand Name</Label>
            <Input value={form.brandName} onChange={(e) => handleChange("brandName", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Hero Badge</Label>
            <Input value={form.heroBadge} onChange={(e) => handleChange("heroBadge", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Hero Title Line</Label>
            <Input value={form.heroTitleLineOne} onChange={(e) => handleChange("heroTitleLineOne", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Hero Highlight</Label>
            <Input value={form.heroTitleHighlight} onChange={(e) => handleChange("heroTitleHighlight", e.target.value)} />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Hero Description</Label>
          <Textarea rows={3} value={form.heroDescription} onChange={(e) => handleChange("heroDescription", e.target.value)} />
        </div>

        <div className="space-y-2">
          <Label>Footer Description</Label>
          <Textarea rows={3} value={form.footerDescription} onChange={(e) => handleChange("footerDescription", e.target.value)} />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Address</Label>
            <Input value={form.contactAddress} onChange={(e) => handleChange("contactAddress", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Phone</Label>
            <Input value={form.contactPhone} onChange={(e) => handleChange("contactPhone", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input value={form.contactEmail} onChange={(e) => handleChange("contactEmail", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Weekday Hours</Label>
            <Input value={form.hoursWeekday} onChange={(e) => handleChange("hoursWeekday", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Weekend Hours</Label>
            <Input value={form.hoursWeekend} onChange={(e) => handleChange("hoursWeekend", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Copyright</Label>
            <Input value={form.copyrightText} onChange={(e) => handleChange("copyrightText", e.target.value)} />
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            onClick={() => mutation.mutate(form)}
            disabled={mutation.isPending}
            className="gold-gradient text-primary-foreground border-0 hover:opacity-90"
          >
            Save Content
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AdminSiteContent;
