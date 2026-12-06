import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  TextInput,
  Paper,
  Text,
  Button,
  Badge,
  ActionIcon,
  Group,
  Modal,
  NumberInput,
  Select,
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
  IconPackages,
} from '@tabler/icons-react';
import { SaleType, UserRole } from '@pos/shared-types';
import {
  useCartStore,
  type ActiveView,
  type ICartItem,
} from './store/useCartStore';

import { LoginView } from './pages/LoginView';
import { RegisterView } from './pages/RegisterView';
import { BranchStockView } from './pages/BranchStockView';
import { BranchSettingsView } from './pages/BranchSettingsView';
import { SalesHistoryView } from './pages/SalesHistoryView';
import { StockAdjustmentView } from './pages/StockAdjustmentView';
import { GoodsReceivingView } from './pages/GoodsReceivingView';
import { ZReportView } from './pages/ZReportView';
import { StaffManagementView } from './pages/StaffManagementView';
import { NewProductView } from './pages/NewProductView';
import { CrmView } from './pages/CrmView';
import { useThemeStore } from './store/useThemeStore';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { getApiErrorMessage } from './services/api.types';

interface AuthUser {
  id: string;
  username: string;
  name?: string;
  role: UserRole | string;
  email?: string;
}

interface IBranchOption {
  id: string;
  name: string;
  code: string;
  address?: string;
}

interface IReceiptItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
  unitLabel: string;
}

interface IReceiptSnapshot {
  invoiceNo: string;
  createdAtLabel: string;
  paymentMethod: string;
  cashierName: string;
  customerName?: string;
  items: IReceiptItem[];
  grandTotal: number;
  cashReceived: number;
  changeGiven: number;
}

type NavGroupKey = 'POS & SALES' | 'INVENTORY' | 'ADMINISTRATION';

interface INavMenuConfig {
  id: ActiveView;
  label: string;
  group: NavGroupKey;
  icon: React.ReactNode;
  roles: UserRole[];
}

const SIDEBAR_DEFAULT_WIDTH = 248;
const SIDEBAR_MIN_WIDTH = 72;
const SIDEBAR_MAX_WIDTH = 340;
const SIDEBAR_LABEL_THRESHOLD = 220;
const COUNTER_DEFAULT_WIDTH = 400;
const COUNTER_MIN_WIDTH = 320;
const COUNTER_MAX_WIDTH = 540;
const MAIN_MIN_WIDTH = 360;
const RESIZE_HANDLE_WIDTH = 10;
const RESIZE_RESERVED_SPACE = MAIN_MIN_WIDTH + RESIZE_HANDLE_WIDTH * 2 + 4;

const QUICK_CASH_DENOMINATIONS = [1000, 5000, 10000, 20000, 50000, 100000];
const PAYMENT_METHODS = ['Cash', 'KPay', 'WaveMoney', 'Card'];
const BRANCH_SCOPED_VIEWS: ActiveView[] = [
  'branch-stocks',
  'history',
  'inventory',
  'counter',
  'stock-adjustment',
  'goods-receiving',
  'z-report',
];

const MENU_GROUPS: NavGroupKey[] = [
  'POS & SALES',
  'INVENTORY',
  'ADMINISTRATION',
];

const MENU_GROUP_LABELS: Record<NavGroupKey, string> = {
  'POS & SALES': 'အရောင်းပိုင်း (POS)',
  INVENTORY: 'ကုန်ပစ္စည်း (Inventory)',
  ADMINISTRATION: 'စီမံခန့်ခွဲမှု (Admin)',
};

const NAV_MENUS: INavMenuConfig[] = [
  // 1. POS & Sales (နေ့စဉ် အရောင်းပိုင်း)
  {
    id: 'counter',
    label: 'အရောင်းကောင်တာ',
    group: 'POS & SALES',
    icon: <IconShoppingCart size={20} />,
    roles: [
      UserRole.SUPER_ADMIN,
      UserRole.ADMIN,
      UserRole.MANAGER,
      UserRole.CASHIER,
    ],
  },
  {
    id: 'history',
    label: 'အရောင်းမှတ်တမ်း',
    group: 'POS & SALES',
    icon: <IconHistory size={20} />,
    roles: [
      UserRole.SUPER_ADMIN,
      UserRole.ADMIN,
      UserRole.MANAGER,
      UserRole.CASHIER,
    ],
  },
  {
    id: 'z-report',
    label: 'နေ့ချုပ်နှင့် Shift ပိတ်ခြင်း',
    group: 'POS & SALES',
    icon: <IconReportMoney size={20} />,
    roles: [
      UserRole.SUPER_ADMIN,
      UserRole.ADMIN,
      UserRole.MANAGER,
      UserRole.CASHIER,
    ],
  },
  {
    id: 'crm',
    label: 'ဖောက်သည်အသင်းဝင် (CRM)',
    group: 'POS & SALES',
    icon: <IconUsers size={20} />,
    roles: [
      UserRole.SUPER_ADMIN,
      UserRole.ADMIN,
      UserRole.MANAGER,
      UserRole.CASHIER,
    ],
  },

  // 2. Inventory (ကုန်ပစ္စည်းနှင့် လက်ကျန်ပိုင်း)
  {
    id: 'branch-stocks',
    label: 'ဆိုင်ခွဲအလိုက် လက်ကျန်',
    group: 'INVENTORY',
    icon: <IconPackages size={20} />,
    roles: [
      UserRole.SUPER_ADMIN,
      UserRole.ADMIN,
      UserRole.MANAGER,
      UserRole.STOCK_KEEPER,
    ],
  },
  {
    id: 'inventory',
    label: 'ကုန်ပစ္စည်းအသစ် ထည့်ရန်',
    group: 'INVENTORY',
    icon: <IconBox size={20} />,
    roles: [
      UserRole.SUPER_ADMIN,
      UserRole.ADMIN,
      UserRole.MANAGER,
      UserRole.STOCK_KEEPER,
    ],
  },
  {
    id: 'goods-receiving',
    label: 'ကုန်ပစ္စည်းအဝင် (PO)',
    group: 'INVENTORY',
    icon: <IconTruckDelivery size={20} />,
    roles: [
      UserRole.SUPER_ADMIN,
      UserRole.ADMIN,
      UserRole.MANAGER,
      UserRole.STOCK_KEEPER,
    ],
  },
  {
    id: 'stock-adjustment',
    label: 'စာရင်းညှိနှိုင်းခြင်း',
    group: 'INVENTORY',
    icon: <IconAdjustments size={20} />,
    roles: [
      UserRole.SUPER_ADMIN,
      UserRole.ADMIN,
      UserRole.MANAGER,
      UserRole.STOCK_KEEPER,
    ],
  },

  // 3. Administration (စီမံခန့်ခွဲမှု အပိုင်း)
  {
    id: 'branch-settings',
    label: 'ဆိုင်ခွဲများ စီမံရန်',
    group: 'ADMINISTRATION',
    icon: <IconBuildingStore size={20} />,
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
  },
  {
    id: 'staff',
    label: 'ဝန်ထမ်းစီမံရန်',
    group: 'ADMINISTRATION',
    icon: <IconUser size={20} />,
    roles: [UserRole.SUPER_ADMIN, UserRole.ADMIN],
  },
  {
    id: 'settings',
    label: 'ဆိုင်ဆက်တင်များ',
    group: 'ADMINISTRATION',
    icon: <IconSettings size={20} />,
    roles: [UserRole.SUPER_ADMIN],
  },
];

type ResizeTarget = 'sidebar' | 'counter';

interface ResizeDragState {
  target: ResizeTarget;
  pointerId: number;
  startX: number;
  startWidth: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

const getAllowedMenusForRole = (role?: string): INavMenuConfig[] => {
  if (!role) return [];
  const normalizedRole = role as UserRole;
  return NAV_MENUS.filter((menu) => menu.roles.includes(normalizedRole));
};

const generateInvoiceNumber = () =>
  `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

export default function App() {
  const { theme: activeTheme } = useThemeStore();
  const isDark = activeTheme.mode === 'dark';

  const inputStyles = useMemo(
    () => ({
      input: {
        backgroundColor: activeTheme.inputBg,
        color: isDark ? '#ffffff' : '#0f172a',
        border: `1px solid ${isDark ? '#2e303a' : '#e2e8f0'}`,
        lineHeight: 1.65,
      },
      label: {
        color: isDark ? '#9ca3af' : '#374151',
        lineHeight: 1.7,
        marginBottom: 4,
      },
    }),
    [activeTheme.inputBg, isDark],
  );

  // Auth & Navigation State
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [isMobileNavOpen, setIsMobileNavOpen] = useState<boolean>(false);

  // Layout & Resizable Split Panel State
  const [sidebarWidth, setSidebarWidth] = useState<number>(SIDEBAR_DEFAULT_WIDTH);
  const [counterWidth, setCounterWidth] = useState<number>(COUNTER_DEFAULT_WIDTH);
  const [isResizing, setIsResizing] = useState<boolean>(false);
  const layoutRef = useRef<HTMLDivElement>(null);
  const resizeDragRef = useRef<ResizeDragState | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isTouchInteractionRef = useRef<boolean>(false);
  const isSidebarExpanded = sidebarWidth >= SIDEBAR_LABEL_THRESHOLD;

  // Counter & Checkout State
  const [barcode, setBarcode] = useState<string>('');
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [loading, setLoading] = useState<boolean>(false);
  const [receiptSnapshot, setReceiptSnapshot] =
    useState<IReceiptSnapshot | null>(null);

  // Modals State
  const [
    checkoutOpened,
    { open: openCheckoutModal, close: closeCheckoutModal },
  ] = useDisclosure(false);
  const [memberModalOpened, { open: openMemberModal, close: closeMemberModal }] =
    useDisclosure(false);
  const [searchPhone, setSearchPhone] = useState<string>('');

  const {
    cartItems,
    addItemByBarcode,
    clearCart,
    submitCheckout,
    activeView,
    setActiveView,
    fetchSalesOrders,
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

  const visibleMenus = useMemo(
    () => getAllowedMenusForRole(user?.role),
    [user?.role],
  );

  useEffect(() => {
    if (!user || visibleMenus.length === 0) return;
    const isAllowed = visibleMenus.some((menu) => menu.id === activeView);
    if (!isAllowed) {
      setActiveView(visibleMenus[0].id);
    }
  }, [user, visibleMenus, activeView, setActiveView]);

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

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setAuthView('login');
    setIsMobileNavOpen(false);
    notifications.show({
      title: 'အကောင့်ထွက်ပြီးပါပြီ 👋',
      message: 'စနစ်မှ အောင်မြင်စွာ ထွက်ခွာလိုက်ပါပြီ',
      color: 'blue',
    });
  }, []);

  useEffect(() => {
    if (user) {
      fetchBranches();
    }
  }, [user, fetchBranches]);

  const branchDropdownData = useMemo(
    () =>
      branches.map((b: IBranchOption) => ({
        value: b.id,
        label: `${b.name} (${b.code})`,
      })),
    [branches],
  );

  useEffect(() => {
    if (
      user &&
      activeView === 'counter' &&
      !checkoutOpened &&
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
  }, [
    user,
    activeView,
    fetchSalesOrders,
    checkoutOpened,
    memberModalOpened,
  ]);

  const handleClearCartWithNotice = useCallback(() => {
    clearCart();
    notifications.show({
      title: 'ခြင်းတောင်း ရှင်းလင်းပြီးပါပြီ 🧹',
      message: 'ခြင်းတောင်းထဲရှိ ပစ္စည်းစာရင်းများအားလုံးကို ရှင်းလင်းလိုက်ပါသည်',
      color: 'orange',
    });
  }, [clearCart]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!user) return;

      if (e.key === 'F2') {
        e.preventDefault();
        if (activeView === 'counter' && cartItems.length > 0) {
          openCheckoutModal();
        }
      } else if (e.key === 'F4') {
        e.preventDefault();
        if (activeView === 'counter') {
          openMemberModal();
        }
      } else if (
        e.key === 'Escape' &&
        !checkoutOpened &&
        !memberModalOpened &&
        activeView === 'counter' &&
        cartItems.length > 0
      ) {
        e.preventDefault();
        handleClearCartWithNotice();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    user,
    activeView,
    cartItems.length,
    checkoutOpened,
    memberModalOpened,
    openCheckoutModal,
    openMemberModal,
    handleClearCartWithNotice,
  ]);

  const grandTotal = useMemo(
    () =>
      cartItems.reduce((sum: number, item: ICartItem) => sum + item.total, 0),
    [cartItems],
  );
  const changeGiven = Number(cashReceived) - grandTotal;

  const buildReceiptSnapshot = useCallback(
    (paidAmount: number, method: string): IReceiptSnapshot => ({
      invoiceNo: generateInvoiceNumber(),
      createdAtLabel: new Date().toLocaleString('en-MM'),
      paymentMethod: method,
      cashierName: user?.username || user?.name || 'cashier',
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
      changeGiven: paidAmount - grandTotal,
    }),
    [cartItems, grandTotal, selectedCustomer, user],
  );

  useEffect(() => {
    if (checkoutOpened) {
      setCashReceived(grandTotal);
      setReceiptSnapshot(buildReceiptSnapshot(grandTotal, paymentMethod));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutOpened]);

  useEffect(() => {
    if (checkoutOpened && cartItems.length > 0) {
      setReceiptSnapshot(buildReceiptSnapshot(Number(cashReceived), paymentMethod));
    }
  }, [
    checkoutOpened,
    cartItems.length,
    cashReceived,
    paymentMethod,
    buildReceiptSnapshot,
  ]);

  const triggerPrintWithDelay = (delayMs = 60) => {
    setTimeout(() => {
      window.print();
    }, delayMs);
  };

  const handleBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = barcode.trim();
    if (!trimmedCode) return;

    try {
      await addItemByBarcode(trimmedCode);
      notifications.show({
        title: 'ပစ္စည်း ထည့်ပြီးပါပြီ',
        message: `Barcode: ${trimmedCode} အား ခြင်းတောင်းထဲ ထည့်သွင်းအောင်မြင်သည်`,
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
      triggerPrintWithDelay(60);

      notifications.show({
        title: 'အရောင်းအောင်မြင်ပါသည်',
        message: 'ဘောက်ချာအား သိမ်းဆည်းပြီး ပရင့်ထုတ်ရန် အဆင်သင့်ဖြစ်ပါပြီ',
        color: 'green',
        icon: <IconReceipt size={16} />,
      });
      closeCheckoutModal();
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

  const handlePrintPdfSlip = () => {
    setReceiptSnapshot(buildReceiptSnapshot(Number(cashReceived), paymentMethod));
    triggerPrintWithDelay(40);
    notifications.show({
      title: 'ဒစ်ဂျစ်တယ် PDF စလစ် 🟢',
      message: 'ဘောက်ချာစလစ်အား PDF အဖြစ် ထုတ်ယူရန် အဆင်သင့်ဖြစ်ပါပြီ',
      color: 'orange',
    });
  };

  const handleMemberSearch = async () => {
    await searchCustomerByPhone(searchPhone);
    setSearchPhone('');
    closeMemberModal();
  };

  // Resizable Split Pane Handlers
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

  const renderActiveView = () => {
    switch (activeView) {
      case 'counter':
        return (
          <Paper
            className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border ${activeTheme.panel} ${activeTheme.border}`}
            radius="md"
          >
            <div
              className={`flex items-center justify-between border-b ${activeTheme.border} px-4 py-3`}
            >
              <Group gap="xs">
                <IconShoppingCart size={20} className="text-cyan-400" />
                <Text
                  fw={700}
                  size="md"
                  className={`leading-[1.7] ${activeTheme.textPrimary}`}
                >
                  အရောင်းခြင်းတောင်း ({cartItems.length} မျိုး)
                </Text>
              </Group>
              {cartItems.length > 0 && (
                <Button
                  size="sm"
                  color="red"
                  variant="light"
                  className="h-10 touch-manipulation leading-[1.6] active:scale-95"
                  onClick={handleClearCartWithNotice}
                >
                  အားလုံးဖျက်မည်
                </Button>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-3 sm:p-4">
              {cartItems.length === 0 ? (
                <div
                  className={`flex h-full min-h-[220px] flex-col items-center justify-center gap-3 py-12 text-center ${activeTheme.textSecondary}`}
                >
                  <IconShoppingCart size={52} className="animate-pulse" />
                  <Text size="lg" fw={600} className="leading-[1.75]">
                    ခြင်းတောင်းထဲတွင် ပစ္စည်းမရှိသေးပါ
                  </Text>
                  <Text size="sm" className="leading-[1.75]">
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
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 font-mono text-sm font-bold text-cyan-300">
                            #{index + 1}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Text
                                fw={700}
                                size="md"
                                className={`leading-[1.7] ${activeTheme.textPrimary}`}
                              >
                                {item.name}
                              </Text>
                              <Badge
                                color={isLowStock ? 'red' : 'gray'}
                                variant={isLowStock ? 'filled' : 'light'}
                                size="sm"
                                styles={{
                                  label: { lineHeight: 1.65, overflow: 'visible' },
                                }}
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
                              <Text size="sm" fw={600} className="text-cyan-400">
                                {item.price.toLocaleString()} MMK / {unitLabel}
                              </Text>
                            </Group>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <div className="flex select-none items-center gap-2">
                            <button
                              type="button"
                              aria-label={`${item.name} အရေအတွက် လျှော့ရန်`}
                              onClick={() =>
                                updateQuantity(item.id, item.quantity - 1)
                              }
                              className={`flex h-12 w-12 touch-manipulation items-center justify-center rounded-xl border ${activeTheme.border} ${activeTheme.panel} ${activeTheme.textPrimary} active:scale-95`}
                            >
                              <IconMinus size={20} />
                            </button>

                            <div className="min-w-[82px] rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2.5 text-center font-mono text-base font-bold text-cyan-400">
                              {item.quantity} {unitLabel}
                            </div>

                            <button
                              type="button"
                              aria-label={`${item.name} အရေအတွက် တိုးရန်`}
                              onClick={() =>
                                updateQuantity(item.id, item.quantity + 1)
                              }
                              className={`flex h-12 w-12 touch-manipulation items-center justify-center rounded-xl border ${activeTheme.border} ${activeTheme.panel} ${activeTheme.textPrimary} active:scale-95`}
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
                            <Text size="11px" className={activeTheme.textSecondary}>
                              MMK
                            </Text>
                          </div>

                          <button
                            type="button"
                            aria-label={`${item.name} ဖယ်ရှားရန်`}
                            onClick={() => removeItem(item.id)}
                            className="flex h-12 w-12 touch-manipulation items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 active:scale-95"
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
        );
      case 'branch-stocks':
        return <BranchStockView currentBranchId={currentBranchId} />;
      case 'branch-settings':
        return <BranchSettingsView />;
      case 'stock-adjustment':
        return <StockAdjustmentView currentBranchId={currentBranchId} />;
      case 'goods-receiving':
        return <GoodsReceivingView currentBranchId={currentBranchId} />;
      case 'history':
        return (
          <SalesHistoryView
            currentBranchId={currentBranchId}
            activeTheme={{
              panel: activeTheme.panel,
              border: activeTheme.border,
              bg: activeTheme.bg,
            }}
          />
        );
      case 'inventory':
        return <NewProductView />;
      case 'crm':
        return <CrmView />;
      case 'staff':
        return <StaffManagementView />;
      case 'z-report':
        return (
          <ZReportView
            currentBranchId={currentBranchId}
            currentCashierId={user?.id || ''}
          />
        );
      default:
        return (
          <Paper
            className={`flex flex-1 flex-col items-center justify-center p-12 ${activeTheme.panel} border ${activeTheme.border}`}
            radius="md"
          >
            <IconBox size={64} className={`mb-4 ${activeTheme.textSecondary}`} />
            <Text size="xl" className={`mb-2 font-bold ${activeTheme.textPrimary}`}>
              City Mart {activeView} Module
            </Text>
          </Paper>
        );
    }
  };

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

  const showLabels = isSidebarExpanded || isMobileNavOpen;

  return (
    <div
      ref={layoutRef}
      style={
        {
          '--sidebar-width': `${sidebarWidth}px`,
          '--counter-width': `${counterWidth}px`,
        } as React.CSSProperties
      }
      className={`relative flex h-dvh min-h-0 w-full min-w-0 flex-col overflow-hidden lg:flex-row ${activeTheme.bg} ${activeTheme.textPrimary} transition-colors duration-300`}
    >
      {isMobileNavOpen && (
        <button
          type="button"
          aria-label="Sidebar ပိတ်ရန်"
          className="fixed inset-0 z-40 touch-manipulation bg-black/60 lg:hidden print:hidden"
          onClick={() => setIsMobileNavOpen(false)}
        />
      )}

      {/* Navigation Sidebar */}
      <nav
        id="primary-sidebar"
        aria-label="Primary navigation"
        className={`${activeTheme.panel} fixed inset-y-0 left-0 z-50 flex h-full w-[min(85vw,300px)] shrink-0 flex-col justify-between overflow-hidden border-r ${activeTheme.border} px-3.5 py-5 transform transition-transform duration-300 ease-in-out print:hidden lg:relative lg:inset-auto lg:z-auto lg:visible lg:translate-x-0 lg:w-[var(--sidebar-width)] ${
          isMobileNavOpen
            ? 'visible translate-x-0'
            : '-translate-x-full invisible lg:visible'
        } ${isSidebarExpanded ? 'lg:px-3.5' : 'lg:px-2'}`}
      >
        <div className="flex h-full min-h-0 w-full flex-1 flex-col gap-4">
          <div
            className={`flex w-full shrink-0 items-center overflow-hidden px-2 ${
              showLabels ? 'justify-start gap-3' : 'justify-center lg:gap-0'
            }`}
          >
            <IconReceipt
              size={32}
              className={`${activeTheme.primaryText} shrink-0`}
            />
            {showLabels && (
              <span
                className={`whitespace-nowrap text-lg font-bold tracking-wide ${activeTheme.textPrimary}`}
              >
                CITY MART
              </span>
            )}
          </div>

          <div
            className={`flex min-h-0 min-w-0 w-full flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto overscroll-y-contain pr-1 ${
              !showLabels ? 'lg:items-center' : ''
            }`}
          >
            {MENU_GROUPS.map((groupKey) => {
              const groupItems = visibleMenus.filter((m) => m.group === groupKey);
              if (groupItems.length === 0) return null;

              return (
                <div
                  key={groupKey}
                  className="flex w-full min-w-0 flex-col gap-1.5"
                >
                  {showLabels && (
                    <Text
                      size="xs"
                      fw={700}
                      className={`px-2.5 py-1 leading-[1.7] tracking-wide ${activeTheme.textSecondary}`}
                    >
                      {MENU_GROUP_LABELS[groupKey]}
                    </Text>
                  )}

                  {groupItems.map((menu) => {
                    const isActive = activeView === menu.id;
                    return (
                      <Button
                        key={menu.id}
                        type="button"
                        aria-label={menu.label}
                        title={!showLabels ? menu.label : undefined}
                        variant={isActive ? 'filled' : 'subtle'}
                        color={isActive ? activeTheme.badgeColor : 'gray'}
                        className="min-h-12 h-auto w-full min-w-0 shrink-0 touch-manipulation active:scale-[0.98]"
                        size="md"
                        leftSection={menu.icon}
                        onClick={() => {
                          setActiveView(menu.id);
                          setIsMobileNavOpen(false);
                        }}
                        styles={{
                          root: {
                            paddingInline: showLabels ? 12 : 0,
                            paddingBlock: showLabels ? 8 : 10,
                          },
                          inner: {
                            justifyContent: showLabels ? 'flex-start' : 'center',
                          },
                          section: {
                            marginInlineEnd: showLabels ? 10 : 0,
                          },
                          label: {
                            display: showLabels ? 'block' : 'none',
                            flex: showLabels ? 1 : '0 0 auto',
                            textAlign: 'left',
                            overflow: 'visible',
                            whiteSpace: 'normal',
                            lineHeight: 1.75,
                            color: isActive
                              ? undefined
                              : 'var(--mantine-color-text)',
                          },
                        }}
                      >
                        {showLabels && (
                          <span className="block text-sm font-medium leading-[1.75]">
                            {menu.label}
                          </span>
                        )}
                      </Button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* User Profile & Logout */}
        <div
          className={`w-full shrink-0 overflow-hidden rounded-lg border ${activeTheme.border} ${activeTheme.bg} p-3 ${
            !showLabels ? 'lg:flex lg:justify-center lg:p-2' : ''
          }`}
        >
          <Group
            gap="xs"
            wrap="nowrap"
            justify={showLabels ? 'space-between' : 'center'}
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
              {showLabels && (
                <div className="flex min-w-0 flex-col">
                  <Text
                    size="xs"
                    className={`font-bold leading-[1.6] ${activeTheme.textPrimary}`}
                  >
                    {user.username || user.name || 'User'}
                  </Text>
                  <Text
                    size="10px"
                    className="font-semibold leading-[1.5] tracking-wider text-cyan-400"
                  >
                    {user.role || UserRole.CASHIER}
                  </Text>
                </div>
              )}
            </Group>
            {showLabels && (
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

      {/* Sidebar Resize Handle */}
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

      {/* Main Content Area */}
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

          {activeView === 'counter' ? (
            <form
              onSubmit={handleBarcodeSubmit}
              className="min-w-0 flex-1 basis-full sm:basis-auto"
            >
              <TextInput
                ref={inputRef}
                leftSection={
                  <IconBarcode
                    size={26}
                    className="animate-pulse text-cyan-400"
                  />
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
          ) : (
            <div className="flex-1">
              <Text
                size="xl"
                className={`font-bold capitalize ${activeTheme.textPrimary}`}
              >
                {activeView} Dashboard
              </Text>
            </div>
          )}

          {BRANCH_SCOPED_VIEWS.includes(activeView) && (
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
                input: { ...inputStyles.input, minHeight: 44, width: '100%' },
              }}
            />
          )}

          <ThemeSwitcher />
        </div>

        {renderActiveView()}
      </main>

      {/* Counter Panel Resize Handle */}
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

      {/* Right Counter Summary & Checkout Sidebar */}
      {activeView === 'counter' && (
        <aside
          className={`${activeTheme.panel} flex h-[36vh] max-h-[380px] min-h-[240px] w-full shrink-0 flex-col justify-between overflow-hidden border-t ${activeTheme.border} p-3 print:hidden sm:p-4 lg:h-full lg:max-h-none lg:min-h-0 lg:w-[var(--counter-width)] lg:min-w-0 lg:border-l lg:border-t-0 lg:p-6`}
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
                <h2
                  className={`m-0 min-w-0 truncate text-xl font-bold ${activeTheme.textPrimary} xl:text-2xl`}
                >
                  City Mart Counter
                </h2>
              </div>
              <p className={`m-0 leading-[1.7] text-sm ${activeTheme.textSecondary}`}>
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
                className="mb-2 leading-[1.6] uppercase tracking-wider"
              >
                CUSTOMER LOYALTY (မန်ဘာဖောက်သည်)
              </Text>
              {selectedCustomer ? (
                <div
                  className={`flex items-center justify-between gap-2 rounded border ${activeTheme.border} ${activeTheme.panel} p-2.5`}
                >
                  <div className="flex min-w-0 flex-col pr-2">
                    <Text
                      size="sm"
                      fw="bold"
                      className={`leading-[1.7] ${activeTheme.textPrimary}`}
                    >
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
                  className="min-h-11 h-auto touch-manipulation py-2 leading-[1.65] active:scale-[0.98]"
                  onClick={openMemberModal}
                >
                  🔍 မန်ဘာရှာရန် (F4)
                </Button>
              )}
            </div>

            <div
              className={`flex justify-between text-base leading-[1.7] ${activeTheme.textSecondary}`}
            >
              <span>စုစုပေါင်း ပစ္စည်းအမျိုးအစား:</span>
              <span className={`font-bold ${activeTheme.textPrimary}`}>
                {cartItems.length} မျိုး
              </span>
            </div>

            <div
              className={`flex flex-col rounded-xl border ${activeTheme.bg} ${activeTheme.border} p-4`}
            >
              <span
                className={`text-sm font-semibold tracking-wider ${activeTheme.textSecondary}`}
              >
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
                className="flex items-center gap-1 leading-[1.7] tracking-wider"
              >
                🚨 LOW STOCK NOTIFICATIONS (လက်ကျန်ပြတ်လုနီးပါးစာရင်း)
              </Text>
              {lowStockItems.length === 0 ? (
                <Text
                  size="xs"
                  className={`mt-1 italic leading-[1.7] ${activeTheme.textSecondary}`}
                >
                  ပစ္စည်းလက်ကျန်များအားလုံး စိုပြေအဆင်ပြေနေပါသည်
                </Text>
              ) : (
                lowStockItems.map((prod) => (
                  <div
                    key={prod.id}
                    className="flex items-center justify-between rounded-md border border-[#ef444430] bg-[#ef444415] p-2.5"
                  >
                    <div className="flex max-w-[180px] flex-col">
                      <Text
                        size="xs"
                        fw="bold"
                        className={`leading-[1.7] ${activeTheme.textPrimary}`}
                      >
                        {prod.name}
                      </Text>
                      <Text
                        size="10px"
                        className={`font-mono ${activeTheme.textSecondary}`}
                      >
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
              className="min-h-14 h-auto w-full touch-manipulation py-3 text-lg font-bold leading-[1.6] shadow-lg active:scale-[0.98] xl:min-h-16 xl:text-xl"
              leftSection={<IconReceipt size={24} />}
              onClick={openCheckoutModal}
              disabled={cartItems.length === 0}
            >
              ငွေရှင်းမည် (F2)
            </Button>
          </div>
        </aside>
      )}

      {/* Checkout & Receipt Modal */}
      <Modal
        opened={checkoutOpened}
        onClose={closeCheckoutModal}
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
            data={PAYMENT_METHODS}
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

          <div className="grid grid-cols-3 gap-2 select-none">
            <Button
              type="button"
              size="md"
              variant="light"
              color="teal"
              className="min-h-12 h-auto touch-manipulation font-bold leading-[1.6] active:scale-95"
              onClick={() => setCashReceived(grandTotal)}
            >
              အတိအကျ
            </Button>
            <Button
              type="button"
              size="md"
              variant="light"
              color="gray"
              className="min-h-12 h-auto touch-manipulation font-bold leading-[1.6] active:scale-95"
              onClick={() => setCashReceived(0)}
            >
              Reset (0)
            </Button>
            <Button
              type="button"
              size="md"
              variant="light"
              color="cyan"
              className="min-h-12 h-auto touch-manipulation font-mono font-bold active:scale-95"
              onClick={() =>
                setCashReceived(
                  (prev) => (Number(prev) || 0) + QUICK_CASH_DENOMINATIONS[0],
                )
              }
            >
              +{QUICK_CASH_DENOMINATIONS[0].toLocaleString()}
            </Button>
            {QUICK_CASH_DENOMINATIONS.slice(1).map((note) => (
              <Button
                key={note}
                type="button"
                size="md"
                variant="default"
                className="min-h-12 h-auto touch-manipulation font-mono font-bold active:scale-95"
                onClick={() =>
                  setCashReceived((prev) => (Number(prev) || 0) + note)
                }
              >
                +{note.toLocaleString()}
              </Button>
            ))}
          </div>

          <div
            className={`mt-1 flex items-center justify-between rounded-md border ${activeTheme.border} ${activeTheme.bg} p-3.5`}
          >
            <span className={`font-bold leading-[1.7] ${activeTheme.textSecondary}`}>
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
                className="mt-2 w-full text-center leading-[1.7] text-gray-500"
              >
                ကျသင့်ငွေ အတိအကျ - {grandTotal.toLocaleString()} MMK
              </Text>
            </Paper>
          )}
        </div>

        {/* Printable Receipt Snapshot */}
        <div
          id="receipt-print-area"
          className={`mx-auto rounded-lg border ${activeTheme.border} ${activeTheme.bg} p-4 font-mono text-sm leading-relaxed ${activeTheme.textPrimary} print:w-[80mm] print:border-none print:bg-white print:p-0 print:text-black`}
        >
          <div className="mb-4 text-center">
            <Text size="xl" className="font-extrabold print:text-black">
              CITY MART SUPERMARKET
            </Text>
            <div className="mt-4 border-b border-dashed border-gray-600 pb-2 text-left text-xs leading-[1.8]">
              <div>
                နေ့ရက် -{' '}
                {receiptSnapshot?.createdAtLabel ||
                  new Date().toLocaleString('en-MM')}
              </div>
              <div className="font-bold print:text-black">
                ဘောက်ချာနံပါတ် -{' '}
                {receiptSnapshot?.invoiceNo || generateInvoiceNumber()}
              </div>
              <div>
                ငွေရှင်းစနစ် - {receiptSnapshot?.paymentMethod || paymentMethod}
              </div>
              <div>
                ဝန်ထမ်း -{' '}
                {receiptSnapshot?.cashierName || user.username || 'cashier'}
              </div>
              {receiptSnapshot?.customerName && (
                <div>မန်ဘာ - {receiptSnapshot.customerName}</div>
              )}
            </div>
          </div>

          <div className="mb-2 flex flex-col gap-2 border-b border-dashed border-gray-600 pb-2 text-xs leading-[1.75]">
            <div className="flex justify-between font-bold print:text-black">
              <span className="w-1/2">ပစ္စည်းအမည်</span>
              <span className="w-1/4 text-center">နှုန်း x ရေ</span>
              <span className="w-1/4 text-right">သင့်ငွေ</span>
            </div>
            {(receiptSnapshot?.items || []).map((item) => (
              <div
                key={item.id}
                className="flex justify-between print:text-black"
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

          <div className="flex flex-col gap-1.5 pt-2 text-xs font-bold leading-[1.75]">
            <div className="flex justify-between print:text-black">
              <span>စုစုပေါင်း ကျသင့်ငွေ (TOTAL):</span>
              <span>
                {(receiptSnapshot?.grandTotal ?? grandTotal).toLocaleString()} MMK
              </span>
            </div>
            <div className="flex justify-between print:text-black">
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
            <div className="mt-4 w-full text-center text-[11px] font-normal italic leading-[1.7] print:text-black">
              --- ဝယ်ယူအားပေးမှုကို အထူးကျေးဇူးတင်ပါသည် ---
            </div>
          </div>
        </div>

        <Group className="mt-6 print:hidden" justify="flex-end">
          <Button
            variant="subtle"
            color="gray"
            className="min-h-12 h-auto touch-manipulation leading-[1.6] active:scale-95"
            onClick={closeCheckoutModal}
            disabled={loading}
          >
            ပယ်ဖျက်မည်
          </Button>
          <Button
            color="orange"
            className="min-h-12 h-auto touch-manipulation leading-[1.6] active:scale-95"
            leftSection={<IconPrinter size={18} />}
            onClick={handlePrintPdfSlip}
            disabled={cartItems.length === 0 && !receiptSnapshot?.items.length}
          >
            PDF ထုတ်မည်
          </Button>
          <Button
            color="teal"
            className="min-h-12 h-auto touch-manipulation font-bold leading-[1.6] active:scale-95"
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
          <Text fw={700} size="md" className="leading-[1.7]">
            ဖောက်သည်မန်ဘာ ရှာဖွေရန်
          </Text>
        }
        centered
        trapFocus={true}
        size="sm"
        classNames={{
          content: `${activeTheme.panel} border ${activeTheme.border} ${activeTheme.textPrimary}`,
          header: `${activeTheme.panel} border-b ${activeTheme.border} ${activeTheme.textPrimary}`,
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
                await handleMemberSearch();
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
              className="min-h-11 h-auto touch-manipulation leading-[1.6] active:scale-95"
              onClick={closeMemberModal}
            >
              ပယ်ဖျက်မည်
            </Button>
            <Button
              color="teal"
              className="min-h-11 h-auto touch-manipulation font-bold leading-[1.6] active:scale-95"
              onClick={handleMemberSearch}
            >
              ရှာဖွေမည်
            </Button>
          </Group>
        </div>
      </Modal>
    </div>
  );
}
