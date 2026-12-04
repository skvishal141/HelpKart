import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  FileText,
  Info,
  Lock,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Store,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createOrder } from "../api/ordersApi";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { getErrorMessage } from "../utils/errors";
import { formatInr, roundMoney } from "../utils/money";
import {
  CATEGORY_THEMES,
  classifyItemName,
  type OrderCategoryKey,
} from "../utils/orderCategory";

interface DraftItem {
  id: string;
  productName: string;
  quantity: number;
}

const PICKUP_LOCATIONS = [
  "BOI",
  "Pizza Point",
  "Shawariya",
  "Apna Super Market",
  "Milan",
  "T3",
  "Chai Chowk",
  "Shreeja Home Foods",
  "Pani Puri",
];

function getDeliveryChargeForLocation(location: string): number {
  const normalized = location.trim().toLowerCase();
  if (!normalized) return 0;
  if (normalized === "boi") return 5;
  if (
    normalized === "shreeja home foods" ||
    normalized === "shreeja homes foods"
  ) {
    return 12;
  }
  return 10;
}

const CATEGORY_GRID: Array<{
  key: OrderCategoryKey;
  gridLabel: string;
  activeRing: string;
  activeBg: string;
  badgeBg: string;
}> = [
  {
    key: "FOOD",
    gridLabel: "Food & Drinks",
    activeRing: "border-[#EA580C] ring-2 ring-[#EA580C]/15",
    activeBg: "bg-[#FFF3EB]",
    badgeBg: "bg-[#EA580C]",
  },
  {
    key: "GROCERIES",
    gridLabel: "Groceries",
    activeRing: "border-[#16A34A] ring-2 ring-[#16A34A]/15",
    activeBg: "bg-[#ECFDF5]",
    badgeBg: "bg-[#16A34A]",
  },
  {
    key: "STATIONERY",
    gridLabel: "Stationery",
    activeRing: "border-[#5a32fa] ring-2 ring-[#5a32fa]/15",
    activeBg: "bg-[#F3EFFF]",
    badgeBg: "bg-[#5a32fa]",
  },
  {
    key: "PERSONAL_CARE",
    gridLabel: "Personal Care",
    activeRing: "border-[#2563EB] ring-2 ring-[#2563EB]/15",
    activeBg: "bg-[#EFF6FF]",
    badgeBg: "bg-[#2563EB]",
  },
  {
    key: "PHARMACY",
    gridLabel: "Pharmacy",
    activeRing: "border-[#DC2626] ring-2 ring-[#DC2626]/15",
    activeBg: "bg-[#FFF1F2]",
    badgeBg: "bg-[#DC2626]",
  },
  {
    key: "OTHER",
    gridLabel: "Other",
    activeRing: "border-[#0D9488] ring-2 ring-[#0D9488]/15",
    activeBg: "bg-[#F0FDFA]",
    badgeBg: "bg-[#0D9488]",
  },
];

function createRowId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CreateRequestPage() {
  const navigate = useNavigate();
  const pickupRef = useRef<HTMLDivElement>(null);

  const [requestTitle, setRequestTitle] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [pickupDropdownOpen, setPickupDropdownOpen] = useState(false);
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<OrderCategoryKey>("FOOD");
  const [items, setItems] = useState<DraftItem[]>([
    { id: createRowId(), productName: "", quantity: 1 },
  ]);
  const [estimatedAmountInput, setEstimatedAmountInput] = useState("");
  const [instructions, setInstructions] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeTheme = CATEGORY_THEMES[selectedCategory];
  const activeGridMeta =
    CATEGORY_GRID.find((c) => c.key === selectedCategory) ?? CATEGORY_GRID[0];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (pickupRef.current && !pickupRef.current.contains(event.target as Node)) {
        setPickupDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredPickupLocations = useMemo(() => {
    const q = pickupLocation.trim().toLowerCase();
    if (!q) return PICKUP_LOCATIONS;
    return PICKUP_LOCATIONS.filter((loc) => loc.toLowerCase().includes(q));
  }, [pickupLocation]);

  const validItems = useMemo(
    () => items.filter((item) => item.productName.trim().length > 0),
    [items],
  );

  const totalUnits = useMemo(
    () => validItems.reduce((sum, item) => sum + Math.max(1, item.quantity), 0),
    [validItems],
  );

  const parsedEstimatedAmount = useMemo(() => {
    const num = Number(estimatedAmountInput);
    return Number.isFinite(num) && num > 0 ? roundMoney(num) : 0;
  }, [estimatedAmountInput]);

  const autoDeliveryCharge = useMemo(
    () => getDeliveryChargeForLocation(pickupLocation),
    [pickupLocation],
  );

  const grandTotal = roundMoney(parsedEstimatedAmount + autoDeliveryCharge);

  function handleAddItem() {
    setItems((prev) => [
      ...prev,
      { id: createRowId(), productName: "", quantity: 1 },
    ]);
  }

  function handleUpdateItemName(id: string, value: string) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, productName: value } : item)),
    );
  }

  function handleStepQuantity(id: string, delta: number) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.max(1, item.quantity + delta) }
          : item,
      ),
    );
  }

  function handleRemoveItem(id: string) {
    setItems((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    if (pickupLocation.trim().length < 2) {
      setErrorMessage("Please select or type where the runner should buy the product.");
      return;
    }

    if (deliveryLocation.trim().length < 3) {
      setErrorMessage("Please enter your delivery location (e.g., Hostel B, Room 214).");
      return;
    }

    if (validItems.length === 0) {
      setErrorMessage("Please add at least one item name.");
      return;
    }

    if (parsedEstimatedAmount <= 0) {
      setErrorMessage("Please enter an estimated item amount greater than ₹0.");
      return;
    }

    const unitPrice = Math.max(
      1,
      roundMoney(parsedEstimatedAmount / Math.max(1, totalUnits)),
    );

    const payloadItems = validItems.map((item, idx) => {
      const name =
        idx === 0 && requestTitle.trim()
          ? `${item.productName.trim()} (${requestTitle.trim()})`
          : item.productName.trim();
      return {
        productName: name,
        quantity: Math.max(1, item.quantity),
        expectedPrice: unitPrice,
      };
    });

    const baseLocation = `Buy from: ${pickupLocation.trim()} → ${deliveryLocation.trim()}`;
    const formattedLocation = instructions.trim()
      ? `${baseLocation} — Note: ${instructions.trim()}`
      : baseLocation;

    try {
      setSubmitting(true);
      const created = await createOrder({
        deliveryLocation: formattedLocation,
        items: payloadItems,
      });
      navigate(`/app/orders/${created.id}?view=consumer`);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, "Could not place your request."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/60 via-[#FAF9F7] to-slate-50 pb-28">
      {/* Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between bg-[#FAF9F7]/90 px-4 py-4 backdrop-blur-md">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-100 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5a32fa] text-white shadow-sm">
            <ShoppingCart className="h-4 w-4" />
          </div>
          <span className="text-xl font-black tracking-tight text-slate-900">
            Help<span className="text-[#5a32fa]">Kart</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate("/app/available")}
          aria-label="Notifications"
          className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-100 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#5a32fa]" />
        </button>
      </header>

      <main className="mx-auto max-w-xl px-4 pt-1">
        {/* Page Heading */}
        <div>
          <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-slate-900">
            Place a Request
          </h1>
          <p className="mt-1 text-[13.5px] font-medium text-slate-500">
            Tell us what you need, and someone nearby can get it for you.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMessage ? <ErrorBanner message={errorMessage} /> : null}

          {/* Section 1: Request Details & Category Selector */}
          <section className="rounded-[1.6rem] border border-slate-100 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-xl ${activeTheme.iconBg} ${activeTheme.iconColor}`}
              >
                <FileText className="h-4 w-4" />
              </div>
              <h2 className="text-[15px] font-extrabold text-slate-900">
                Request details
              </h2>
            </div>

            {/* Request Title */}
            <div className="mt-4">
              <label className="block text-xs font-bold text-slate-700">
                Request title
              </label>
              <input
                type="text"
                value={requestTitle}
                onChange={(e) => setRequestTitle(e.target.value)}
                placeholder="Snacks and notebooks for tonight"
                className={`mt-1.5 w-full rounded-2xl border px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none ${activeTheme.cardBg} ${activeTheme.cardBorder}`}
              />
            </div>

            {/* Buy From / Pickup Location (Searchable Scrollable Dropdown) */}
            <div className="mt-3.5" ref={pickupRef}>
              <label className="block text-xs font-bold text-slate-700">
                Buy from (Shop / Pickup location)
              </label>
              <div className="relative mt-1.5">
                <Store className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={pickupLocation}
                  onFocus={() => setPickupDropdownOpen(true)}
                  onChange={(e) => {
                    setPickupLocation(e.target.value);
                    setPickupDropdownOpen(true);
                  }}
                  placeholder="Select or type shop (e.g., BOI, Pizza Point)"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-16 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#5a32fa] focus:bg-white focus:outline-none"
                />
                <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
                  {pickupLocation ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPickupLocation("");
                        setPickupDropdownOpen(true);
                      }}
                      aria-label="Clear pickup location"
                      className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setPickupDropdownOpen((prev) => !prev)}
                    aria-label="Toggle pickup locations"
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${
                        pickupDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>

                {pickupDropdownOpen ? (
                  <ul className="absolute z-30 mt-1.5 max-h-48 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    {filteredPickupLocations.length > 0 ? (
                      filteredPickupLocations.map((location) => {
                        const isSelected =
                          pickupLocation.trim().toLowerCase() ===
                          location.toLowerCase();
                        const fee = getDeliveryChargeForLocation(location);
                        return (
                          <li key={location}>
                            <button
                              type="button"
                              onClick={() => {
                                setPickupLocation(location);
                                setPickupDropdownOpen(false);
                              }}
                              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors ${
                                isSelected
                                  ? "bg-indigo-50 text-[#5a32fa]"
                                  : "text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <span>{location}</span>
                              <span className="flex items-center gap-2 text-xs font-bold text-slate-500">
                                {formatInr(fee)}
                                {isSelected ? <Check className="h-4 w-4 text-[#5a32fa]" /> : null}
                              </span>
                            </button>
                          </li>
                        );
                      })
                    ) : (
                      <li className="px-3 py-2 text-xs font-medium text-slate-500">
                        Custom shop “{pickupLocation.trim()}” — Delivery charge ₹10
                      </li>
                    )}
                  </ul>
                ) : null}
              </div>
            </div>

            {/* Delivery Location */}
            <div className="mt-3.5">
              <label className="block text-xs font-bold text-slate-700">
                Delivery location
              </label>
              <div className="relative mt-1.5">
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={deliveryLocation}
                  onChange={(e) => setDeliveryLocation(e.target.value)}
                  placeholder="Hostel B, Room 214"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#5a32fa] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* 3x2 Category Grid */}
            <div className="mt-4">
              <label className="block text-xs font-bold text-slate-700">
                Select category
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2.5">
                {CATEGORY_GRID.map((cat) => {
                  const theme = CATEGORY_THEMES[cat.key];
                  const Icon = theme.icon;
                  const isSelected = selectedCategory === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setSelectedCategory(cat.key)}
                      className={`relative flex flex-col items-center justify-center rounded-2xl border px-2 py-3 text-center transition-all ${
                        isSelected
                          ? `${cat.activeBg} ${cat.activeRing}`
                          : "border-slate-100 bg-slate-50/60 hover:bg-slate-50"
                      }`}
                    >
                      {isSelected && (
                        <span
                          className={`absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-white shadow-sm ${cat.badgeBg}`}
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${theme.iconBg} ${theme.iconColor}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="mt-2 text-[11.5px] font-bold text-slate-800 leading-tight">
                        {cat.gridLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-600">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: activeTheme.dotColor }}
                />
                Your request will use the {activeGridMeta.gridLabel} colour
              </p>
            </div>
          </section>

          {/* Section 2: Items Required */}
          <section className="rounded-[1.6rem] border border-slate-100 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-xl ${activeTheme.iconBg} ${activeTheme.iconColor}`}
                >
                  <ShoppingBag className="h-4 w-4" />
                </div>
                <h2 className="text-[15px] font-extrabold text-slate-900">
                  Items required
                </h2>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold ${activeTheme.qtyBg} ${activeTheme.qtyText}`}
              >
                {items.length} {items.length === 1 ? "Item" : "Items"}
              </span>
            </div>

            {/* Mixed-basket info callout */}
            <div
              className={`mt-3 flex items-start gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold ${activeTheme.cardBg} ${activeTheme.labelColor}`}
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="leading-relaxed">
                Mix anything in one request: snacks, stationery, groceries. No need
                to split it up.
              </p>
            </div>

            {/* Item Rows */}
            <div className="mt-3.5 space-y-2.5">
              {items.map((item, idx) => {
                const detectedKey = item.productName.trim()
                  ? classifyItemName(item.productName)
                  : selectedCategory;
                const rowTheme = CATEGORY_THEMES[detectedKey];

                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: rowTheme.dotColor }}
                    />
                    <input
                      type="text"
                      value={item.productName}
                      onChange={(e) => handleUpdateItemName(item.id, e.target.value)}
                      placeholder={
                        idx === 0
                          ? "e.g., Maggi"
                          : idx === 1
                          ? "e.g., Cold drink"
                          : "Item name"
                      }
                      className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
                    />

                    {/* Quantity Stepper (- qty +) */}
                    <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-white px-2 py-1 shadow-sm">
                      <button
                        type="button"
                        onClick={() => handleStepQuantity(item.id, -1)}
                        aria-label="Decrease quantity"
                        className={`flex h-6 w-6 items-center justify-center rounded-lg transition-colors hover:bg-slate-100 ${activeTheme.iconColor}`}
                      >
                        <Minus className="h-3.5 w-3.5 stroke-[2.5]" />
                      </button>
                      <span className="min-w-[1.25rem] text-center text-xs font-extrabold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStepQuantity(item.id, 1)}
                        aria-label="Increase quantity"
                        className={`flex h-6 w-6 items-center justify-center rounded-lg transition-colors hover:bg-slate-100 ${activeTheme.iconColor}`}
                      >
                        <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                      </button>
                    </div>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label="Remove item"
                        className="p-1 text-slate-400 transition-colors hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Dashed + Add Another Item Button */}
            <button
              type="button"
              onClick={handleAddItem}
              className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed py-2.5 text-xs font-extrabold transition-colors ${activeTheme.cardBorder} ${activeTheme.cardBg} ${activeTheme.labelColor} hover:opacity-90`}
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              Add Another Item
            </button>
          </section>

          {/* Section 3: Amount & Fixed Delivery Charge */}
          <section className="rounded-[1.6rem] border border-slate-100 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-xl ${activeTheme.iconBg} ${activeTheme.iconColor}`}
              >
                <Wallet className="h-4 w-4" />
              </div>
              <h2 className="text-[15px] font-extrabold text-slate-900">Amount</h2>
            </div>

            <div className="mt-3">
              <label className="block text-xs font-bold text-slate-600">
                Estimated product amount
              </label>
              <div
                className={`mt-1.5 flex items-center gap-2.5 rounded-2xl border px-3 py-2 ${activeTheme.cardBg} ${activeTheme.cardBorder}`}
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-xl text-sm font-extrabold ${activeTheme.iconBg} ${activeTheme.iconColor}`}
                >
                  ₹
                </span>
                <input
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={estimatedAmountInput}
                  onChange={(e) => setEstimatedAmountInput(e.target.value)}
                  placeholder="240"
                  className="w-full bg-transparent text-base font-extrabold text-slate-900 placeholder:font-semibold placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Auto-filled, Locked Delivery Charge */}
            <div className="mt-3.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-600">
                  Delivery charge (Auto-filled)
                </label>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                  <Lock className="h-3 w-3" /> Fixed
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <span className="text-xs font-medium text-slate-500">
                  {pickupLocation.trim()
                    ? `Based on ${pickupLocation.trim()}`
                    : "Select a pickup location above"}
                </span>
                <span className="text-base font-extrabold text-slate-900">
                  {formatInr(autoDeliveryCharge)}
                </span>
              </div>
            </div>
          </section>

          {/* Section 4: Additional Instructions */}
          <section className="rounded-[1.6rem] border border-slate-100 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-extrabold text-slate-900">
                Additional instructions
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-500">
                Optional
              </span>
            </div>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Add any specific instructions for the person purchasing your items..."
              className="mt-2.5 w-full resize-none rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#5a32fa] focus:bg-white focus:outline-none"
            />
          </section>

          {/* Total Calculation Summary Pill (Products + Delivery Charge only) */}
          <div
            className={`rounded-2xl border px-4 py-3.5 ${activeTheme.cardBg} ${activeTheme.cardBorder}`}
          >
            <div className="space-y-1 text-xs font-medium text-slate-600">
              <div className="flex items-center justify-between">
                <span>Estimated products charge</span>
                <span className="font-bold text-slate-800">
                  {formatInr(parsedEstimatedAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Delivery charge</span>
                <span className="font-bold text-slate-800">
                  {formatInr(autoDeliveryCharge)}
                </span>
              </div>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/70 pt-2.5">
              <span className={`text-sm font-extrabold ${activeTheme.labelColor}`}>
                Total amount:
              </span>
              <span className={`text-2xl font-black tracking-tight ${activeTheme.labelColor}`}>
                {formatInr(grandTotal)}
              </span>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className={`flex w-full items-center justify-center gap-2 rounded-full py-4 text-base font-extrabold text-white shadow-lg transition-all active:scale-[0.99] disabled:opacity-60 ${activeTheme.buttonBg} ${activeTheme.buttonHover}`}
          >
            {submitting ? (
              "Placing request…"
            ) : (
              <>
                Place Request <ArrowRight className="h-5 w-5" />
              </>
            )}
          </button>

          <p className="flex items-center justify-center gap-1.5 pb-2 text-center text-xs font-medium text-slate-500">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            Your request will be visible to nearby students.
          </p>
        </form>
      </main>
    </div>
  );
}
