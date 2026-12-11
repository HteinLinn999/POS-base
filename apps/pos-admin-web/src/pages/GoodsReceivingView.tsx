import { useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionIcon,
  Badge,
  Button,
  Divider,
  Group,
  NumberInput,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconPlus,
  IconRotateClockwise,
  IconTrash,
  IconTruckDelivery,
} from '@tabler/icons-react';
import { api } from '../api/axios';
import { useThemeStore } from '../store/useThemeStore';

interface GoodsReceivingViewProps {
  currentBranchId: string;
}

interface ItemRow {
  rowKey: string;
  productId: string;
  quantity: number;
  costPrice: number;
}

interface StockInPayload {
  branchId: string;
  referenceNo: string;
  supplierName: string;
  items: Array<{
    productId: string;
    quantity: number;
    costPrice: number;
  }>;
}

interface ProductOption {
  id: string;
  name: string;
  sku: string;
  cost?: number;
}

function extractProductList(raw: unknown): ProductOption[] {
  if (Array.isArray(raw)) return raw as ProductOption[];
  if (raw && typeof raw === 'object' && 'items' in raw) {
    const items = (raw as { items?: unknown }).items;
    if (Array.isArray(items)) return items as ProductOption[];
  }
  if (raw && typeof raw === 'object' && 'data' in raw) {
    const data = (raw as { data?: unknown }).data;
    if (Array.isArray(data)) return data as ProductOption[];
  }
  return [];
}

export const GoodsReceivingView = ({ currentBranchId }: GoodsReceivingViewProps) => {
  const { theme: activeTheme } = useThemeStore();
  const isDark = activeTheme.mode === 'dark';
  const rowIdRef = useRef(0);

  const createEmptyRow = (): ItemRow => ({
    rowKey: `receiving-row-${rowIdRef.current++}`,
    productId: '',
    quantity: 1,
    costPrice: 0,
  });

  const [referenceNo, setReferenceNo] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [rows, setRows] = useState<ItemRow[]>(() => [createEmptyRow()]);

  const queryClient = useQueryClient();

  const inputStyles = useMemo(
    () => ({
      input: {
        backgroundColor: activeTheme.inputBg,
        color: isDark ? '#ffffff' : '#0f172a',
        border: `1px solid ${isDark ? '#2e303a' : '#e2e8f0'}`,
      },
      label: { color: isDark ? '#9ca3af' : '#374151', fontWeight: 600 },
    }),
    [activeTheme.inputBg, isDark],
  );

  const { data: products = [], isLoading: productsLoading } = useQuery<ProductOption[]>({
    queryKey: ['products', 'receiving-dropdown'],
    queryFn: async () => {
      const response = await api.get('/products', {
        params: { page: 1, limit: 500 },
      });
      return extractProductList(response.data);
    },
  });

  const bulkStockInMutation = useMutation({
    mutationFn: async (payload: StockInPayload) => {
      return api.post('/branch-stocks/bulk-stock-in', payload);
    },
    onSuccess: () => {
      notifications.show({
        title: 'အောင်မြင်ပါသည်',
        message: 'ပစ္စည်းအဝင်စာရင်းများ ဂိုဒေါင်သို့ အောင်မြင်စွာ ဝင်ရောက်သွားပါပြီ',
        color: 'teal',
      });

      queryClient.invalidateQueries({ queryKey: ['branchStocks', currentBranchId] });

      setReferenceNo('');
      setSupplierName('');
      setRows([createEmptyRow()]);
    },
    onError: (error: unknown) => {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'ပစ္စည်းအဝင်စာရင်း သိမ်းဆည်းခြင်း မအောင်မြင်ပါ';

      notifications.show({
        title: 'အမှားအယွင်းရှိပါသည်',
        message,
        color: 'red',
      });
    },
  });

  const handleAddRow = () => {
    setRows((previousRows) => [...previousRows, createEmptyRow()]);
  };

  const handleRemoveRow = (rowKey: string) => {
    setRows((previousRows) => previousRows.filter((row) => row.rowKey !== rowKey));
  };

  const handleResetForm = () => {
    setReferenceNo('');
    setSupplierName('');
    setRows([createEmptyRow()]);
  };

  const handleRowChange = (
    rowKey: string,
    field: 'productId' | 'quantity' | 'costPrice',
    value: string | number | null,
  ) => {
    setRows((previousRows) =>
      previousRows.map((row) => {
        if (row.rowKey !== rowKey) return row;

        switch (field) {
          case 'productId': {
            const selectedId = typeof value === 'string' ? value : '';
            const matchedProduct = products.find((p) => p.id === selectedId);
            return {
              ...row,
              productId: selectedId,
              costPrice:
                matchedProduct?.cost !== undefined
                  ? Number(matchedProduct.cost) || 0
                  : row.costPrice,
            };
          }
          case 'quantity':
            return { ...row, quantity: Math.max(1, Number(value) || 1) };
          case 'costPrice':
            return { ...row, costPrice: Math.max(0, Number(value) || 0) };
          default:
            return row;
        }
      }),
    );
  };

  const duplicateProductIds = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows) {
      if (!row.productId) continue;
      counts.set(row.productId, (counts.get(row.productId) ?? 0) + 1);
    }
    const dupes = new Set<string>();
    for (const [id, count] of counts.entries()) {
      if (count > 1) dupes.add(id);
    }
    return dupes;
  }, [rows]);

  const summary = useMemo(() => {
    let totalQuantity = 0;
    let totalEstimatedCost = 0;
    for (const row of rows) {
      const qty = Number(row.quantity) || 0;
      const cost = Number(row.costPrice) || 0;
      totalQuantity += qty;
      totalEstimatedCost += qty * cost;
    }
    return {
      lineCount: rows.length,
      totalQuantity,
      totalEstimatedCost,
    };
  }, [rows]);

  const handleSubmit = () => {
    if (!currentBranchId || currentBranchId === 'undefined') {
      notifications.show({
        title: 'သတိပေးချက်',
        message: 'လက်ရှိဆိုင်ခွဲကို ရွေးချယ်ပေးပါ။',
        color: 'yellow',
      });
      return;
    }

    if (!referenceNo.trim() || rows.some((row) => !row.productId || row.quantity <= 0)) {
      notifications.show({
        title: 'သတိပေးချက်',
        message: 'PO နံပါတ်နှင့် ကုန်ပစ္စည်း/အရေအတွက်များကို ပြည့်စုံစွာ ဖြည့်စွက်ပါ',
        color: 'yellow',
      });
      return;
    }

    bulkStockInMutation.mutate({
      branchId: currentBranchId,
      referenceNo: referenceNo.trim(),
      supplierName: supplierName.trim(),
      items: rows.map((row) => ({
        productId: row.productId,
        quantity: row.quantity,
        costPrice: row.costPrice,
      })),
    });
  };

  const productOptions = useMemo(
    () =>
      products.map((product) => ({
        value: product.id,
        label: `${product.name} (SKU: ${product.sku})`,
      })),
    [products],
  );

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 p-2 sm:p-4">
      {/* Page Header */}
      <Paper
        p="md"
        radius="md"
        className={`min-w-0 border ${activeTheme.panel} ${activeTheme.border} sm:p-5`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Group gap="sm" wrap="nowrap" align="center">
              <IconTruckDelivery size={26} className="shrink-0 text-cyan-400" />
              <Text size="lg" fw={800} className={`min-w-0 break-words sm:text-xl ${activeTheme.textPrimary}`}>
                ကုန်ပစ္စည်းအဝင်လက်ခံခြင်း (Goods Receiving & PO Stock-In)
              </Text>
            </Group>
            <Text size="xs" className={`mt-1 ${activeTheme.textSecondary}`}>
              ကုန်သွင်းသူ (Supplier) ထံမှ ပစ္စည်းများ ရောက်ရှိလာသည့်အခါ အစုလိုက်အပြုံလိုက် စာရင်းသွင်းရန်
            </Text>
          </div>

          <Button
            variant="subtle"
            color="gray"
            size="sm"
            leftSection={<IconRotateClockwise size={16} />}
            onClick={handleResetForm}
            disabled={bulkStockInMutation.isPending}
          >
            ပြန်ရှင်းမည်
          </Button>
        </div>
      </Paper>

      {/* Purchase Order / Supplier Details */}
      <Paper
        p="md"
        radius="md"
        className={`flex min-w-0 flex-col gap-4 border ${activeTheme.panel} ${activeTheme.border} sm:p-5`}
      >
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
          <TextInput
            label="PO နံပါတ် / ဘေလ်နံပါတ် (Reference No)"
            placeholder="ဥပမာ - PO-2026-001"
            required
            value={referenceNo}
            onChange={(event) => setReferenceNo(event.currentTarget.value)}
            className="min-w-0"
            styles={inputStyles}
          />
          <TextInput
            label="ကုန်သွင်းသူအမည် (Supplier Name)"
            placeholder="ဥပမာ - A One Distribution"
            value={supplierName}
            onChange={(event) => setSupplierName(event.currentTarget.value)}
            className="min-w-0"
            styles={inputStyles}
          />
        </div>
      </Paper>

      {/* Dynamic Items */}
      <Paper
        p="md"
        radius="md"
        className={`flex min-w-0 flex-col gap-4 border ${activeTheme.panel} ${activeTheme.border} sm:p-5`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Group gap="xs">
            <Text fw={700} size="md" className={activeTheme.textPrimary}>
              ဝင်မည့် ကုန်ပစ္စည်းစာရင်းများ
            </Text>
            <Badge variant="light" color="cyan">
              {summary.lineCount} တန်း
            </Badge>
          </Group>

          <Button
            size="sm"
            variant="light"
            color="cyan"
            leftSection={<IconPlus size={16} />}
            onClick={handleAddRow}
            className="w-full sm:w-auto"
          >
            ပစ္စည်းတန်း ထပ်ထည့်ရန်
          </Button>
        </div>

        <Stack gap="sm">
          {rows.map((row, index) => {
            const isDuplicate = Boolean(row.productId && duplicateProductIds.has(row.productId));
            const lineSubtotal = (Number(row.quantity) || 0) * (Number(row.costPrice) || 0);

            return (
              <div
                key={row.rowKey}
                className={`flex min-w-0 flex-col gap-2 rounded-md border p-3 ${activeTheme.bg} ${
                  isDuplicate ? 'border-amber-500/70' : activeTheme.border
                }`}
              >
                <div className="grid min-w-0 grid-cols-1 items-end gap-3 sm:grid-cols-12">
                  <div className="min-w-0 sm:col-span-6">
                    <Select
                      label={index === 0 ? 'ကုန်ပစ္စည်း' : undefined}
                      placeholder={
                        productsLoading ? 'ပစ္စည်းစာရင်း ဆွဲယူနေသည်...' : 'ကုန်ပစ္စည်း ရွေးချယ်ပါ'
                      }
                      data={productOptions}
                      value={row.productId || null}
                      onChange={(value) => handleRowChange(row.rowKey, 'productId', value)}
                      searchable
                      nothingFoundMessage="ပစ္စည်းမတွေ့ပါ"
                      disabled={productsLoading}
                      styles={inputStyles}
                    />
                  </div>

                  <div className="min-w-0 sm:col-span-2">
                    <NumberInput
                      label={index === 0 ? 'အရေအတွက်' : undefined}
                      placeholder="အရေအတွက်"
                      min={1}
                      thousandSeparator=","
                      value={row.quantity}
                      onChange={(value) => handleRowChange(row.rowKey, 'quantity', value)}
                      styles={inputStyles}
                    />
                  </div>

                  <div className="min-w-0 sm:col-span-3">
                    <NumberInput
                      label={index === 0 ? 'ဝယ်ဈေး (Cost)' : undefined}
                      placeholder="ဝယ်ဈေး"
                      min={0}
                      thousandSeparator=","
                      value={row.costPrice}
                      onChange={(value) => handleRowChange(row.rowKey, 'costPrice', value)}
                      styles={inputStyles}
                    />
                  </div>

                  <div className="flex justify-end sm:col-span-1">
                    {rows.length > 1 && (
                      <ActionIcon
                        color="red"
                        variant="subtle"
                        size="lg"
                        aria-label={`ပစ္စည်းတန်း ${index + 1} ဖယ်ရှားရန်`}
                        onClick={() => handleRemoveRow(row.rowKey)}
                      >
                        <IconTrash size={18} />
                      </ActionIcon>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
                  {isDuplicate ? (
                    <Text size="xs" c="orange">
                      ⚠️ ဤကုန်ပစ္စည်းကို အခြားတန်းတစ်ခုတွင်လည်း ထပ်ရွေးထားပါသည်
                    </Text>
                  ) : (
                    <span />
                  )}
                  <Text size="xs" className={`font-mono ${activeTheme.textSecondary}`}>
                    တန်းတစ်ခုစာ ခန့်မှန်းတန်ဖိုး: <strong>{lineSubtotal.toLocaleString()} MMK</strong>
                  </Text>
                </div>
              </div>
            );
          })}
        </Stack>

        <Divider className={activeTheme.border} />

        {/* Summary & Submit */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-4 text-xs sm:text-sm">
            <Text size="sm" className={activeTheme.textSecondary}>
              စုစုပေါင်း အရေအတွက်:{' '}
              <strong className={`font-mono ${activeTheme.textPrimary}`}>
                {summary.totalQuantity.toLocaleString()}
              </strong>
            </Text>
            <Text size="sm" className={activeTheme.textSecondary}>
              ခန့်မှန်း စုစုပေါင်း ဝယ်ဈေး:{' '}
              <strong className="font-mono text-emerald-400">
                {summary.totalEstimatedCost.toLocaleString()} MMK
              </strong>
            </Text>
          </div>

          <Button
            color="cyan"
            size="md"
            onClick={handleSubmit}
            loading={bulkStockInMutation.isPending}
            disabled={bulkStockInMutation.isPending}
            className="w-full sm:w-auto"
          >
            ပစ္စည်းအဝင် အတည်ပြု သိမ်းဆည်းမည်
          </Button>
        </div>
      </Paper>
    </div>
  );
};