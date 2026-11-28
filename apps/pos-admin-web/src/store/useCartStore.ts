import { create } from "zustand";
import { SaleType } from "@pos/shared-types";
import { api } from "../api/axios";
import { notifications } from "@mantine/notifications";

export interface ICartItem {
  id: string;
  name: string;
  barcode: string;
  price: number;
  quantity: number;
  saleType: SaleType;
  total: number;
  stockQuantity: number;
}

export interface IBranchOption {
  id: string;
  name: string;
  code: string;
  address?: string;
}

export interface ISalesOrder {
  id: string;
  totalAmount: number;
  cashReceived: number;
  changeGiven: number;
  paymentMethod: string;
  cashierId: string;
  createdAt: string;
  invoiceNo: string;
  orderItems?: {
    id: string;
    productId: string;
    quantity: number;
    unitPrice: number;
    product: { name: string };
  }[];
}

export type ActiveView =
  | "counter"
  | "inventory"
  | "history"
  | "staff"
  | "crm"
  | "branch-stocks"
  | "branch-settings"
  | "stock-adjustment"
  | "goods-receiving"
  | "z-report"
  | "settings";

export interface ICategoryFromApi {
  id: string;
  name: string;
}

export interface ILowStockProduct {
  id: string;
  name: string;
  barcode: string;
  stockQuantity: number;
}

export interface ICustomer {
  id: string;
  name: string;
  phone: string;
  tier: string;
  points: number;
}

interface IProductFromApi {
  id: string;
  name: string;
  barcode: string;
  price: number;
  saleType: SaleType;
  unitOfMeasurement: string;
  stockQuantity: number;
}

interface ICartState {
  cartItems: ICartItem[];
  isLeftNavOpen: boolean;
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  toggleLeftNav: () => void;
  addItemByBarcode: (barcode: string) => Promise<void>;
  submitCheckout: (
    cashReceived: number,
    paymentMethod: string,
  ) => Promise<void>;
  clearCart: () => void;

  salesOrders: ISalesOrder[];
  isSalesLoading: boolean;
  fetchSalesOrders: () => Promise<void>;

  categories: ICategoryFromApi[];
  fetchCategories: () => Promise<void>;

  lowStockItems: ILowStockProduct[];
  fetchLowStockItems: () => Promise<void>;

  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;

  offlineQueue: any[];
  isOnline: boolean;
  syncOfflineOrders: () => Promise<void>;

  branches: IBranchOption[];
  currentBranchId: string;
  setCurrentBranchId: (branchId: string) => void;
  fetchBranches: () => Promise<void>;

  selectedCustomer: ICustomer | null;
  setSelectedCustomer: (customer: ICustomer | null) => void;
  searchCustomerByPhone: (phone: string) => Promise<void>;
}

const getStoredUserId = (): string | undefined => {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    return parsed?.id;
  } catch {
    return undefined;
  }
};

export const useCartStore = create<ICartState>((set, get) => ({
  cartItems: [],
  isLeftNavOpen: true,
  salesOrders: [],
  isSalesLoading: false,
  activeView: "counter",
  categories: [],
  lowStockItems: [],
  branches: [],

  isOnline: typeof window !== "undefined" ? navigator.onLine : true,
  offlineQueue:
    typeof window !== "undefined"
      ? JSON.parse(localStorage.getItem("offline_orders_queue") || "[]")
      : [],

  setActiveView: (view: ActiveView) => set({ activeView: view }),
  toggleLeftNav: () =>
    set((state) => ({ isLeftNavOpen: !state.isLeftNavOpen })),

  addItemByBarcode: async (barcode: string) => {
    const { data: foundProduct } = await api.get<IProductFromApi>(
      `/products/barcode/${encodeURIComponent(barcode)}`,
    );

    if (foundProduct.stockQuantity <= 0) {
      throw new Error(
        `ကုန်ပစ္စည်း "${foundProduct.name}" မှာ လက်ကျန် မရှိတော့ပါ`,
      );
    }

    const cartItems = get().cartItems;
    const existingItemIndex = cartItems.findIndex(
      (item) => item.barcode === barcode,
    );

    if (existingItemIndex > -1) {
      const updatedCart = [...cartItems];
      const item = updatedCart[existingItemIndex];

      if (item.quantity + 1 > foundProduct.stockQuantity) {
        throw new Error(
          `ကုန်ပစ္စည်း "${foundProduct.name}" ၏ လက်ကျန် (${foundProduct.stockQuantity}) ထက် ကျော်လွန်နေပါပြီ`,
        );
      }

      const newQuantity = item.quantity + 1;
      updatedCart[existingItemIndex] = {
        ...item,
        stockQuantity: foundProduct.stockQuantity,
        quantity: newQuantity,
        total: newQuantity * item.price,
      };
      set({ cartItems: updatedCart });
    } else {
      const newItem: ICartItem = {
        id: foundProduct.id,
        name: foundProduct.name,
        barcode: foundProduct.barcode,
        price: Number(foundProduct.price),
        quantity: 1,
        saleType: foundProduct.saleType,
        total: Number(foundProduct.price),
        stockQuantity: foundProduct.stockQuantity,
      };
      set({ cartItems: [...cartItems, newItem] });
    }
  },

  submitCheckout: async (cashReceived: number, paymentMethod: string) => {
    const state = get();
    const currentCart = state.cartItems;
    if (currentCart.length === 0) {
      throw new Error("ခြင်းတောင်းထဲတွင် ပစ္စည်းမရှိပါ");
    }

    let branchId = state.currentBranchId;
    if (!branchId || branchId === "default-branch-uuid") {
      await state.fetchBranches();
      branchId = get().currentBranchId;
    }

    const totalAmount = currentCart.reduce((sum, item) => sum + item.total, 0);
    const changeGiven = cashReceived - totalAmount;

    if (changeGiven < 0) {
      throw new Error("ဝယ်သူပေးငွေသည် ကျသင့်ငွေထက် နည်းနေပါသည်");
    }

    const orderPayload: any = {
      totalAmount,
      cashReceived,
      changeGiven,
      paymentMethod,
      branchId,
      cashierId: getStoredUserId(),
      customerId: state.selectedCustomer?.id || undefined,
      items: currentCart.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
        unitPrice: item.price,
      })),
      idempotencyKey: crypto.randomUUID(),
    };

    if (!navigator.onLine) {
      const offlineQueue = [...state.offlineQueue, orderPayload];
      localStorage.setItem(
        "offline_orders_queue",
        JSON.stringify(offlineQueue),
      );
      set({ offlineQueue, cartItems: [], selectedCustomer: null });

      notifications.show({
        title: "အင်တာနက်လိုင်း မရှိပါ (Offline Mode)",
        message:
          "ဘောက်ချာအား Local တွင် သိမ်းဆည်းပြီး လိုင်းပြန်လာပါက Auto Sync လုပ်ပါမည်",
        color: "yellow",
      });
      return;
    }

    try {
      await api.post("/orders/checkout", orderPayload);
      set({ cartItems: [], selectedCustomer: null });
      await Promise.all([
        state.fetchSalesOrders(),
        state.fetchLowStockItems(),
      ]);
    } catch (error: any) {
      const msg =
        error.response?.data?.message ||
        "ငွေရှင်းခြင်း လုပ်ငန်းစဉ် မအောင်မြင်ပါ။";
      throw new Error(Array.isArray(msg) ? msg.join(", ") : msg);
    }
  },

  syncOfflineOrders: async () => {
    const queue = get().offlineQueue;
    if (queue.length === 0 || !navigator.onLine) return;

    const remainingQueue: any[] = [];
    let syncedCount = 0;

    for (const order of queue) {
      try {
        await api.post("/orders/checkout", order);
        syncedCount += 1;
      } catch (e) {
        console.error("Sync failed for order", order.idempotencyKey, e);
        remainingQueue.push(order);
      }
    }

    localStorage.setItem(
      "offline_orders_queue",
      JSON.stringify(remainingQueue),
    );
    set({ offlineQueue: remainingQueue });

    if (syncedCount > 0) {
      notifications.show({
        title: "Offline Sync အောင်မြင်သည် 🟢",
        message: `ဘောက်ချာ ${syncedCount} ခု Server သို့ Sync ပြီးပါပြီ`,
        color: "teal",
      });
      await Promise.all([
        get().fetchSalesOrders(),
        get().fetchLowStockItems(),
      ]);
    }
  },

  clearCart: () => set({ cartItems: [] }),

  fetchSalesOrders: async () => {
    set({ isSalesLoading: true });
    try {
      const branchId = get().currentBranchId;
      const { data } = await api.get<ISalesOrder[]>("/orders", {
        params:
          branchId && branchId !== "default-branch-uuid"
            ? { branchId }
            : undefined,
      });
      set({ salesOrders: data });
    } catch (error) {
      notifications.show({
        title: "ဒေတာဆွဲယူမှု အမှား",
        message: "အရောင်းမှတ်တမ်းများ ယူ၍မရပါ",
        color: "red",
      });
    } finally {
      set({ isSalesLoading: false });
    }
  },

  fetchCategories: async () => {
    try {
      const { data } = await api.get<ICategoryFromApi[]>(
        "/products/categories",
      );
      set({ categories: data });
    } catch (error) {
      console.error("Category ဆွဲယူမှု ကျရှုံးပါသည်", error);
    }
  },

  fetchLowStockItems: async () => {
    try {
      const branchId = get().currentBranchId;
      const { data } = await api.get<ILowStockProduct[]>("/products/low-stock", {
        params:
          branchId && branchId !== "default-branch-uuid"
            ? { branchId }
            : undefined,
      });
      set({ lowStockItems: data });
    } catch (error) {
      console.error("Low Stock ဆွဲယူမှု ကျရှုံးပါသည်", error);
    }
  },

  removeItem: (id: string) => {
    set((state) => ({
      cartItems: state.cartItems.filter((item) => item.id !== id),
    }));
  },

  updateQuantity: (id: string, quantity: number) => {
    if (quantity <= 0) {
      get().removeItem(id);
      return;
    }

    const target = get().cartItems.find((item) => item.id === id);
    if (target && quantity > target.stockQuantity) {
      notifications.show({
        title: "လက်ကျန် မလုံလောက်ပါ",
        message: `"${target.name}" ၏ လက်ကျန်မှာ ${target.stockQuantity} သာ ရှိပါသည်`,
        color: "orange",
      });
      return;
    }

    set((state) => ({
      cartItems: state.cartItems.map((item) =>
        item.id === id
          ? { ...item, quantity, total: quantity * item.price }
          : item,
      ),
    }));
  },

  selectedCustomer: null,
  setSelectedCustomer: (customer: ICustomer | null) =>
    set({ selectedCustomer: customer }),

  searchCustomerByPhone: async (phone: string) => {
    try {
      const { data } = await api.get<ICustomer>(
        `/customers/phone/${encodeURIComponent(phone)}`,
      );
      set({ selectedCustomer: data });
      notifications.show({
        title: "မန်ဘာတွေ့ရှိပါပြီ 🟢",
        message: `${data.name} (${data.tier}) အား ရွေးချယ်ပြီးပါပြီ`,
        color: "teal",
      });
    } catch (error) {
      notifications.show({
        title: "မတွေ့ရှိပါ ❌",
        message: "ဤဖုန်းနံပါတ်ဖြင့် မှတ်ပုံတင်ထားသော မန်ဘာမရှိပါ",
        color: "orange",
      });
      set({ selectedCustomer: null });
    }
  },

  currentBranchId: "default-branch-uuid",
  setCurrentBranchId: (branchId: string) => set({ currentBranchId: branchId }),

  fetchBranches: async () => {
    try {
      const { data } = await api.get("/branches");
      if (data && data.length > 0) {
        set({
          branches: data,
          currentBranchId:
            get().currentBranchId &&
            get().currentBranchId !== "default-branch-uuid"
              ? get().currentBranchId
              : data[0].id,
        });
      }
    } catch (error) {
      console.error("Branch ဆွဲယူရာတွင် အမှားရှိပါသည်", error);
    }
  },
}));

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    useCartStore.setState({ isOnline: true });
    useCartStore.getState().syncOfflineOrders();
  });
  window.addEventListener("offline", () => {
    useCartStore.setState({ isOnline: false });
  });
}