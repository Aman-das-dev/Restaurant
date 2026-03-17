import dish1 from "@/assets/dish-1.jpg";
import dish2 from "@/assets/dish-2.jpg";
import dish3 from "@/assets/dish-3.jpg";
import dish4 from "@/assets/dish-4.jpg";
import dish5 from "@/assets/dish-5.jpg";
import dish6 from "@/assets/dish-6.jpg";

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: "starters" | "mains" | "biryani" | "desserts";
  isVeg: boolean;
};

export const menuItems: MenuItem[] = [
  {
    id: "1",
    name: "Crispy Samosa",
    description: "Golden fried pastry filled with spiced potatoes and peas, served with tamarind chutney",
    price: 120,
    image: dish4,
    category: "starters",
    isVeg: true,
  },
  {
    id: "2",
    name: "Paneer Tikka",
    description: "Marinated cottage cheese skewers grilled with bell peppers and onions in tandoor",
    price: 280,
    image: dish5,
    category: "starters",
    isVeg: true,
  },
  {
    id: "3",
    name: "Tandoori Chicken",
    description: "Succulent chicken pieces marinated in yogurt and spices, roasted in clay oven",
    price: 350,
    image: dish2,
    category: "starters",
    isVeg: false,
  },
  {
    id: "4",
    name: "Butter Chicken",
    description: "Tender chicken in a rich, creamy tomato-butter sauce with aromatic spices",
    price: 380,
    image: dish1,
    category: "mains",
    isVeg: false,
  },
  {
    id: "5",
    name: "Paneer Butter Masala",
    description: "Soft paneer cubes in velvety tomato gravy with cream and kasuri methi",
    price: 320,
    image: dish1,
    category: "mains",
    isVeg: true,
  },
  {
    id: "6",
    name: "Hyderabadi Biryani",
    description: "Fragrant basmati rice layered with spiced meat, saffron and caramelized onions",
    price: 420,
    image: dish3,
    category: "biryani",
    isVeg: false,
  },
  {
    id: "7",
    name: "Veg Dum Biryani",
    description: "Aromatic rice cooked with seasonal vegetables, whole spices and fresh herbs",
    price: 340,
    image: dish3,
    category: "biryani",
    isVeg: true,
  },
  {
    id: "8",
    name: "Gulab Jamun",
    description: "Deep-fried milk dumplings soaked in rose-flavored sugar syrup",
    price: 150,
    image: dish6,
    category: "desserts",
    isVeg: true,
  },
];

const fallbackImages: Record<string, string> = {
  "1": dish4,
  "2": dish5,
  "3": dish2,
  "4": dish1,
  "5": dish1,
  "6": dish3,
  "7": dish3,
  "8": dish6,
};

export const normalizeMenuItem = (item: MenuItem): MenuItem => {
  if (item.image?.startsWith("/uploads/")) {
    return {
      ...item,
      image: import.meta.env.DEV ? `http://127.0.0.1:3001${item.image}` : item.image,
    };
  }

  if (item.image && item.image !== "/placeholder.svg") {
    return item;
  }

  return {
    ...item,
    image: fallbackImages[item.id] ?? "/placeholder.svg",
  };
};

export const categories = [
  { key: "all", label: "All" },
  { key: "starters", label: "Starters" },
  { key: "mains", label: "Main Course" },
  { key: "biryani", label: "Biryani" },
  { key: "desserts", label: "Desserts" },
] as const;
