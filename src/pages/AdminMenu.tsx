import { ChangeEvent, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImageIcon, Leaf, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { categories, type MenuItem } from "@/data/menuData";
import { createMenuItem, deleteMenuItem, fetchMenu, updateMenuItem } from "@/lib/api";
import { toast } from "sonner";

type MenuItemForm = Omit<MenuItem, "id">;

const emptyForm: MenuItemForm = {
  name: "",
  description: "",
  price: 0,
  category: "starters",
  isVeg: true,
  image: "",
};

const maxUploadSizeBytes = 1024 * 1024;
const maxImageDimension = 1200;
const outputImageQuality = 0.82;

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Unable to read image file."));
    reader.readAsDataURL(file);
  });

const compressImage = async (file: File) => {
  const source = await readFileAsDataUrl(file);

  return new Promise<string>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(
        1,
        maxImageDimension / Math.max(image.width, image.height),
      );
      const width = Math.max(1, Math.round(image.width * scale));
      const height = Math.max(1, Math.round(image.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Unable to process image."));
        return;
      }

      context.drawImage(image, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", outputImageQuality));
    };
    image.onerror = () => reject(new Error("Unable to process image."));
    image.src = source;
  });
};

const AdminMenu = () => {
  const queryClient = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["menu"],
    queryFn: fetchMenu,
    staleTime: 30_000,
  });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MenuItemForm>(emptyForm);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["menu"] });
  };

  const createMutation = useMutation({
    mutationFn: createMenuItem,
    onSuccess: (item) => {
      toast.success(`"${item.name}" added to the menu.`);
      invalidate();
      setDialogOpen(false);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, item }: { id: string; item: MenuItemForm }) => updateMenuItem(id, item),
    onSuccess: (item) => {
      toast.success(`"${item.name}" updated successfully.`);
      invalidate();
      setDialogOpen(false);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMenuItem,
    onSuccess: () => invalidate(),
    onError: (error: Error) => toast.error(error.message),
  });

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description,
      price: item.price,
      category: item.category,
      isVeg: item.isVeg,
      image: item.image,
    });
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim() || form.price <= 0) {
      toast.error("Please fill in name and a valid price.");
      return;
    }

    if (editingId) {
      updateMutation.mutate({ id: editingId, item: form });
      return;
    }

    createMutation.mutate({
      ...form,
      image: form.image || "/placeholder.svg",
    });
  };

  const handleDelete = (item: MenuItem) => {
    deleteMutation.mutate(item.id, {
      onSuccess: () => {
        toast.success(`"${item.name}" removed from the menu.`);
      },
    });
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > maxUploadSizeBytes) {
      toast.error("Image is too large. Please choose an image under 1 MB.");
      event.target.value = "";
      return;
    }

    try {
      const image = await compressImage(file);
      setForm((current) => ({ ...current, image }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to upload image.");
    } finally {
      event.target.value = "";
    }
  };

  const filtered = data.filter((item) => {
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchCategory = filterCategory === "all" || item.category === filterCategory;
    return matchSearch && matchCategory;
  });

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold">Menu Items</h1>
            <p className="text-muted-foreground text-sm mt-1">{data.length} items in your menu</p>
          </div>
          <Button onClick={openAdd} className="gold-gradient text-primary-foreground border-0 hover:opacity-90">
            <Plus className="h-4 w-4 mr-2" />
            Add Item
          </Button>
        </div>
      </motion.div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c.key} value={c.key}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="hidden md:grid grid-cols-[1fr_120px_120px_100px_100px] gap-4 px-6 py-3 border-b border-border bg-muted/30 text-xs font-medium text-muted-foreground uppercase tracking-wider">
          <span>Item</span>
          <span>Category</span>
          <span>Price</span>
          <span>Type</span>
          <span className="text-right">Actions</span>
        </div>

        {isLoading ? (
          <div className="px-6 py-12 text-center text-muted-foreground">Loading menu items...</div>
        ) : null}

        {!isLoading && filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-muted-foreground">No items found.</div>
        ) : null}

        {!isLoading && filtered.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-[1fr_120px_120px_100px_100px] gap-2 md:gap-4 items-center px-6 py-4 border-b border-border last:border-b-0 hover:bg-muted/20 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-md overflow-hidden bg-muted flex-shrink-0">
                <img src={item.image || "/placeholder.svg"} alt={item.name} className="h-full w-full object-cover" />
              </div>
              <div>
                <p className="font-medium text-sm">{item.name}</p>
                <p className="text-xs text-muted-foreground line-clamp-1">{item.description}</p>
              </div>
            </div>
            <div>
              <Badge variant="outline" className="text-xs capitalize">{item.category}</Badge>
            </div>
            <div className="font-display font-semibold text-sm">Rs {item.price}</div>
            <div>
              {item.isVeg ? (
                <Badge className="bg-green-500/15 text-green-400 border-0 text-xs">
                  <Leaf className="h-3 w-3 mr-1" /> Veg
                </Badge>
              ) : (
                <Badge className="bg-red-500/15 text-red-400 border-0 text-xs">Non-Veg</Badge>
              )}
            </div>
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(item)}>
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(item)}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </motion.div>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{editingId ? "Edit Item" : "Add New Item"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Dish name"
                maxLength={100}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Short description"
                rows={2}
                maxLength={300}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Price (Rs)</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.price || ""}
                  onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                  placeholder="0"
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={form.category}
                  onValueChange={(v) => setForm({ ...form, category: v as MenuItem["category"] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="starters">Starters</SelectItem>
                    <SelectItem value="mains">Main Course</SelectItem>
                    <SelectItem value="biryani">Biryani</SelectItem>
                    <SelectItem value="desserts">Desserts</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Image Upload</Label>
              <div className="space-y-3">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={() => imageInputRef.current?.click()}
                >
                  <ImageIcon className="h-4 w-4" />
                  {form.image ? "Replace image" : "Choose image"}
                </Button>
              </div>
              <div className="rounded-lg border border-dashed border-border bg-muted/20 p-3">
                <img
                  src={form.image || "/placeholder.svg"}
                  alt="Preview"
                  className="h-40 w-full rounded-md object-cover sm:h-48"
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Switch
                checked={form.isVeg}
                onCheckedChange={(v) => setForm({ ...form, isVeg: v })}
              />
              <Label>Vegetarian</Label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button
                onClick={handleSave}
                disabled={createMutation.isPending || updateMutation.isPending}
                className="gold-gradient text-primary-foreground border-0 hover:opacity-90"
              >
                {editingId ? "Save Changes" : "Add Item"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminMenu;
