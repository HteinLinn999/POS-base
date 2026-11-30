import { useState, useRef, useEffect } from 'react';
import {
  TextInput,
  Table,
  Paper,
  Text,
  Button,
  Badge,
  ActionIcon,
  Group,
  Modal,
  NumberInput,
  Select,
  Divider,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useDisclosure } from '@mantine/hooks';
import {
  IconBarcode,
  IconShoppingCart,
  IconReceipt,
  IconMenu2,
  IconBox,
  IconHistory,
  IconUser,
  IconPrinter,
  IconUsers,
  IconSettings,
  IconMinus,
  IconPlus,
  IconTrash,
  IconBuildingStore,
  IconAdjustments,
  IconTruckDelivery,
  IconReportMoney,
  IconLogout,
} from '@tabler/icons-react';
import { SaleType } from '@pos/shared-types';
import {
  useCartStore,
  type ActiveView,
  type ICartItem,
  type ISalesOrder,
} from './store/useCartStore';

import { api } from './api/axios';
import { LoginView } from './pages/LoginView';
import { RegisterView } from './pages/RegisterView';
import { BranchStockView } from './pages/BranchStockView';
import { BranchSettingsView } from './pages/BranchSettingsView';
import { SalesHistoryView } from './pages/SalesHistoryView';
import { StockAdjustmentView } from './pages/StockAdjustmentView';
import { GoodsReceivingView } from './pages/GoodsReceivingView';
import { ZReportView } from './pages/ZReportView';
import { useThemeStore } from './store/useThemeStore';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { getApiErrorMessage } from './services/api.types';
import { StaffManagementView } from './pages/StaffManagementView';

interface AuthUser {
  id: string;
  username: string;
  name?: string;
  role: string;
  email?: string;
}

interface IBranchOption {
  id: string;
  name: string;
  code: string;
  address?: string;
}

interface IReceiptSnapshot {
  invoiceNo: string;
  createdAtLabel: string;
  paymentMethod: string;
  cashierName: string;
  customerName?: string;
  items: {
    id: string;
    name: string;
    price: number;
    quantity: number;
    total: number;
    unitLabel: string;
  }[];
  grandTotal: number;
  cashReceived: number;
  changeGiven: number;
}

const SIDEBAR_DEFAULT_WIDTH = 240;
const SIDEBAR_MIN_WIDTH = 72;
const SIDEBAR_MAX_WIDTH = 320;
const SIDEBAR_LABEL_THRESHOLD = 220;
const COUNTER_DEFAULT_WIDTH = 400;
const COUNTER_MIN_WIDTH = 320;
const COUNTER_MAX_WIDTH = 540;
const MAIN_MIN_WIDTH = 360;
const RESIZE_HANDLE_WIDTH = 10;
const RESIZE_RESERVED_SPACE = MAIN_MIN_WIDTH + RESIZE_HANDLE_WIDTH * 2 + 4;

const QUICK_CASH_DENOMINATIONS = [1000, 5000, 10000, 20000, 50000, 100000];

type ResizeTarget = 'sidebar' | 'counter';

interface ResizeDragState {
  target: ResizeTarget;
  pointerId: number;
  startX: number;
  startWidth: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

export default function App() {
  const { theme: activeTheme } = useThemeStore();

  const inputStyles = {
    input: {
      backgroundColor: activeTheme.inputBg,
      color: activeTheme.mode === 'dark' ? '#fff' : '#0f172a',
      border: `1px solid ${activeTheme.mode === 'dark' ? '#2e303a' : '#e2e8f0'}`,
    },
    label: { color: activeTheme.mode === 'dark' ? '#9ca3af' : '#374151' },
  };

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authView, setAuthView] = useState<'login' | 'register'>('login');

  const [barcode, setBarcode] = useState<string>('');
  const [isMobileNavOpen, setIsMobileNavOpen] = useState<boolean>(false);
  const [sidebarWidth, setSidebarWidth] = useState<number>(SIDEBAR_DEFAULT_WIDTH);
  const [counterWidth, setCounterWidth] = useState<number>(COUNTER_DEFAULT_WIDTH);
  const [isResizing, setIsResizing] = useState<boolean>(false);

  const layoutRef = useRef<HTMLDivElement>(null);
  const resizeDragRef = useRef<ResizeDragState | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isTouchInteractionRef = useRef<boolean>(false);

  const isSidebarExpanded = sidebarWidth >= SIDEBAR_LABEL_THRESHOLD;

  const [cashReceived, setCashReceived] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [loading, setLoading] = useState<boolean>(false);
  const [receiptSnapshot, setReceiptSnapshot] = useState<IReceiptSnapshot | null>(null);

  const [opened, { open, close }] = useDisclosure(false);
  const [selectedOrder] = useState<ISalesOrder | null>(null);

  const [prodName, setProdName] = useState<string>('');
  const [prodBarcode, setProdBarcode] = useState<string>('');
  const [prodSku, setProdSku] = useState<string>('');
  const [prodPrice, setProdPrice] = useState<number | string>('');
  const [prodCost, setProdCost] = useState<number | string>('');
  const [prodStock, setProdStock] = useState<number | string>('');
  const [prodSaleType, setProdSaleType] = useState<string>('UNIT');
  const [prodUnit, setProdUnit] = useState<string>('Pcs');

  // ✅ [ပြင်ဆင်ချက် ၁] Hardcoded UUID ကို empty string ပြောင်း
  const [prodCategoryId, setProdCategoryId] = useState<string>('');

  const [formLoading, setFormLoading] = useState<boolean>(false);

  const {
    cartItems,
    addItemByBarcode,
    clearCart,
    submitCheckout,
    activeView,
    setActiveView,
    fetchSalesOrders,
    categories,
    lowStockItems,
    removeItem,
    updateQuantity,
    selectedCustomer,
    setSelectedCustomer,
    searchCustomerByPhone,
    branches,
    fetchBranches,
    currentBranchId,
    setCurrentBranchId,
  } = useCartStore();

  // Touch pointer detect (touch နှိပ်နေချိန် barcode input က virtual keyboard မခေါ်စေရန်)
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        isTouchInteractionRef.current = true;
      } else if (e.pointerType === 'mouse') {
        isTouchInteractionRef.current = false;
      }
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  // LocalStorage ထဲမှ Saved Auth Data စစ်ဆေးခြင်း
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('user');
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setAuthView('login');
    notifications.show({
      title: 'အကောင့်ထွက်ပြီးပါပြီ 👋',
      message: 'စနစ်မှ အောင်မြင်စွာ ထွက်ခွာလိုက်ပါပြီ',
      color: 'blue',
    });
  };

  // Google Login callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const userStr = params.get('user');

    if (token && userStr) {
      try {
        localStorage.setItem('token', token);
        localStorage.setItem('user', userStr);
        window.history.replaceState({}, document.title, window.location.pathname);
        window.location.reload();
      } catch (e) {
        console.error('Google Auth Error parsing user:', e);
      }
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchBranches();
    }
  }, [user, fetchBranches]);

  // ✅ [ပြင်ဆင်ချက် ၂] Categories ရလာတာနဲ့ ပထမဆုံး Category ကို auto-select လုပ်ခြင်း
  useEffect(() => {
    if (categories.length > 0 && !prodCategoryId) {
      setProdCategoryId(String(categories[0].id));
    }
  }, [categories, prodCategoryId]);

  const branchDropdownData = branches.map((b: IBranchOption) => ({
    value: b.id,
    label: `${b.name} (${b.code})`,
  }));

  const [memberModalOpened, { open: openMemberModal, close: closeMemberModal }] =
    useDisclosure(false);
  const [searchPhone, setSearchPhone] = useState<string>('');

  // Barcode focus ကို non-touch counter mode မှာသာ auto-focus လုပ်မည်
  useEffect(() => {
    if (
      user &&
      activeView === 'counter' &&
      !opened &&
      !memberModalOpened &&
      !isTouchInteractionRef.current
    ) {
      inputRef.current?.focus();
    }

    if (user) {
      useCartStore.getState().fetchLowStockItems();
      if (activeView === 'history') {
        fetchSalesOrders();
      }
    }
  }, [user, activeView, fetchSalesOrders, opened, memberModalOpened]);

  useEffect(() => {
    if (user && activeView === 'inventory') {
      useCartStore.getState().fetchCategories();
    }
  }, [user, activeView]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!user) return;
      if (e.key === 'F2') {
        e.preventDefault();
        if (cartItems.length > 0) open();
      }
      if (e.key === 'F4') {
        e.preventDefault();
        openMemberModal();
      }
      if (e.key === 'Escape') {
        if (!opened && !memberModalOpened && cartItems.length > 0) {
          e.preventDefault();
          clearCart();
          notifications.show({
            title: 'ခြင်းတောင်း ရှင်းလင်းပြီးပါပြီ 🧹',
            message:
              'ခြင်းတောင်းထဲရှိ ပစ္စည်းစာရင်းများအားလုံးကို ရှင်းလင်းလိုက်ပါသည်',
            color: 'orange',
          });
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [user, cartItems, open, clearCart, openMemberModal, opened, memberModalOpened]);

  const grandTotal = cartItems.reduce(
    (sum: number, item: ICartItem) => sum + item.total,
    0,
  );
  const changeGiven = Number(cashReceived) - grandTotal;

  const buildReceiptSnapshot = (
    paidAmount: number,
    method: string,
  ): IReceiptSnapshot => {
    const computedChange = paidAmount - grandTotal;
    return {
      invoiceNo: selectedOrder
        ? selectedOrder.invoiceNo
        : `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
      createdAtLabel: new Date().toLocaleString('en-MM'),
      paymentMethod: method,
      cashierName: user?.username || user?.name || 'cashier_01',
      customerName: selectedCustomer
        ? `${selectedCustomer.name} (${selectedCustomer.phone})`
        : undefined,
      items: cartItems.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        total: item.total,
        unitLabel: item.saleType === SaleType.WEIGHT ? 'Kg' : 'Pcs',
      })),
      grandTotal,
      cashReceived: paidAmount,
      changeGiven: computedChange,
    };
  };

  useEffect(() => {
    if (opened) {
      setCashReceived(grandTotal);
      setReceiptSnapshot(buildReceiptSnapshot(grandTotal, paymentMethod));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);

  useEffect(() => {
    if (opened && cartItems.length > 0) {
      setReceiptSnapshot(buildReceiptSnapshot(Number(cashReceived), paymentMethod));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cashReceived, paymentMethod, grandTotal, opened]);

  const handleBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcode.trim()) return;

    try {
      await addItemByBarcode(barcode.trim());
      notifications.show({
        title: 'ပစ္စည်း ထည့်ပြီးပါပြီ',
        message: `Barcode: ${barcode.trim()} အား ခြင်းတောင်းထဲ ထည့်သွင်းအောင်မြင်သည်`,
        color: 'teal',
        icon: <IconShoppingCart size={16} />,
      });
    } catch (error: unknown) {
      notifications.show({
        title: 'အရောင်းအမှား',
        message: getApiErrorMessage(error, 'မသိသော အမှားတစ်ခု ဖြစ်ပွားခဲ့သည်'),
        color: 'red',
        icon: <IconBarcode size={16} />,
      });
    }
    setBarcode('');
  };

  const handleFinalCheckout = async () => {
    if (cartItems.length === 0) return;

    const paid = Number(cashReceived);
    const snapshot = buildReceiptSnapshot(paid, paymentMethod);
    setReceiptSnapshot(snapshot);
    setLoading(true);

    try {
      await submitCheckout(paid, paymentMethod);

      // cartItems ရှင်းသွားပြီးနောက်လည်း snapshot ဖြင့် ဘောက်ချာကို တိတိကျကျ print ထုတ်နိုင်ရန်
      setTimeout(() => {
        window.print();
      }, 60);

      notifications.show({
        title: 'အရောင်းအောင်မြင်ပါသည်',
        message: 'ဘောက်ချာအား သိမ်းဆည်းပြီး ပရင့်ထုတ်ရန် အဆင်သင့်ဖြစ်ပါပြီ',
        color: 'green',
        icon: <IconReceipt size={16} />,
      });
      close();
    } catch (error: unknown) {
      notifications.show({
        title: 'ငွေရှင်းမှု ကျရှုံးပါသည်',
        message: getApiErrorMessage(error, 'ငွေရှင်းမှု ကျရှုံးပါသည်'),
        color: 'red',
        icon: <IconReceipt size={16} />,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName || !prodBarcode || !prodSku) {
      notifications.show({
        title: 'ဖြည့်စွက်ရန် လိုအပ်ပါသည်',
        message: 'အမည်၊ ဘားကုဒ် နှင့် SKU ကုဒ်များအား ဖြည့်စွက်ပါ',
        color: 'orange',
      });
      return;
    }

    // ✅ [ပြင်ဆင်ချက် ၃] Category မရွေးထားရင် သတိပေးချက်
    if (!prodCategoryId) {
      notifications.show({
        title: 'ကုန်ပစ္စည်းအုပ်စု ရွေးချယ်ရန် လိုအပ်ပါသည်',
        message: 'Category များ မရောက်သေးပါက ခဏစောင့်ပြီး ပြန်ကြိုးစားပါ',
        color: 'orange',
      });
      return;
    }

    setFormLoading(true);
    try {
      await api.post('/products', {
        name: prodName,
        barcode: prodBarcode,
        sku: prodSku,
        price: Number(prodPrice) || 0,
        cost: Number(prodCost) || 0,
        stockQuantity: Number(prodStock) || 0,
        saleType: prodSaleType,
        unitOfMeasurement: prodUnit,
        categoryId: prodCategoryId,
      });

      notifications.show({
        title: 'သိမ်းဆည်းပြီးပါပြီ 🟢',
        message: `ကုန်ပစ္စည်း: ${prodName} အား ဒေတာဘေ့စ်ထဲသို့ အောင်မြင်စွာ ထည့်သွင်းပြီးပါပြီ`,
        color: 'teal',
      });
      setProdName('');
      setProdBarcode('');
      setProdSku('');
      setProdPrice('');
      setProdCost('');
      setProdStock('');
    } catch (error: unknown) {
      const msg = getApiErrorMessage(error, 'ပစ္စည်းအသစ်ဆောက်မှု ကျရှုံးပါသည်');
      notifications.show({
        title: 'သိမ်းဆည်းမှု မအောင်မြင်ပါ ❌',
        message: msg,
        color: 'red',
      });
    } finally {
      setFormLoading(false);
    }
  };

  const getLayoutWidth = () =>
    layoutRef.current?.getBoundingClientRect().width ??
    (typeof window !== 'undefined' ? window.innerWidth : 1440);

  const getMaxSidebarWidth = () =>
    clamp(
      getLayoutWidth() - counterWidth - RESIZE_RESERVED_SPACE,
      SIDEBAR_MIN_WIDTH,
      SIDEBAR_MAX_WIDTH,
    );

  const getMaxCounterWidth = () =>
    clamp(
      getLayoutWidth() - sidebarWidth - RESIZE_RESERVED_SPACE,
      COUNTER_MIN_WIDTH,
      COUNTER_MAX_WIDTH,
    );

  const startPanelResize = (
    target: ResizeTarget,
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    resizeDragRef.current = {
      target,
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: target === 'sidebar' ? sidebarWidth : counterWidth,
    };
    setIsResizing(true);
  };

  const movePanelResize = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = resizeDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;

    if (drag.target === 'sidebar') {
      setSidebarWidth(
        clamp(drag.startWidth + deltaX, SIDEBAR_MIN_WIDTH, getMaxSidebarWidth()),
      );
    } else {
      setCounterWidth(
        clamp(drag.startWidth - deltaX, COUNTER_MIN_WIDTH, getMaxCounterWidth()),
      );
    }
  };

  const stopPanelResize = (event: React.PointerEvent<HTMLDivElement>) => {
    if (resizeDragRef.current?.pointerId !== event.pointerId) return;

    resizeDragRef.current = null;
    setIsResizing(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleResizeKeyDown = (
    target: ResizeTarget,
    event: React.KeyboardEvent<HTMLDivElement>,
  ) => {
    const step = event.shiftKey ? 32 : 12;
    const minWidth = target === 'sidebar' ? SIDEBAR_MIN_WIDTH : COUNTER_MIN_WIDTH;
    const maxWidth =
      target === 'sidebar' ? getMaxSidebarWidth() : getMaxCounterWidth();
    const currentWidth = target === 'sidebar' ? sidebarWidth : counterWidth;

    let nextWidth = currentWidth;
    if (event.key === 'Home') nextWidth = minWidth;
    else if (event.key === 'End') nextWidth = maxWidth;
    else if (target === 'sidebar' && event.key === 'ArrowLeft') nextWidth -= step;
    else if (target === 'sidebar' && event.key === 'ArrowRight') nextWidth += step;
    else if (target === 'counter' && event.key === 'ArrowLeft') nextWidth += step;
    else if (target === 'counter' && event.key === 'ArrowRight') nextWidth -= step;
    else return;

    event.preventDefault();
    const safeWidth = clamp(nextWidth, minWidth, maxWidth);
    if (target === 'sidebar') setSidebarWidth(safeWidth);
    else setCounterWidth(safeWidth);
  };

  useEffect(() => {
    if (!isResizing) return;

    const previousUserSelect = document.body.style.userSelect;
    const previousCursor = document.body.style.cursor;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';

    return () => {
      document.body.style.userSelect = previousUserSelect;
      document.body.style.cursor = previousCursor;
    };
  }, [isResizing]);

  // ==========================================
  // ၁။ Unauthenticated State (Login / Register)
  // ==========================================
  if (!user) {
    if (authView === 'register') {
      return (
        <RegisterView
          onRegisterSuccess={(userData) => {
            if (userData) {
              setUser(userData);
              localStorage.setItem('user', JSON.stringify(userData));
            } else {
              setAuthView('login');
            }
          }}
          onSwitchToLogin={() => setAuthView('login')}
        />
      );
    }
    return (
      <LoginView
        onLoginSuccess={(userData) => {
          setUser(userData);
          localStorage.setItem('user', JSON.stringify(userData));
        }}
        onSwitchToRegister={() => setAuthView('register')}
      />
    );
  }

  // ==========================================
  // ၂။ Authenticated Main App & POS Dashboard Flow
  // ==========================================
  return (
    <div
      ref={layoutRef}
      style={
        {
          '--sidebar-width': `${sidebarWidth}px`,
          '--counter-width': `${counterWidth}px`,
        } as React.CSSProperties
      }
      className={`relative flex h-dvh min-h-0 w-full min-w-0 flex-col overflow-hidden lg:flex-row
        ${activeTheme.bg} ${activeTheme.textPrimary} transition-colors duration-300`}
    >
      {isMobileNavOpen && (
        <button
          type="button"
          aria-label="Sidebar ပိတ်ရန်"
          className="fixed inset-0 z-40 touch-manipulation bg-black/60 lg:hidden print:hidden"
          onClick={() => setIsMobileNavOpen(false)}
        />
      )}

      <nav
        id="primary-sidebar"
        aria-label="Primary navigation"
        className={`${activeTheme.panel} fixed inset-y-0 left-0 z-50 flex h-full w-[min(85vw,280px)] shrink-0
          flex-col justify-between overflow-hidden border-r ${activeTheme.border} px-4 py-6
          transform transition-transform duration-300 ease-in-out print:hidden
          lg:relative lg:inset-auto lg:z-auto lg:visible lg:translate-x-0 lg:w-[var(--sidebar-width)]
          ${isMobileNavOpen ? 'visible translate-x-0' : '-translate-x-full invisible lg:visible'}
          ${isSidebarExpanded ? 'lg:px-4' : 'lg:px-2'}`}
      >
        <div className="flex h-full min-h-0 w-full flex-1 flex-col gap-6">
          <div
            className={`flex w-full shrink-0 items-center overflow-hidden px-2 ${
              isSidebarExpanded || isMobileNavOpen
                ? 'justify-start gap-3'
                : 'justify-center lg:gap-0'
            }`}
          >
            <IconReceipt
              size={32}
              className={`${activeTheme.primaryText} shrink-0`}
            />
            {(isSidebarExpanded || isMobileNavOpen) && (
              <span
                className={`whitespace-nowrap text-lg font-bold tracking-wide ${activeTheme.textPrimary}`}
              >
                CITY MART
              </span>
            )}
          </div>

          <div
            className={`flex min-h-0 min-w-0 w-full flex-1 flex-col gap-1 overflow-x-auto overflow-y-auto overscroll-y-contain pr-1 ${
              !isSidebarExpanded && !isMobileNavOpen
                ? 'lg:items-center lg:overflow-x-hidden'
                : ''
            }`}
          >
            <div
              className={`flex flex-col gap-1.5 ${
                isSidebarExpanded || isMobileNavOpen
                  ? 'w-max min-w-full'
                  : 'w-full min-w-0'
              }`}
            >
              {[
                {
                  id: 'counter',
                  label: 'အရောင်းကောင်တာ',
                  icon: <IconShoppingCart size={20} />,
                },
                {
                  id: 'inventory',
                  label: 'ပစ္စည်းအဝင်/အထွက်',
                  icon: <IconBox size={20} />,
                },
                {
                  id: 'branch-stocks',
                  label: 'ဆိုင်ခွဲအလိုက် လက်ကျန်',
                  icon: <IconBuildingStore size={20} />,
                },
                {
                  id: 'stock-adjustment',
                  label: 'စာရင်းညှိနှိုင်းခြင်းနှင့် မှတ်တမ်း',
                  icon: <IconAdjustments size={20} />,
                },
                {
                  id: 'goods-receiving',
                  label: 'ကုန်ပစ္စည်းအဝင် (PO/Receiving)',
                  icon: <IconTruckDelivery size={20} />,
                },
                {
                  id: 'branch-settings',
                  label: 'ဆိုင်ခွဲများ စီမံရန်',
                  icon: <IconBuildingStore size={20} />,
                },
                {
                  id: 'history',
                  label: 'အရောင်းမှတ်တမ်း',
                  icon: <IconHistory size={20} />,
                },
                {
                  id: 'z-report',
                  label: 'နေ့ချုပ်နှင့် Shift ပိတ်ခြင်း (Z-Report)',
                  icon: <IconReportMoney size={20} />,
                },
                {
                  id: 'crm',
                  label: 'ဖောက်သည်အသင်းဝင် (CRM)',
                  icon: <IconUsers size={20} />,
                },
                {
                  id: 'staff',
                  label: 'ဝန်ထမ်းစီမံရန်',
                  icon: <IconUser size={20} />,
                },
                {
                  id: 'settings',
                  label: 'ဆိုင်ဆက်တင်များ',
                  icon: <IconSettings size={20} />,
                },
              ].map((menu) => (
                <Button
                  key={menu.id}
                  type="button"
                  aria-label={menu.label}
                  title={
                    !isSidebarExpanded && !isMobileNavOpen
                      ? menu.label
                      : undefined
                  }
                  variant={activeView === menu.id ? 'filled' : 'subtle'}
                  color={activeView === menu.id ? activeTheme.badgeColor : 'gray'}
                  className={`h-12 shrink-0 touch-manipulation active:scale-[0.98] ${
                    isSidebarExpanded || isMobileNavOpen
                      ? 'w-max min-w-full'
                      : 'w-full min-w-0'
                  }`}
                  size="md"
                  leftSection={menu.icon}
                  onClick={() => {
                    setActiveView(menu.id as ActiveView);
                    setIsMobileNavOpen(false);
                  }}
                  styles={{
                    root: {
                      paddingInline:
                        isSidebarExpanded || isMobileNavOpen ? undefined : 0,
                    },
                    inner: {
                      justifyContent:
                        isSidebarExpanded || isMobileNavOpen
                          ? 'flex-start'
                          : 'center',
                    },
                    section: {
                      marginInlineEnd:
                        isSidebarExpanded || isMobileNavOpen ? undefined : 0,
                    },
                    label: {
                      display:
                        isSidebarExpanded || isMobileNavOpen
                          ? undefined
                          : 'none',
                      flex: isSidebarExpanded || isMobileNavOpen ? 1 : '0 0 auto',
                      textAlign: 'left',
                      whiteSpace: 'nowrap',
                      color:
                        activeView === menu.id
                          ? undefined
                          : 'var(--mantine-color-text)',
                    },
                  }}
                >
                  {(isSidebarExpanded || isMobileNavOpen) && (
                    <span className="whitespace-nowrap text-base font-medium">
                      {menu.label}
                    </span>
                  )}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* User Card Profile and Logout Button */}
        <div
          className={`w-full shrink-0 overflow-hidden rounded-lg border ${activeTheme.border} ${activeTheme.bg} p-3 ${
            !isSidebarExpanded && !isMobileNavOpen
              ? 'lg:flex lg:justify-center lg:p-2'
              : ''
          }`}
        >
          <Group
            gap="xs"
            wrap="nowrap"
            justify={
              isSidebarExpanded || isMobileNavOpen ? 'space-between' : 'center'
            }
          >
            <Group gap="xs" wrap="nowrap">
              <ActionIcon
                variant="light"
                color={activeTheme.badgeColor}
                size="lg"
                radius="xl"
              >
                <IconUser size={18} />
              </ActionIcon>
              {(isSidebarExpanded || isMobileNavOpen) && (
                <div className="flex min-w-0 flex-col truncate">
                  <Text
                    size="xs"
                    className={`truncate font-bold ${activeTheme.textPrimary}`}
                  >
                    {user.username || user.name || 'Cashier'}
                  </Text>
                  <Text size="10px" className="font-semibold tracking-wider text-cyan-400">
                    {user.role || 'CASHIER'}
                  </Text>
                </div>
              )}
            </Group>
            {(isSidebarExpanded || isMobileNavOpen) && (
              <ActionIcon
                color="red"
                variant="subtle"
                size="lg"
                className="touch-manipulation active:scale-95"
                onClick={handleLogout}
                title="ထွက်မည် (Logout)"
              >
                <IconLogout size={18} />
              </ActionIcon>
            )}
          </Group>
        </div>
      </nav>

      {activeView === 'counter' && (
        <div
          role="separator"
          aria-label="Sidebar အကျယ်ပြောင်းရန်"
          aria-orientation="vertical"
          aria-valuemin={SIDEBAR_MIN_WIDTH}
          aria-valuemax={getMaxSidebarWidth()}
          aria-valuenow={Math.round(sidebarWidth)}
          aria-valuetext={`${Math.round(sidebarWidth)} pixels`}
          tabIndex={0}
          className="group hidden w-2.5 shrink-0 cursor-col-resize touch-none select-none items-center justify-center bg-transparent outline-none hover:bg-cyan-500/10 focus-visible:bg-cyan-500/10 lg:flex"
          onPointerDown={(event) => startPanelResize('sidebar', event)}
          onPointerMove={movePanelResize}
          onPointerUp={stopPanelResize}
          onPointerCancel={stopPanelResize}
          onLostPointerCapture={() => {
            resizeDragRef.current = null;
            setIsResizing(false);
          }}
          onKeyDown={(event) => handleResizeKeyDown('sidebar', event)}
          onDoubleClick={() => setSidebarWidth(SIDEBAR_DEFAULT_WIDTH)}
        >
          <span className="h-12 w-1 rounded-full bg-[#4b5563] transition-colors group-hover:bg-cyan-400 group-focus-visible:bg-cyan-400" />
        </div>
      )}

      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-3 sm:p-4 lg:min-w-[360px] lg:p-6 print:hidden">
        <div className="mb-3 flex flex-wrap items-center gap-2 sm:mb-5 sm:gap-4">
          <ActionIcon
            variant="light"
            color="cyan"
            size="xl"
            radius="md"
            className="h-12 w-12 touch-manipulation active:scale-95"
            onClick={() => {
              if (window.matchMedia('(max-width: 1023px)').matches) {
                setIsMobileNavOpen(true);
              } else {
                setSidebarWidth((currentWidth) =>
                  currentWidth >= SIDEBAR_LABEL_THRESHOLD
                    ? SIDEBAR_MIN_WIDTH
                    : SIDEBAR_DEFAULT_WIDTH,
                );
              }
            }}
            aria-label="Sidebar ဖွင့်/ပိတ်ရန်"
          >
            <IconMenu2 size={24} />
          </ActionIcon>

          {activeView === 'counter' && (
            <form
              onSubmit={handleBarcodeSubmit}
              className="min-w-0 flex-1 basis-full sm:basis-auto"
            >
              <TextInput
                ref={inputRef}
                leftSection={
                  <IconBarcode size={26} className="animate-pulse text-cyan-400" />
                }
                placeholder="Barcode စကန်ဖတ်ပါ သို့မဟုတ် ရိုက်ထည့်ပါ (8850001234567)..."
                size="lg"
                radius="md"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                styles={{
                  ...inputStyles,
                  input: {
                    ...inputStyles.input,
                    minHeight: 48,
                    fontSize: '16px',
                    border: '2px solid #00d8ff',
                  },
                }}
              />
            </form>
          )}

          {activeView !== 'counter' && (
            <div className="flex-1">
              <Text size="xl" className="font-bold capitalize text-white">
                {activeView} Dashboard
              </Text>
            </div>
          )}

          {(activeView === 'branch-stocks' ||
            activeView === 'history' ||
            activeView === 'inventory' ||
            activeView === 'counter' ||
            activeView === 'stock-adjustment' ||
            activeView === 'goods-receiving' ||
            activeView === 'z-report') && (
            <Select
              placeholder="ဆိုင်ခွဲရွေးချယ်ပါ"
              data={branchDropdownData}
              value={currentBranchId}
              onChange={(val) => {
                if (val) {
                  setCurrentBranchId(val);
                  notifications.show({
                    title: 'ဆိုင်ခွဲပြောင်းလဲပြီးပါပြီ 🟢',
                    message:
                      'လက်ရှိရောင်းချမည့် ဆိုင်ခွဲကို အောင်မြင်စွာ ပြောင်းလိုက်ပါပြီ',
                    color: 'teal',
                  });
                }
              }}
              styles={{
                root: { width: 'min(220px, 100%)' },
                ...inputStyles,
                input: {
                  ...inputStyles.input,
                  minHeight: 44,
                  width: '100%',
                },
              }}
            />
          )}

          <ThemeSwitcher />
        </div>

        {/* ============================================================
            TOUCH-FRIENDLY COUNTER CART (Card / Row List)
           ============================================================ */}
        {activeView === 'counter' ? (
          <Paper
            className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border ${activeTheme.panel} ${activeTheme.border}`}
            radius="md"
          >
            <div className="flex items-center justify-between border-b border-gray-700/60 px-4 py-3">
              <Group gap="xs">
                <IconShoppingCart size={20} className="text-cyan-400" />
                <Text fw={700} size="md">
                  အရောင်းခြင်းတောင်း ({cartItems.length} မျိုး)
                </Text>
              </Group>
              {cartItems.length > 0 && (
                <Button
                  size="sm"
                  color="red"
                  variant="light"
                  className="h-10 touch-manipulation active:scale-95"
                  onClick={() => {
                    clearCart();
                    notifications.show({
                      title: 'ခြင်းတောင်း ရှင်းလင်းပြီးပါပြီ 🧹',
                      message: 'ပစ္စည်းအားလုံးကို ဖယ်ရှားလိုက်ပါပြီ',
                      color: 'orange',
                    });
                  }}
                >
                  အားလုံးဖျက်မည်
                </Button>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-3 sm:p-4">
              {cartItems.length === 0 ? (
                <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-3 py-12 text-center text-gray-400">
                  <IconShoppingCart
                    size={52}
                    className="animate-pulse text-gray-500"
                  />
                  <Text size="lg" fw={600}>
                    ခြင်းတောင်းထဲတွင် ပစ္စည်းမရှိသေးပါ
                  </Text>
                  <Text size="sm" className="text-gray-500">
                    Barcode စကန်ဖတ်ပါ သို့မဟုတ် ဘားကုဒ်နံပါတ် ရိုက်ထည့်ပါ
                  </Text>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {cartItems.map((item: ICartItem, index: number) => {
                    const unitLabel =
                      item.saleType === SaleType.WEIGHT ? 'Kg' : 'Pcs';
                    const isLowStock = item.stockQuantity <= 10;

                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${activeTheme.bg} ${activeTheme.border}`}
                      >
                        {/* Left: Index + Product Info */}
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 font-mono text-sm font-bold text-cyan-300">
                            #{index + 1}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Text
                                fw={700}
                                size="md"
                                className={`truncate ${activeTheme.textPrimary}`}
                              >
                                {item.name}
                              </Text>
                              <Badge
                                color={isLowStock ? 'red' : 'gray'}
                                variant={isLowStock ? 'filled' : 'light'}
                                size="sm"
                              >
                                လက်ကျန်: {item.stockQuantity} {unitLabel}
                              </Badge>
                            </div>

                            <Group gap="md" mt={4}>
                              <Text
                                size="xs"
                                className={`font-mono ${activeTheme.textSecondary}`}
                              >
                                {item.barcode}
                              </Text>
                              <Text size="sm" fw={600} className="text-cyan-300">
                                {item.price.toLocaleString()} MMK / {unitLabel}
                              </Text>
                            </Group>
                          </div>
                        </div>

                        {/* Right: 48px Touch Stepper + Subtotal + Remove */}
                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <div className="flex items-center gap-2 select-none">
                            <button
                              type="button"
                              aria-label={`${item.name} အရေအတွက် လျှော့ရန်`}
                              onClick={() =>
                                updateQuantity(item.id, item.quantity - 1)
                              }
                              className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#2e303a] bg-[#16171d] text-white touch-manipulation active:scale-95"
                            >
                              <IconMinus size={20} />
                            </button>

                            <div className="min-w-[82px] rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2.5 text-center font-mono text-base font-bold text-cyan-300">
                              {item.quantity} {unitLabel}
                            </div>

                            <button
                              type="button"
                              aria-label={`${item.name} အရေအတွက် တိုးရန်`}
                              onClick={() =>
                                updateQuantity(item.id, item.quantity + 1)
                              }
                              className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#2e303a] bg-[#16171d] text-white touch-manipulation active:scale-95"
                            >
                              <IconPlus size={20} />
                            </button>
                          </div>

                          <div className="min-w-[110px] text-right">
                            <Text
                              fw={800}
                              size="md"
                              className="font-mono text-[#10b981]"
                            >
                              {item.total.toLocaleString()}
                            </Text>
                            <Text size="11px" className="text-gray-400">
                              MMK
                            </Text>
                          </div>

                          <button
                            type="button"
                            aria-label={`${item.name} ဖယ်ရှားရန်`}
                            onClick={() => removeItem(item.id)}
                            className="flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 touch-manipulation active:scale-95"
                          >
                            <IconTrash size={20} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Paper>
        ) : activeView === 'branch-stocks' ? (
          <BranchStockView currentBranchId={currentBranchId} />
        ) : activeView === 'branch-settings' ? (
          <BranchSettingsView />
        ) : activeView === 'stock-adjustment' ? (
          <StockAdjustmentView currentBranchId={currentBranchId} />
        ) : activeView === 'goods-receiving' ? (
          <GoodsReceivingView currentBranchId={currentBranchId} />
        ) : activeView === 'history' ? (
          <SalesHistoryView
            currentBranchId={currentBranchId}
            activeTheme={{
              panel: 'bg-[#1f2028]',
              border: 'border-[#2e303a]',
              bg: 'bg-[#16171d]',
            }}
          />
        ) : activeView === 'inventory' ? (
          <Paper
            p="xl"
            radius="md"
            className={`min-h-0 min-w-0 flex-1 overflow-auto ${activeTheme.panel} border ${activeTheme.border}`}
            style={{ maxWidth: '800px', margin: '0 auto', width: '100%' }}
          >
            <div className="mb-6">
              <Text size="xl" fw={800} className="text-white">
                NEW PRODUCT ENTRY (ကုန်ပစ္စည်းအသစ် ထည့်သွင်းခြင်း Form)
              </Text>
              <Text size="xs" className="mt-1 text-gray-400">
                လုပ်ငန်းခွင်သုံး စနစ်အတွင်းသို့
                ကုန်ပစ္စည်းအချက်အလက်အသစ်များ အပြီးသတ် သတ်မှတ်သိမ်းဆည်းရန်
                ဖြစ်ပါသည်
              </Text>
            </div>

            <form onSubmit={handleProductSubmit} className="flex flex-col gap-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextInput
                  label="ကုန်ပစ္စည်းအမည်"
                  placeholder="ဥပမာ - Pepsi Can 330ml"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  styles={inputStyles}
                />
                <TextInput
                  label="ဘားကုဒ်နံပါတ် (Barcode)"
                  placeholder="စကန်ဖတ်ပါ သို့မဟုတ် ရိုက်ထည့်ပါ..."
                  required
                  value={prodBarcode}
                  onChange={(e) => setProdBarcode(e.target.value)}
                  styles={{
                    ...inputStyles,
                    input: {
                      ...inputStyles.input,
                      fontSize: '16px',
                      border: '2px solid #00d8ff',
                    },
                  }}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextInput
                  label="SKU ကုဒ်နံပါတ်"
                  placeholder="ဥပမာ - PEPSI-330"
                  required
                  value={prodSku}
                  onChange={(e) => setProdSku(e.target.value)}
                  styles={{
                    ...inputStyles,
                    input: {
                      ...inputStyles.input,
                      fontSize: '16px',
                      border: '2px solid #00d8ff',
                    },
                  }}
                />
                <Select
                  label="ရောင်းချသည့်ပုံစံ (Sale Type)"
                  data={['UNIT', 'WEIGHT']}
                  value={prodSaleType}
                  onChange={(val) => setProdSaleType(val || 'UNIT')}
                  styles={inputStyles}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <NumberInput
                  label="ရင်းဈေး (Cost Price)"
                  placeholder="0 MMK"
                  value={prodCost}
                  onChange={(val) => setProdCost(val || 0)}
                  thousandSeparator=","
                  styles={{
                    ...inputStyles,
                    input: {
                      ...inputStyles.input,
                      fontFamily: 'monospace',
                    },
                  }}
                />
                <NumberInput
                  label="ရောင်းဈေး (Selling Price)"
                  placeholder="0 MMK"
                  value={prodPrice}
                  onChange={(val) => setProdPrice(val || 0)}
                  thousandSeparator=","
                  styles={{
                    ...inputStyles,
                    input: {
                      ...inputStyles.input,
                      fontSize: '16px',
                      border: '2px solid #00d8ff',
                    },
                  }}
                />
                <NumberInput
                  label="အစဦးလက်ကျန်အရေအတွက်"
                  placeholder="0"
                  value={prodStock}
                  onChange={(val) => setProdStock(val || 0)}
                  thousandSeparator=","
                  styles={{
                    ...inputStyles,
                    input: {
                      ...inputStyles.input,
                      fontSize: '16px',
                      border: '2px solid #00d8ff',
                    },
                  }}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label="တိုင်းတာသည့်ယူနစ် (Unit)"
                  placeholder="တိုင်းတာသည့် ယူနစ်ရွေးချယ်ပါ"
                  data={['Pcs', 'Kg', 'Pack', 'Gram', 'Bottle', 'Box']}
                  value={prodUnit}
                  onChange={(val) => setProdUnit(val || 'Pcs')}
                  styles={{
                    ...inputStyles,
                    input: {
                      ...inputStyles.input,
                      fontSize: '16px',
                      border: '2px solid #00d8ff',
                    },
                    label: {
                      color: '#9ca3af',
                      fontWeight: 600,
                      marginBottom: '4px',
                    },
                  }}
                />

                <Select
                  label="ကုန်ပစ္စည်းအုပ်စု (Category)"
                  placeholder={
                    categories.length === 0
                      ? 'Category များအား ဆွဲယူနေပါသည်...'
                      : 'ပစ္စည်းအုပ်စု ရွေးချယ်ပါ'
                  }
                  data={categories.map((cat) => ({
                    value: String(cat.id),
                    label: String(cat.name),
                  }))}
                  value={prodCategoryId}
                  // ✅ [ပြင်ဆင်ချက် ၄] ရှင်းလိုက်ရင် default ပြန်မပေးဘဲ လက်ရှိတန်ဖိုး ထိန်း
                  onChange={(val) => setProdCategoryId(val || prodCategoryId)}
                  styles={{
                    ...inputStyles,
                    input: {
                      ...inputStyles.input,
                      fontSize: '16px',
                      border: '2px solid #00d8ff',
                    },
                    label: {
                      color: '#9ca3af',
                      fontWeight: 600,
                      marginBottom: '4px',
                    },
                  }}
                />
              </div>

              <Divider color="#2e303a" className="my-2" />

              <Group justify="flex-end">
                <Button
                  type="submit"
                  color={activeTheme.badgeColor}
                  size="lg"
                  loading={formLoading}
                  className="h-12 touch-manipulation px-8 font-bold active:scale-95"
                >
                  ကုန်ပစ္စည်းအသစ်သိမ်းဆည်းမည်
                </Button>
              </Group>
            </form>
          </Paper>
        ) : activeView === 'crm' ? (
          <Paper
            p="xl"
            radius="md"
            className={`min-h-0 min-w-0 flex-1 overflow-auto ${activeTheme.panel} border ${activeTheme.border}`}
          >
            <div className="mb-6">
              <Text size="xl" fw={800} className="text-white">
                CUSTOMER RELATIONSHIP MANAGEMENT (CRM & Loyalty)
              </Text>
              <Text size="xs" className="mt-1 text-gray-400">
                ဖောက်သည်အသင်းဝင်များ၏ အချက်အလက်များနှင့်
                သစ္စာစောင့်သိမှုအမှတ်များကို စီမံခန့်ခွဲရန်
              </Text>
            </div>
            <Table verticalSpacing="md" horizontalSpacing="lg" className="min-w-[640px]">
              <Table.Thead className={activeTheme.bg}>
                <Table.Tr>
                  <Table.Th className="text-gray-400">ဖောက်သည်အမည်</Table.Th>
                  <Table.Th className="text-gray-400">ဖုန်းနံပါတ်</Table.Th>
                  <Table.Th className="text-gray-400">အသင်းဝင်အဆင့် (Tier)</Table.Th>
                  <Table.Th className="text-gray-400">
                    စုဆောင်းရရှိထားသော အမှတ် (Points)
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                <Table.Tr className={`border-b ${activeTheme.border}`}>
                  <Table.Td className="font-bold text-white">ဦးမောင်မောင်</Table.Td>
                  <Table.Td className="font-mono text-gray-300">
                    09-912345678
                  </Table.Td>
                  <Table.Td>
                    <Badge color="orange">GOLD MEMBER</Badge>
                  </Table.Td>
                  <Table.Td className="font-mono font-bold text-[#10b981]">
                    1,250 PTS
                  </Table.Td>
                </Table.Tr>
              </Table.Tbody>
            </Table>
          </Paper>
        ) : activeView === 'staff' ? (
          // <Paper
          //   p="xl"
          //   radius="md"
          //   className={`min-h-0 min-w-0 flex-1 overflow-auto ${activeTheme.panel} border ${activeTheme.border}`}
          // >
          //   <div className="mb-6">
          //     <Text size="xl" fw={800} className="text-white">
          //       STAFF MANAGEMENT (ဝန်ထမ်းစီမံခန့်ခွဲမှုစနစ်)
          //     </Text>
          //     <Text size="xs" className="mt-1 text-gray-400">
          //       ကောင်တာဝန်ထမ်းများနှင့် မန်နေဂျာများ၏ တာဝန်ကျချိန်နှင့်
          //       အခြေအနေများကို စစ်ဆေးရန်
          //     </Text>
          //   </div>
          //   <Table verticalSpacing="md" horizontalSpacing="lg" className="min-w-[720px]">
          //     <Table.Thead className={activeTheme.bg}>
          //       <Table.Tr>
          //         <Table.Th className="text-gray-400">
          //           အကောင့်အမည် (Username)
          //         </Table.Th>
          //         <Table.Th className="text-gray-400">ရာထူး (Role)</Table.Th>
          //         <Table.Th className="text-gray-400">တာဝန်ကျချိန် (Shift)</Table.Th>
          //         <Table.Th className="text-gray-400">အခြေအနေ (Status)</Table.Th>
          //       </Table.Tr>
          //     </Table.Thead>
          //     <Table.Tbody>
          //       <Table.Tr className={`border-b ${activeTheme.border}`}>
          //         <Table.Td className="font-bold text-white">
          //           {user.username || 'cashier_01'}
          //         </Table.Td>
          //         <Table.Td>
          //           <Badge color="blue">{user.role || 'CASHIER'}</Badge>
          //         </Table.Td>
          //         <Table.Td className="text-gray-300">
          //           MORNING SHIFT (08:00 - 16:00)
          //         </Table.Td>
          //         <Table.Td>
          //           <Badge color="teal" variant="dot">
          //             Online Active
          //           </Badge>
          //         </Table.Td>
          //       </Table.Tr>
          //     </Table.Tbody>
          //   </Table>
          // </Paper>
          <StaffManagementView />
        ) : activeView === 'z-report' ? (
          <ZReportView
            currentBranchId={currentBranchId}
            currentCashierId={user.id}
          />
        ) : (
          <Paper
            className={`flex flex-1 flex-col items-center justify-center p-12 ${activeTheme.panel} border ${activeTheme.border}`}
            radius="md"
          >
            <IconBox size={64} className="mb-4 text-gray-500" />
            <Text size="xl" className="mb-2 font-bold text-white">
              City Mart {activeView} Module
            </Text>
          </Paper>
        )}
      </main>

      {activeView === 'counter' && (
        <div
          role="separator"
          aria-label="Counter panel အကျယ်ပြောင်းရန်"
          aria-orientation="vertical"
          aria-valuemin={COUNTER_MIN_WIDTH}
          aria-valuemax={getMaxCounterWidth()}
          aria-valuenow={Math.round(counterWidth)}
          aria-valuetext={`${Math.round(counterWidth)} pixels`}
          tabIndex={0}
          className="group hidden w-2.5 shrink-0 cursor-col-resize touch-none select-none items-center justify-center bg-transparent outline-none hover:bg-cyan-500/10 focus-visible:bg-cyan-500/10 lg:flex"
          onPointerDown={(event) => startPanelResize('counter', event)}
          onPointerMove={movePanelResize}
          onPointerUp={stopPanelResize}
          onPointerCancel={stopPanelResize}
          onLostPointerCapture={() => {
            resizeDragRef.current = null;
            setIsResizing(false);
          }}
          onKeyDown={(event) => handleResizeKeyDown('counter', event)}
          onDoubleClick={() => setCounterWidth(COUNTER_DEFAULT_WIDTH)}
        >
          <span className="h-12 w-1 rounded-full bg-[#4b5563] transition-colors group-hover:bg-cyan-400 group-focus-visible:bg-cyan-400" />
        </div>
      )}

      {activeView === 'counter' && (
        <aside
          className={`${activeTheme.panel} flex h-[36vh] min-h-[240px] max-h-[380px] w-full shrink-0
          flex-col justify-between overflow-hidden border-t ${activeTheme.border} p-3 print:hidden
          sm:p-4 lg:h-full lg:min-h-0 lg:max-h-none lg:w-[var(--counter-width)] lg:min-w-0 lg:border-l lg:border-t-0 lg:p-6`}
        >
          <div
            className={`flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-y-contain border-b ${activeTheme.border} pb-4 pr-1`}
          >
            <div>
              <div className="flex min-w-0 items-center gap-3">
                <IconReceipt
                  size={32}
                  className={`${activeTheme.primaryText} shrink-0`}
                />
                <h2 className="m-0 min-w-0 truncate text-xl font-bold text-white xl:text-2xl">
                  City Mart Counter
                </h2>
              </div>
              <p className="m-0 text-sm text-gray-400">
                Touch-Ready POS Counter စနစ်
              </p>
            </div>

            <div
              className={`rounded-lg border ${activeTheme.bg} ${activeTheme.border} p-3`}
            >
              <Text
                size="xs"
                fw={700}
                c="dimmed"
                className="mb-2 uppercase tracking-wider"
              >
                CUSTOMER LOYALTY (မန်ဘာဖောက်သည်)
              </Text>
              {selectedCustomer ? (
                <div className="flex items-center justify-between gap-2 rounded border border-cyan-800 bg-[#1f2028] p-2.5">
                  <div className="flex min-w-0 flex-col truncate pr-2">
                    <Text size="sm" fw="bold" className="truncate text-white">
                      {selectedCustomer.name}
                    </Text>
                    <Text size="11px" className="font-mono text-cyan-400">
                      {selectedCustomer.phone} | {selectedCustomer.tier}
                    </Text>
                  </div>
                  <Button
                    size="sm"
                    color="red"
                    variant="light"
                    className="h-10 touch-manipulation active:scale-95"
                    onClick={() => setSelectedCustomer(null)}
                  >
                    ဖယ်ရှား
                  </Button>
                </div>
              ) : (
                <Button
                  fullWidth
                  variant="light"
                  color="cyan"
                  size="md"
                  className="h-11 touch-manipulation active:scale-[0.98]"
                  onClick={openMemberModal}
                >
                  🔍 မန်ဘာရှာရန် (F4)
                </Button>
              )}
            </div>

            <div className="flex justify-between text-base text-gray-300">
              <span>စုစုပေါင်း ပစ္စည်းအမျိုးအစား:</span>
              <span className="font-bold text-white">{cartItems.length} မျိုး</span>
            </div>

            <div
              className={`flex flex-col rounded-xl border ${activeTheme.bg} ${activeTheme.border} p-4`}
            >
              <span className="text-sm font-semibold tracking-wider text-gray-400">
                TOTAL AMOUNT
              </span>
              <span className="mt-2 font-mono text-3xl font-extrabold text-[#10b981] xl:text-4xl">
                {grandTotal.toLocaleString()}{' '}
                <span className="text-base font-bold">MMK</span>
              </span>
            </div>

            <div className="flex flex-col gap-2 overflow-y-auto overscroll-y-contain">
              <Text
                size="xs"
                fw={700}
                color="red"
                className="flex items-center gap-1 tracking-wider"
              >
                🚨 LOW STOCK NOTIFICATIONS (လက်ကျန်ပြတ်လုနီးပါးစာရင်း)
              </Text>
              {lowStockItems.length === 0 ? (
                <Text size="xs" color="gray" className="mt-1 italic">
                  ပစ္စည်းလက်ကျန်များအားလုံး စိုပြေအဆင်ပြေနေပါသည်
                </Text>
              ) : (
                lowStockItems.map((prod) => (
                  <div
                    key={prod.id}
                    className="flex items-center justify-between rounded-md border border-[#ef444430] bg-[#ef444415] p-2.5"
                  >
                    <div className="flex max-w-[180px] flex-col truncate">
                      <Text size="xs" fw="bold" className="truncate text-white">
                        {prod.name}
                      </Text>
                      <Text size="10px" className="font-mono text-gray-500">
                        {prod.barcode}
                      </Text>
                    </div>
                    <Badge
                      color="red"
                      variant="filled"
                      size="sm"
                      className="font-bold"
                    >
                      Qty: {prod.stockQuantity}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-4">
            <Button
              color={activeTheme.badgeColor}
              size="xl"
              radius="md"
              className="h-14 w-full touch-manipulation text-lg font-bold shadow-lg active:scale-[0.98] xl:h-16 xl:text-xl"
              leftSection={<IconReceipt size={24} />}
              onClick={open}
              disabled={cartItems.length === 0}
            >
              ငွေရှင်းမည် (F2)
            </Button>
          </div>
        </aside>
      )}

      {/* ============================================================
          CHECKOUT MODAL (Quick Cash Buttons + Print Snapshot)
         ============================================================ */}
      <Modal
        opened={opened}
        onClose={close}
        title="အရောင်းစလစ်ဘောက်ချာ (Invoice Receipt)"
        centered
        size="md"
        classNames={{
          content: `${activeTheme.panel} border ${activeTheme.border} ${activeTheme.textPrimary}`,
          header: `${activeTheme.panel} border-b ${activeTheme.border} ${activeTheme.textPrimary}`,
        }}
      >
        <div className="mb-6 flex flex-col gap-4 print:hidden">
          <Select
            label="ငွေပေးချေမှုစနစ်"
            placeholder="ရွေးချယ်ပါ"
            data={['Cash', 'KPay', 'WaveMoney', 'Card']}
            value={paymentMethod}
            onChange={(val) => setPaymentMethod(val || 'Cash')}
            styles={{
              ...inputStyles,
              input: { ...inputStyles.input, minHeight: 46 },
            }}
          />

          <NumberInput
            label="ဝယ်သူပေးငွေ (Cash Received)"
            size="lg"
            min={0}
            value={cashReceived}
            onChange={(val) => setCashReceived(Number(val) || 0)}
            thousandSeparator=","
            suffix=" MMK"
            styles={{
              ...inputStyles,
              input: {
                ...inputStyles.input,
                minHeight: 52,
                fontSize: '20px',
                fontWeight: 700,
                fontFamily: 'monospace',
              },
            }}
          />

          {/* Quick Cash Buttons */}
          <div className="grid grid-cols-3 gap-2 select-none">
            <Button
              type="button"
              size="md"
              variant="light"
              color="teal"
              className="h-12 touch-manipulation font-bold active:scale-95"
              onClick={() => setCashReceived(grandTotal)}
            >
              အတိအကျ
            </Button>
            <Button
              type="button"
              size="md"
              variant="light"
              color="gray"
              className="h-12 touch-manipulation font-bold active:scale-95"
              onClick={() => setCashReceived(0)}
            >
              Reset (0)
            </Button>
            <Button
              type="button"
              size="md"
              variant="light"
              color="cyan"
              className="h-12 touch-manipulation font-mono font-bold active:scale-95"
              onClick={() =>
                setCashReceived(
                  (prev) => (Number(prev) || 0) + QUICK_CASH_DENOMINATIONS[0],
                )
              }
            >
              +1,000
            </Button>
            {QUICK_CASH_DENOMINATIONS.slice(1).map((note) => (
              <Button
                key={note}
                type="button"
                size="md"
                variant="default"
                className="h-12 touch-manipulation font-mono font-bold active:scale-95"
                onClick={() =>
                  setCashReceived((prev) => (Number(prev) || 0) + note)
                }
              >
                +{note.toLocaleString()}
              </Button>
            ))}
          </div>

          <div className="mt-1 flex items-center justify-between rounded-md border border-[#2e303a] bg-[#16171d] p-3.5">
            <span className="font-bold text-gray-400">
              ပြန်အမ်းငွေ (Change Given):
            </span>
            <span
              className={`font-mono text-lg font-extrabold ${
                changeGiven >= 0 ? 'text-emerald-400' : 'text-orange-400'
              }`}
            >
              {changeGiven >= 0
                ? `${changeGiven.toLocaleString()} MMK`
                : 'ငွေမလောက်ပါ'}
            </span>
          </div>

          {(paymentMethod === 'KPay' || paymentMethod === 'WaveMoney') && (
            <Paper
              p="sm"
              radius="md"
              className="mt-2 flex flex-col items-center justify-center border border-gray-200 bg-white p-4"
            >
              <Text
                fw={700}
                size="xs"
                className="mb-3 w-full text-center tracking-wide text-gray-700"
              >
                [ LIVE DIGITAL PAYMENT QR CODE ]
              </Text>
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(
                  `CITYMART-POS|TOTAL:${grandTotal}|METHOD:${paymentMethod}`,
                )}`}
                alt="Digital Payment QR Code"
                style={{
                  width: '180px',
                  height: '180px',
                  objectFit: 'contain',
                  margin: '0 auto',
                }}
                className="my-2 block rounded-md shadow-md"
              />
              <Text
                fw={600}
                size="xs"
                className="mt-2 w-full text-center text-gray-500"
              >
                ကျသင့်ငွေ အတိအကျ - {grandTotal.toLocaleString()} MMK
              </Text>
            </Paper>
          )}
        </div>

        {/* Print Snapshot Receipt Area */}
        <div
          id="receipt-print-area"
          className="mx-auto rounded-lg border border-[#2e303a] bg-[#16171d] p-4 font-mono text-sm leading-relaxed text-gray-200 print:w-[80mm] print:border-none print:bg-white print:p-0 print:text-black"
        >
          <div className="mb-4 text-center">
            <Text size="xl" className="font-extrabold text-white print:text-black">
              CITY MART SUPERMARKET
            </Text>
            <div className="mt-4 border-b border-dashed border-gray-600 pb-2 text-left text-xs">
              <div>
                နေ့ရက် -{' '}
                {receiptSnapshot?.createdAtLabel ||
                  new Date().toLocaleString('en-MM')}
              </div>
              <div className="font-bold text-white print:text-black">
                ဘောက်ချာနံပါတ် -{' '}
                {receiptSnapshot?.invoiceNo ||
                  `INV-${new Date().getFullYear()}-XXXXX`}
              </div>
              <div>
                ငွေရှင်းစနစ် -{' '}
                {receiptSnapshot?.paymentMethod || paymentMethod}
              </div>
              <div>
                ဝန်ထမ်း -{' '}
                {receiptSnapshot?.cashierName ||
                  user.username ||
                  'cashier_01'}
              </div>
              {receiptSnapshot?.customerName && (
                <div>မန်ဘာ - {receiptSnapshot.customerName}</div>
              )}
            </div>
          </div>

          <div className="mb-2 flex flex-col gap-2 border-b border-dashed border-gray-600 pb-2 text-xs">
            <div className="flex justify-between font-bold text-white print:text-black">
              <span className="w-1/2">ပစ္စည်းအမည်</span>
              <span className="w-1/4 text-center">နှုန်း x ရေ</span>
              <span className="w-1/4 text-right">သင့်ငွေ</span>
            </div>
            {(receiptSnapshot?.items || []).map((item) => (
              <div
                key={item.id}
                className="flex justify-between text-gray-300 print:text-black"
              >
                <span className="w-1/2 truncate">{item.name}</span>
                <span className="w-1/4 text-center">
                  {item.price.toLocaleString()} x {item.quantity}
                </span>
                <span className="w-1/4 text-right">
                  {item.total.toLocaleString()}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-1 pt-2 text-xs font-bold">
            <div className="flex justify-between text-white print:text-black">
              <span>စုစုပေါင်း ကျသင့်ငွေ (TOTAL):</span>
              <span>
                {(receiptSnapshot?.grandTotal ?? grandTotal).toLocaleString()} MMK
              </span>
            </div>
            <div className="flex justify-between text-gray-300 print:text-black">
              <span>ပေးငွေ (CASH):</span>
              <span>
                {(
                  receiptSnapshot?.cashReceived ?? Number(cashReceived)
                ).toLocaleString()}{' '}
                MMK
              </span>
            </div>
            <div className="flex justify-between text-emerald-400 print:text-black">
              <span>ပြန်အမ်းငွေ (CHANGE):</span>
              <span>
                {Math.max(
                  0,
                  receiptSnapshot?.changeGiven ?? changeGiven,
                ).toLocaleString()}{' '}
                MMK
              </span>
            </div>
            <div className="mt-4 w-full text-center text-[11px] font-normal italic text-gray-400 print:text-black">
              --- ဝယ်ယူအားပေးမှုကို အထူးကျေးဇူးတင်ပါသည် ---
            </div>
          </div>
        </div>

        <Group className="mt-6 print:hidden" justify="flex-end">
          <Button
            variant="subtle"
            color="gray"
            className="h-12 touch-manipulation active:scale-95"
            onClick={close}
            disabled={loading}
          >
            ပယ်ဖျက်မည်
          </Button>
          <Button
            color="orange"
            className="h-12 touch-manipulation active:scale-95"
            leftSection={<IconPrinter size={18} />}
            onClick={() => {
              setReceiptSnapshot(
                buildReceiptSnapshot(Number(cashReceived), paymentMethod),
              );
              setTimeout(() => {
                window.print();
              }, 40);
              notifications.show({
                title: 'ဒစ်ဂျစ်တယ် PDF စလစ် 🟢',
                message: 'ဘောက်ချာစလစ်အား PDF အဖြစ် ထုတ်ယူရန် အဆင်သင့်ဖြစ်ပါပြီ',
                color: 'orange',
              });
            }}
            disabled={
              cartItems.length === 0 && !receiptSnapshot?.items.length
            }
          >
            PDF ထုတ်မည်
          </Button>
          <Button
            color="teal"
            className="h-12 touch-manipulation font-bold active:scale-95"
            leftSection={<IconPrinter size={18} />}
            onClick={handleFinalCheckout}
            loading={loading}
            disabled={changeGiven < 0 || cartItems.length === 0}
          >
            အပြီးသတ်ငွေရှင်းမည် (Print)
          </Button>
        </Group>
      </Modal>

      {/* Member Search Modal */}
      <Modal
        opened={memberModalOpened}
        onClose={closeMemberModal}
        title={
          <Text fw={700} size="md">
            ဖောက်သည်မန်ဘာ ရှာဖွေရန်
          </Text>
        }
        centered
        trapFocus={true}
        size="sm"
        classNames={{
          content: 'bg-[#1f2028] border border-[#2e303a] text-white',
          header: 'bg-[#1f2028] border-b border-[#2e303a] text-white',
        }}
      >
        <div className="flex flex-col gap-4 py-2">
          <TextInput
            data-autofocus
            placeholder="ဖုန်းနံပါတ် ရိုက်ထည့်ပါ..."
            size="lg"
            value={searchPhone}
            onChange={(e) => setSearchPhone(e.target.value)}
            onKeyDown={async (e) => {
              if (e.key === 'Enter') {
                await searchCustomerByPhone(searchPhone);
                setSearchPhone('');
                closeMemberModal();
              }
            }}
            styles={{
              ...inputStyles,
              input: { ...inputStyles.input, minHeight: 48 },
            }}
          />
          <Group justify="flex-end">
            <Button
              variant="subtle"
              color="gray"
              className="h-11 touch-manipulation active:scale-95"
              onClick={closeMemberModal}
            >
              ပယ်ဖျက်မည်
            </Button>
            <Button
              color="teal"
              className="h-11 touch-manipulation font-bold active:scale-95"
              onClick={async () => {
                await searchCustomerByPhone(searchPhone);
                setSearchPhone('');
                closeMemberModal();
              }}
            >
              ရှာဖွေမည်
            </Button>
          </Group>
        </div>
      </Modal>
    </div>
  );
}