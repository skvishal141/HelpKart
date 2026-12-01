import {
  Utensils,
  Cross,
  ShoppingBag,
  PenTool,
  Sparkles,
  Package,
  type LucideIcon,
} from "lucide-react";
import type { OrderItemResponse, OrderResponse } from "../types/order";

export type OrderCategoryKey =
  | "FOOD"
  | "PHARMACY"
  | "GROCERIES"
  | "STATIONERY"
  | "PERSONAL_CARE"
  | "OTHER";

export interface CategoryTheme {
  key: OrderCategoryKey;
  filterLabel: string;
  headerLabel: string;
  dotColor: string;
  cardBg: string;
  cardBorder: string;
  iconBg: string;
  iconColor: string;
  labelColor: string;
  qtyBg: string;
  qtyText: string;
  buttonBg: string;
  buttonHover: string;
  icon: LucideIcon;
}

export const CATEGORY_THEMES: Record<OrderCategoryKey, CategoryTheme> = {
  FOOD: {
    key: "FOOD",
    filterLabel: "Food",
    headerLabel: "FOOD & BEVERAGES",
    dotColor: "#ea580c",
    cardBg: "bg-[#FFF3EB]",
    cardBorder: "border-[#FDE0CC]",
    iconBg: "bg-[#FDE2CE]",
    iconColor: "text-[#C2410C]",
    labelColor: "text-[#C2410C]",
    qtyBg: "bg-[#FFEDD5]",
    qtyText: "text-[#C2410C]",
    buttonBg: "bg-[#C2410C]",
    buttonHover: "hover:bg-[#9A3412]",
    icon: Utensils,
  },
  PHARMACY: {
    key: "PHARMACY",
    filterLabel: "Pharmacy",
    headerLabel: "PHARMACY",
    dotColor: "#dc2626",
    cardBg: "bg-[#FFF1F2]",
    cardBorder: "border-[#FFE4E6]",
    iconBg: "bg-[#FFE4E6]",
    iconColor: "text-[#BE123C]",
    labelColor: "text-[#BE123C]",
    qtyBg: "bg-[#FFE4E6]",
    qtyText: "text-[#BE123C]",
    buttonBg: "bg-[#BE123C]",
    buttonHover: "hover:bg-[#9F1239]",
    icon: Cross,
  },
  GROCERIES: {
    key: "GROCERIES",
    filterLabel: "Groceries",
    headerLabel: "GROCERIES",
    dotColor: "#16a34a",
    cardBg: "bg-[#ECFDF5]",
    cardBorder: "border-[#D1FAE5]",
    iconBg: "bg-[#D1FAE5]",
    iconColor: "text-[#15803D]",
    labelColor: "text-[#15803D]",
    qtyBg: "bg-[#DCFCE7]",
    qtyText: "text-[#15803D]",
    buttonBg: "bg-[#15803D]",
    buttonHover: "hover:bg-[#166534]",
    icon: ShoppingBag,
  },
  STATIONERY: {
    key: "STATIONERY",
    filterLabel: "Stationery",
    headerLabel: "STATIONERY",
    dotColor: "#5a32fa",
    cardBg: "bg-[#F3EFFF]",
    cardBorder: "border-[#E4DCFF]",
    iconBg: "bg-[#E4DCFF]",
    iconColor: "text-[#5a32fa]",
    labelColor: "text-[#5a32fa]",
    qtyBg: "bg-[#EDE9FE]",
    qtyText: "text-[#5a32fa]",
    buttonBg: "bg-[#5a32fa]",
    buttonHover: "hover:bg-[#4822e0]",
    icon: PenTool,
  },
  PERSONAL_CARE: {
    key: "PERSONAL_CARE",
    filterLabel: "Personal Care",
    headerLabel: "PERSONAL CARE",
    dotColor: "#2563eb",
    cardBg: "bg-[#EFF6FF]",
    cardBorder: "border-[#DBEAFE]",
    iconBg: "bg-[#DBEAFE]",
    iconColor: "text-[#1D4ED8]",
    labelColor: "text-[#1D4ED8]",
    qtyBg: "bg-[#DBEAFE]",
    qtyText: "text-[#1D4ED8]",
    buttonBg: "bg-[#1D4ED8]",
    buttonHover: "hover:bg-[#1E40AF]",
    icon: Sparkles,
  },
  OTHER: {
    key: "OTHER",
    filterLabel: "Other",
    headerLabel: "OTHER REQUEST",
    dotColor: "#0d9488",
    cardBg: "bg-[#F0FDFA]",
    cardBorder: "border-[#CCFBF1]",
    iconBg: "bg-[#CCFBF1]",
    iconColor: "text-[#0F766E]",
    labelColor: "text-[#0F766E]",
    qtyBg: "bg-[#CCFBF1]",
    qtyText: "text-[#0F766E]",
    buttonBg: "bg-[#0F766E]",
    buttonHover: "hover:bg-[#115E59]",
    icon: Package,
  },
};

const KEYWORDS: Record<Exclude<OrderCategoryKey, "OTHER">, string[]> = {
  PHARMACY: [
    "paracetamol",
    "dolo",
    "medicine",
    "tablet",
    "capsule",
    "syrup",
    "ors",
    "band-aid",
    "bandaid",
    "bandage",
    "dettol",
    "savlon",
    "pain",
    "balm",
    "vicks",
    "inhaler",
    "pharmacy",
    "strip",
  ],
  STATIONERY: [
    "notebook",
    "pen",
    "pencil",
    "highlighter",
    "marker",
    "a4",
    "paper",
    "sheet",
    "file",
    "folder",
    "stapler",
    "eraser",
    "sharpener",
    "scale",
    "ruler",
    "printout",
    "register",
    "diary",
    "sticky",
  ],
  PERSONAL_CARE: [
    "toothpaste",
    "brush",
    "shampoo",
    "soap",
    "face wash",
    "facewash",
    "lotion",
    "moisturizer",
    "sunscreen",
    "deodorant",
    "perfume",
    "razor",
    "sanitary",
    "pad",
    "tissue",
    "cotton",
    "oil",
    "conditioner",
  ],
  GROCERIES: [
    "milk",
    "bread",
    "egg",
    "butter",
    "curd",
    "dahi",
    "paneer",
    "rice",
    "atta",
    "dal",
    "sugar",
    "salt",
    "tea",
    "coffee",
    "fruit",
    "banana",
    "apple",
    "vegetable",
    "onion",
    "potato",
    "tomato",
    "grocery",
  ],
  FOOD: [
    "maggi",
    "noodle",
    "cold drink",
    "coke",
    "pepsi",
    "sprite",
    "juice",
    "chips",
    "lays",
    "kurkure",
    "biscuit",
    "oreo",
    "chocolate",
    "burger",
    "pizza",
    "sandwich",
    "roll",
    "momos",
    "biryani",
    "samosa",
    "pastry",
    "cake",
    "ice cream",
    "water bottle",
    "snack",
    "chai",
  ],
};

export function classifyItemName(productName: string): OrderCategoryKey {
  const lower = productName.toLowerCase();
  for (const [category, words] of Object.entries(KEYWORDS) as [
    Exclude<OrderCategoryKey, "OTHER">,
    string[],
  ][]) {
    if (words.some((w) => lower.includes(w))) {
      return category;
    }
  }
  return "OTHER";
}

export function classifyOrder(order: OrderResponse): {
  primary: CategoryTheme;
  distinctCategories: OrderCategoryKey[];
  isMixed: boolean;
} {
  if (!order.items || order.items.length === 0) {
    return {
      primary: CATEGORY_THEMES.OTHER,
      distinctCategories: ["OTHER"],
      isMixed: false,
    };
  }

  const itemCats = order.items.map((item: OrderItemResponse) =>
    classifyItemName(item.productName)
  );
  const unique = Array.from(new Set(itemCats));

  // Count frequency to pick dominant category
  const counts = new Map<OrderCategoryKey, number>();
  for (const cat of itemCats) {
    counts.set(cat, (counts.get(cat) ?? 0) + 1);
  }

  let dominant: OrderCategoryKey = itemCats[0];
  let bestCount = 0;
  for (const [cat, count] of counts.entries()) {
    if (count > bestCount) {
      bestCount = count;
      dominant = cat;
    }
  }

  return {
    primary: CATEGORY_THEMES[dominant],
    distinctCategories: unique,
    isMixed: unique.length > 1,
  };
}

export function formatRelativeAge(isoDate?: string): {
  label: string;
  dotClass: string;
} {
  if (!isoDate) {
    return { label: "Just now", dotClass: "bg-emerald-500" };
  }
  const created = new Date(isoDate).getTime();
  if (Number.isNaN(created)) {
    return { label: "Just now", dotClass: "bg-emerald-500" };
  }

  const diffMins = Math.max(0, Math.floor((Date.now() - created) / 60000));
  if (diffMins < 2) {
    return { label: "Just now", dotClass: "bg-emerald-500" };
  }
  if (diffMins < 15) {
    return { label: `${diffMins} min ago`, dotClass: "bg-emerald-500" };
  }
  if (diffMins < 60) {
    return { label: `${diffMins} min ago`, dotClass: "bg-amber-500" };
  }
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) {
    return {
      label: diffHours === 1 ? "1 hour ago" : `${diffHours} hours ago`,
      dotClass: "bg-rose-500",
    };
  }
  const diffDays = Math.floor(diffHours / 24);
  return {
    label: diffDays === 1 ? "1 day ago" : `${diffDays} days ago`,
    dotClass: "bg-slate-400",
  };
}
