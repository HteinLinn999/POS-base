import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  TextInput,
  Paper,
  Text,
  Button,
  Group,
  NumberInput,
  Select,
  Table,
  Badge,
  ActionIcon,
  Modal,
  Checkbox,
  Loader,
  Stack,
  Divider,
  Pagination,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconEdit,
  IconTrash,
  IconSearch,
  IconRefresh,
  IconPlus,
  IconEye,
  IconChevronsLeft,
  IconChevronLeft,
  IconChevronRight,
  IconChevronsRight,
  IconX,
} from '@tabler/icons-react';
import { getApiErrorMessage } from '../services/api.types';
import {
  productService,
  type ProductRecord,
  type CreateProductPayload,
} from '../services/productService';
import { useCartStore } from '../store/useCartStore';
import { useThemeStore } from '../store/useThemeStore';

const PAGE_SIZE = 10;
const PRODUCT_UNITS = ['Pcs', 'Kg', 'Pack', 'Gram', 'Bottle', 'Box'];
const SALE_TYPES = ['UNIT', 'WEIGHT'];

interface ProductFormState {
  name: string;
  barcode: string;
  sku: string;
  price: number | '';
  cost: number | '';
  stockQuantity: number | '';
  saleType: string;
  unitOfMeasurement: string;
  categoryId: string;
  isAlcohol: boolean;
  expiryDate: string;
}

const createInitialForm = (defaultCategoryId = ''): ProductFormState => ({
  name: '',
  barcode: '',
  sku: '',
  price: '',
  cost: '',
  stockQuantity: '',
  saleType: 'UNIT',
  unitOfMeasurement: 'Pcs',
  categoryId: defaultCategoryId,
  isAlcohol: false,
  expiryDate: '',
});

export function NewProductView() {
  const { theme: activeTheme } = useThemeStore();
  const isDark = activeTheme.mode === 'dark';
  const { categories, fetchCategories } = useCartStore();

  const defaultCategoryId = categories[0]?.id ? String(categories[0].id) : '';

  // Create Modal & Form State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(() =>
    createInitialForm(defaultCategoryId),
  );
  const [creating, setCreating] = useState(false);

  // Product Details Modal State
  const [detailProduct, setDetailProduct] = useState<ProductRecord | null>(null);

  // List / Search / Filter / Pagination State
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [listLoading, setListLoading] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState<string>('ALL');
  const [filterSaleType, setFilterSaleType] = useState<string>('ALL');

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Edit Modal State
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(null);
  const [editForm, setEditForm] = useState<ProductFormState>(() =>
    createInitialForm(defaultCategoryId),
  );
  const [updating, setUpdating] = useState(false);

  // Delete Confirm Modal State
  const [deletingProduct, setDeletingProduct] = useState<ProductRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const modalStyles = useMemo(
    () => ({
      content: {
        backgroundColor: isDark ? '#1f2028' : '#ffffff',
        color: isDark ? '#ffffff' : '#0f172a',
      },
      header: {
        backgroundColor: isDark ? '#1f2028' : '#ffffff',
      },
    }),
    [isDark],
  );

  const categoryOptions = useMemo(
    () =>
      categories.map((cat) => ({
        value: String(cat.id),
        label: String(cat.name),
      })),
    [categories],
  );

  const filterCategoryOptions = useMemo(
    () => [{ value: 'ALL', label: 'အုပ်စုအားလုံး (All)' }, ...categoryOptions],
    [categoryOptions],
  );

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categories) {
      map.set(String(cat.id), String(cat.name));
    }
    return map;
  }, [categories]);

  const loadProducts = useCallback(
    async (targetPage = page) => {
      setListLoading(true);
      try {
        const res = await productService.getAll({
          search: appliedSearch,
          categoryId: filterCategoryId,
          saleType: filterSaleType,
          page: targetPage,
          limit: PAGE_SIZE,
        });
        setProducts(res.items);
        setTotal(res.total);
        setPage(res.page);
        setTotalPages(res.totalPages);
      } catch (error: unknown) {
        notifications.show({
          title: 'စာရင်းဆွဲယူမှု မအောင်မြင်ပါ ❌',
          message: getApiErrorMessage(error, 'ကုန်ပစ္စည်းစာရင်း ခေါ်ယူ၍ မရပါ'),
          color: 'red',
        });
      } finally {
        setListLoading(false);
      }
    },
    [page, appliedSearch, filterCategoryId, filterSaleType],
  );

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    void loadProducts(page);
  }, [loadProducts, page]);

  useEffect(() => {
    if (defaultCategoryId) {
      setForm((prev) =>
        prev.categoryId ? prev : { ...prev, categoryId: defaultCategoryId },
      );
    }
  }, [defaultCategoryId]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setFilterCategoryId('ALL');
    setFilterSaleType('ALL');
    setPage(1);
  };

  const openCreateModal = () => {
    setForm(createInitialForm(form.categoryId || defaultCategoryId));
    setCreateModalOpen(true);
  };

  const validateAndBuildPayload = (
    state: ProductFormState,
  ): CreateProductPayload | null => {
    if (!state.name.trim() || !state.barcode.trim() || !state.sku.trim()) {
      notifications.show({
        title: 'ဖြည့်စွက်ရန် လိုအပ်ပါသည်',
        message: 'အမည်၊ ဘားကုဒ် နှင့် SKU ကုဒ်များအား ဖြည့်စွက်ပါ',
        color: 'orange',
      });
      return null;
    }

    if (!state.categoryId) {
      notifications.show({
        title: 'ကုန်ပစ္စည်းအုပ်စု ရွေးချယ်ရန် လိုအပ်ပါသည်',
        message: 'Category များ မရောက်သေးပါက ခဏစောင့်ပြီး ပြန်ကြိုးစားပါ',
        color: 'orange',
      });
      return null;
    }

    const payload: CreateProductPayload = {
      name: state.name.trim(),
      barcode: state.barcode.trim(),
      sku: state.sku.trim(),
      price: Number(state.price) || 0,
      cost: Number(state.cost) || 0,
      stockQuantity: Number(state.stockQuantity) || 0,
      saleType: state.saleType,
      unitOfMeasurement: state.unitOfMeasurement,
      categoryId: state.categoryId,
      isAlcohol: state.isAlcohol,
    };

    if (state.expiryDate.trim()) {
      payload.expiryDate = new Date(state.expiryDate.trim()).toISOString();
    }

    return payload;
  };

  // CREATE
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = validateAndBuildPayload(form);
    if (!payload) return;

    setCreating(true);
    try {
      await productService.create(payload);
      notifications.show({
        title: 'သိမ်းဆည်းပြီးပါပြီ 🟢',
        message: `ကုန်ပစ္စည်း: ${payload.name} အား ဒေတာဘေ့စ်ထဲသို့ ထည့်သွင်းပြီးပါပြီ`,
        color: 'teal',
      });
      setCreateModalOpen(false);
      setForm(createInitialForm(form.categoryId || defaultCategoryId));
      setPage(1);
      await loadProducts(1);
    } catch (error: unknown) {
      notifications.show({
        title: 'သိမ်းဆည်းမှု မအောင်မြင်ပါ ❌',
        message: getApiErrorMessage(error, 'ပစ္စည်းအသစ်ဆောက်မှု ကျရှုံးပါသည်'),
        color: 'red',
      });
    } finally {
      setCreating(false);
    }
  };

  // OPEN EDIT MODAL
  const openEditModal = (item: ProductRecord) => {
    setDetailProduct(null);
    setEditingProduct(item);
    setEditForm({
      name: item.name,
      barcode: item.barcode,
      sku: item.sku,
      price: Number(item.price) || 0,
      cost: Number(item.cost) || 0,
      stockQuantity: Number(item.stockQuantity) || 0,
      saleType: String(item.saleType || 'UNIT'),
      unitOfMeasurement: item.unitOfMeasurement || 'Pcs',
      categoryId: String(item.categoryId || defaultCategoryId),
      isAlcohol: Boolean(item.isAlcohol),
      expiryDate: item.expiryDate ? String(item.expiryDate).slice(0, 10) : '',
    });
  };

  // UPDATE
  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const payload = validateAndBuildPayload(editForm);
    if (!payload) return;

    setUpdating(true);
    try {
      await productService.update(editingProduct.id, payload);
      notifications.show({
        title: 'ပြင်ဆင်ပြီးပါပြီ 🟢',
        message: `ကုန်ပစ္စည်း: ${payload.name} ကို အောင်မြင်စွာ ပြင်ဆင်ပြီးပါပြီ`,
        color: 'teal',
      });
      setEditingProduct(null);
      await loadProducts(page);
    } catch (error: unknown) {
      notifications.show({
        title: 'ပြင်ဆင်မှု မအောင်မြင်ပါ ❌',
        message: getApiErrorMessage(error, 'ကုန်ပစ္စည်း ပြင်ဆင်ခြင်း ကျရှုံးပါသည်'),
        color: 'red',
      });
    } finally {
      setUpdating(false);
    }
  };

  // DELETE
  const handleConfirmDelete = async () => {
    if (!deletingProduct) return;

    setDeleting(true);
    try {
      await productService.remove(deletingProduct.id);
      notifications.show({
        title: 'ဖျက်ပြီးပါပြီ 🗑️',
        message: `ကုန်ပစ္စည်း: ${deletingProduct.name} ကို ဖျက်လိုက်ပါပြီ`,
        color: 'teal',
      });
      setDeletingProduct(null);
      const nextPage = products.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      await loadProducts(nextPage);
    } catch (error: unknown) {
      notifications.show({
        title: 'ဖျက်ခြင်း မအောင်မြင်ပါ ❌',
        message: getApiErrorMessage(error, 'ကုန်ပစ္စည်း ဖျက်ခြင်း ကျရှုံးပါသည်'),
        color: 'red',
      });
    } finally {
      setDeleting(false);
    }
  };

  const renderFormFields = (
    state: ProductFormState,
    setState: React.Dispatch<React.SetStateAction<ProductFormState>>,
    options: { showStockInput?: boolean } = {},
  ) => (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextInput
          label="ကုန်ပစ္စည်းအမည်"
          placeholder="ဥပမာ - Pepsi Can 330ml"
          required
          value={state.name}
          onChange={(e) =>
            setState((prev) => ({ ...prev, name: e.currentTarget.value }))
          }
          styles={inputStyles}
        />
        <TextInput
          label="ဘားကုဒ်နံပါတ် (Barcode)"
          placeholder="စကန်ဖတ်ပါ သို့မဟုတ် ရိုက်ထည့်ပါ..."
          required
          value={state.barcode}
          onChange={(e) =>
            setState((prev) => ({ ...prev, barcode: e.currentTarget.value }))
          }
          styles={inputStyles}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextInput
          label="SKU ကုဒ်နံပါတ်"
          placeholder="ဥပမာ - PEPSI-330"
          required
          value={state.sku}
          onChange={(e) =>
            setState((prev) => ({ ...prev, sku: e.currentTarget.value }))
          }
          styles={inputStyles}
        />
        <Select
          label="ရောင်းချသည့်ပုံစံ (Sale Type)"
          data={SALE_TYPES}
          value={state.saleType}
          onChange={(val) =>
            setState((prev) => ({ ...prev, saleType: val || 'UNIT' }))
          }
          styles={inputStyles}
        />
      </div>

      <div
        className={`grid grid-cols-1 gap-4 ${
          options.showStockInput ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
        }`}
      >
        <NumberInput
          label="ရင်းဈေး (Cost Price)"
          placeholder="0 MMK"
          min={0}
          value={state.cost}
          onChange={(val) =>
            setState((prev) => ({
              ...prev,
              cost: typeof val === 'number' ? val : '',
            }))
          }
          thousandSeparator=","
          styles={inputStyles}
        />
        <NumberInput
          label="ရောင်းဈေး (Selling Price)"
          placeholder="0 MMK"
          min={0}
          value={state.price}
          onChange={(val) =>
            setState((prev) => ({
              ...prev,
              price: typeof val === 'number' ? val : '',
            }))
          }
          thousandSeparator=","
          styles={inputStyles}
        />
        {options.showStockInput && (
          <NumberInput
            label="အစဦးလက်ကျန်အရေအတွက်"
            placeholder="0"
            min={0}
            value={state.stockQuantity}
            onChange={(val) =>
              setState((prev) => ({
                ...prev,
                stockQuantity: typeof val === 'number' ? val : '',
              }))
            }
            thousandSeparator=","
            styles={inputStyles}
          />
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          label="တိုင်းတာသည့်ယူနစ် (Unit)"
          data={PRODUCT_UNITS}
          value={state.unitOfMeasurement}
          onChange={(val) =>
            setState((prev) => ({ ...prev, unitOfMeasurement: val || 'Pcs' }))
          }
          styles={inputStyles}
        />
        <Select
          label="ကုန်ပစ္စည်းအုပ်စု (Category)"
          placeholder={
            categories.length === 0 ? 'Category ဆွဲယူနေပါသည်...' : 'အုပ်စု ရွေးချယ်ပါ'
          }
          data={categoryOptions}
          value={state.categoryId || null}
          onChange={(val) =>
            setState((prev) => ({ ...prev, categoryId: val || prev.categoryId }))
          }
          styles={inputStyles}
        />
      </div>

      <TextInput
        type="date"
        label="သက်တမ်းကုန်ရက် (Expiry Date)"
        value={state.expiryDate}
        onChange={(e) =>
          setState((prev) => ({ ...prev, expiryDate: e.currentTarget.value }))
        }
        styles={inputStyles}
      />

      <Checkbox
        label="အရက်/အသက်ကန့်သတ် ကုန်ပစ္စည်း (Age-restricted / Alcohol)"
        checked={state.isAlcohol}
        onChange={(e) =>
          setState((prev) => ({ ...prev, isAlcohol: e.currentTarget.checked }))
        }
        styles={{ label: { color: isDark ? '#d1d5db' : '#374151' } }}
      />
    </div>
  );

  const startItem = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(total, page * PAGE_SIZE);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 p-2 sm:p-4">
      <Paper
        p="xl"
        radius="md"
        className={`${activeTheme.panel} border ${activeTheme.border}`}
      >
        {/* Header + Create Button */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Text size="xl" fw={800} className={activeTheme.textPrimary}>
              PRODUCT MANAGEMENT ({total} မျိုး)
            </Text>
            <Text size="xs" className={`mt-1 ${activeTheme.textSecondary}`}>
              စာမျက်နှာတစ်ခုလျှင် ကုန်ပစ္စည်း {PAGE_SIZE} ခုစီ · Backend Search & Filter
            </Text>
          </div>

          <Button
            color={activeTheme.badgeColor}
            leftSection={<IconPlus size={18} />}
            onClick={openCreateModal}
            className="font-bold"
          >
            ကုန်ပစ္စည်းအသစ်ထည့်မည်
          </Button>
        </div>

        {/* BALANCED SEARCH & FILTER BAR */}
        <form
          onSubmit={handleSearchSubmit}
          className={`mb-5 rounded-lg border p-3.5 ${activeTheme.bg} ${activeTheme.border}`}
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <TextInput
                label="ရှာဖွေရန် (အမည် / Barcode / SKU)"
                placeholder="ကုန်ပစ္စည်းအမည် သို့မဟုတ် Barcode..."
                leftSection={<IconSearch size={16} />}
                value={searchInput}
                onChange={(e) => setSearchInput(e.currentTarget.value)}
                styles={inputStyles}
              />
            </div>

            <div className="md:col-span-3">
              <Select
                label="ကုန်ပစ္စည်းအုပ်စု (Category)"
                data={filterCategoryOptions}
                value={filterCategoryId}
                onChange={(val) => {
                  setFilterCategoryId(val || 'ALL');
                  setPage(1);
                }}
                styles={inputStyles}
              />
            </div>

            <div className="md:col-span-2">
              <Select
                label="ရောင်းချပုံစံ"
                data={[
                  { value: 'ALL', label: 'အားလုံး' },
                  { value: 'UNIT', label: 'UNIT' },
                  { value: 'WEIGHT', label: 'WEIGHT' },
                ]}
                value={filterSaleType}
                onChange={(val) => {
                  setFilterSaleType(val || 'ALL');
                  setPage(1);
                }}
                styles={inputStyles}
              />
            </div>

            <div className="md:col-span-2">
              <Group gap="xs" wrap="nowrap" justify="flex-end">
                <Button
                  type="submit"
                  color={activeTheme.badgeColor}
                  leftSection={<IconSearch size={15} />}
                  className="flex-1"
                >
                ရှာ  
                </Button>
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  size="lg"
                  onClick={handleResetFilters}
                  title="Filter ရှင်းရန်"
                >
                  <IconX size={17} />
                </ActionIcon>
                <ActionIcon
                  variant="light"
                  color={activeTheme.badgeColor}
                  size="lg"
                  onClick={() => void loadProducts(page)}
                  title="ပြန်လည်ဆွဲယူရန်"
                >
                  <IconRefresh size={17} />
                </ActionIcon>
              </Group>
            </div>
          </div>
        </form>

        {/* TABLE */}
        {listLoading ? (
          <div className="flex justify-center py-12">
            <Loader color={activeTheme.badgeColor} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table
              verticalSpacing="sm"
              horizontalSpacing="md"
              highlightOnHover
              className="min-w-[820px]"
            >
              <Table.Thead className={activeTheme.bg}>
                <Table.Tr>
                  <Table.Th className={activeTheme.textSecondary}>Barcode / SKU</Table.Th>
                  <Table.Th className={activeTheme.textSecondary}>ကုန်ပစ္စည်းအမည်</Table.Th>
                  <Table.Th className={activeTheme.textSecondary}>အုပ်စု</Table.Th>
                  <Table.Th className={activeTheme.textSecondary}>ရင်းဈေး</Table.Th>
                  <Table.Th className={activeTheme.textSecondary}>ရောင်းဈေး</Table.Th>
                  <Table.Th className={activeTheme.textSecondary}>လက်ကျန်</Table.Th>
                  <Table.Th className={`text-right ${activeTheme.textSecondary}`}>
                    လုပ်ဆောင်ချက်
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {products.length === 0 ? (
                  <Table.Tr>
                    <Table.Td
                      colSpan={7}
                      className={`py-10 text-center ${activeTheme.textMuted}`}
                    >
                      ကိုက်ညီသော ကုန်ပစ္စည်း မတွေ့ရှိပါ။
                    </Table.Td>
                  </Table.Tr>
                ) : (
                  products.map((item) => (
                    <Table.Tr key={item.id} className={`border-b ${activeTheme.border}`}>
                      <Table.Td className="font-mono text-xs">
                        <div className={activeTheme.textPrimary}>{item.barcode}</div>
                        <div className={activeTheme.textMuted}>{item.sku}</div>
                      </Table.Td>
                      <Table.Td className={`font-semibold ${activeTheme.textPrimary}`}>
                        {item.name}
                      </Table.Td>
                      <Table.Td>
                        <Badge variant="light" color={activeTheme.badgeColor}>
                          {item.category?.name ||
                            categoryNameMap.get(item.categoryId) ||
                            '-'}
                        </Badge>
                      </Table.Td>
                      <Table.Td className={`font-mono ${activeTheme.textSecondary}`}>
                        {Number(item.cost).toLocaleString()} MMK
                      </Table.Td>
                      <Table.Td className="font-mono font-bold text-[#10b981]">
                        {Number(item.price).toLocaleString()} MMK
                      </Table.Td>
                      <Table.Td className={`font-mono ${activeTheme.textPrimary}`}>
                        {Number(item.stockQuantity).toLocaleString()} {item.unitOfMeasurement}
                      </Table.Td>
                      <Table.Td className="text-right">
                        <Group gap="xs" justify="flex-end" wrap="nowrap">
                          <ActionIcon
                            variant="light"
                            color="gray"
                            onClick={() => setDetailProduct(item)}
                            title="အသေးစိတ်ကြည့်ရန်"
                          >
                            <IconEye size={16} />
                          </ActionIcon>
                          <ActionIcon
                            variant="light"
                            color="cyan"
                            onClick={() => openEditModal(item)}
                            title="ပြင်ဆင်ရန်"
                          >
                            <IconEdit size={16} />
                          </ActionIcon>
                          <ActionIcon
                            variant="light"
                            color="red"
                            onClick={() => setDeletingProduct(item)}
                            title="ဖျက်ရန်"
                          >
                            <IconTrash size={16} />
                          </ActionIcon>
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ))
                )}
              </Table.Tbody>
            </Table>
          </div>
        )}

        {/* CLEAN PAGINATION BAR (First, Previous, Page Numbers, Next, Last) */}
        <div
          className={`mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between ${activeTheme.border}`}
        >
          <Text size="xs" className={activeTheme.textSecondary}>
            ပြသနေသော အရေအတွက်: <strong>{startItem}</strong> - <strong>{endItem}</strong> / စုစုပေါင်း{' '}
            <strong>{total}</strong> ခု (Page {page} of {totalPages})
          </Text>

          <Group gap="xs" wrap="wrap">
            <Button
              variant="default"
              size="xs"
              disabled={page <= 1 || listLoading}
              leftSection={<IconChevronsLeft size={14} />}
              onClick={() => setPage(1)}
            >
              First
            </Button>

            <Button
              variant="default"
              size="xs"
              disabled={page <= 1 || listLoading}
              leftSection={<IconChevronLeft size={14} />}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>

            <Pagination
              total={totalPages}
              value={page}
              onChange={(nextPage) => setPage(nextPage)}
              withControls={false}
              size="sm"
              color={activeTheme.badgeColor}
              disabled={listLoading}
            />

            <Button
              variant="default"
              size="xs"
              disabled={page >= totalPages || listLoading}
              rightSection={<IconChevronRight size={14} />}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>

            <Button
              variant="default"
              size="xs"
              disabled={page >= totalPages || listLoading}
              rightSection={<IconChevronsRight size={14} />}
              onClick={() => setPage(totalPages)}
            >
              Last
            </Button>
          </Group>
        </div>
      </Paper>

      {/* 1. CREATE PRODUCT MODAL */}
      <Modal
        opened={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title={<Text fw={700}>ကုန်ပစ္စည်းအသစ် ထည့်သွင်းရန်</Text>}
        centered
        size="lg"
        styles={modalStyles}
      >
        <form onSubmit={(e) => void handleCreateSubmit(e)} className="flex flex-col gap-4">
          {renderFormFields(form, setForm, { showStockInput: true })}
          <Group justify="flex-end" mt="md">
            <Button
              variant="subtle"
              color="gray"
              onClick={() => setCreateModalOpen(false)}
            >
              မလုပ်တော့ပါ
            </Button>
            <Button
              type="submit"
              color={activeTheme.badgeColor}
              loading={creating}
              leftSection={<IconPlus size={16} />}
            >
              သိမ်းဆည်းမည်
            </Button>
          </Group>
        </form>
      </Modal>

      {/* 2. PRODUCT DETAILS MODAL */}
      <Modal
        opened={!!detailProduct}
        onClose={() => setDetailProduct(null)}
        title={<Text fw={700}>ကုန်ပစ္စည်း အသေးစိတ် (Product Details)</Text>}
        centered
        size="md"
        styles={modalStyles}
      >
        {detailProduct && (
          <Stack gap="sm">
            <div>
              <Text size="lg" fw={800} className={activeTheme.textPrimary}>
                {detailProduct.name}
              </Text>
              <Text size="xs" className={activeTheme.textMuted}>
                Barcode: {detailProduct.barcode} · SKU: {detailProduct.sku}
              </Text>
            </div>

            <Divider className={activeTheme.border} />

            <Group justify="space-between">
              <Text size="sm" className={activeTheme.textSecondary}>ကုန်ပစ္စည်းအုပ်စု</Text>
              <Badge variant="light" color={activeTheme.badgeColor}>
                {detailProduct.category?.name ||
                  categoryNameMap.get(detailProduct.categoryId) ||
                  '-'}
              </Badge>
            </Group>

            <Group justify="space-between">
              <Text size="sm" className={activeTheme.textSecondary}>ရောင်းချသည့်ပုံစံ</Text>
              <Text size="sm" fw={600} className="font-mono">
                {detailProduct.saleType} ({detailProduct.unitOfMeasurement})
              </Text>
            </Group>

            <Group justify="space-between">
              <Text size="sm" className={activeTheme.textSecondary}>ရင်းဈေး / ရောင်းဈေး</Text>
              <Text size="sm" fw={700} className="font-mono text-[#10b981]">
                {Number(detailProduct.cost).toLocaleString()} /{' '}
                {Number(detailProduct.price).toLocaleString()} MMK
              </Text>
            </Group>

            <Group justify="space-between">
              <Text size="sm" className={activeTheme.textSecondary}>လက်ရှိလက်ကျန်</Text>
              <Text size="sm" fw={700} className="font-mono">
                {Number(detailProduct.stockQuantity).toLocaleString()}{' '}
                {detailProduct.unitOfMeasurement}
              </Text>
            </Group>

            <Group justify="space-between">
              <Text size="sm" className={activeTheme.textSecondary}>သက်တမ်းကုန်ရက်</Text>
              <Text size="sm" className="font-mono">
                {detailProduct.expiryDate
                  ? String(detailProduct.expiryDate).slice(0, 10)
                  : 'မသတ်မှတ်ထားပါ'}
              </Text>
            </Group>

            <Group justify="flex-end" mt="md">
              <Button variant="subtle" color="gray" onClick={() => setDetailProduct(null)}>
                ပိတ်မည်
              </Button>
              <Button
                color="cyan"
                leftSection={<IconEdit size={16} />}
                onClick={() => openEditModal(detailProduct)}
              >
                ပြင်ဆင်ရန်
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>

      {/* 3. UPDATE MODAL */}
      <Modal
        opened={!!editingProduct}
        onClose={() => setEditingProduct(null)}
        title={<Text fw={700}>ကုန်ပစ္စည်း ပြင်ဆင်ရန်</Text>}
        centered
        size="lg"
        styles={modalStyles}
      >
        <form onSubmit={(e) => void handleUpdateSubmit(e)} className="flex flex-col gap-4">
          {renderFormFields(editForm, setEditForm, { showStockInput: false })}
          <Group justify="flex-end" mt="md">
            <Button variant="subtle" color="gray" onClick={() => setEditingProduct(null)}>
              မလုပ်တော့ပါ
            </Button>
            <Button type="submit" color="cyan" loading={updating}>
              ပြင်ဆင်ချက် သိမ်းဆည်းမည်
            </Button>
          </Group>
        </form>
      </Modal>

      {/* 4. DELETE CONFIRM MODAL */}
      <Modal
        opened={!!deletingProduct}
        onClose={() => setDeletingProduct(null)}
        title={<Text fw={700}>ကုန်ပစ္စည်း ဖျက်သိမ်းရန် အတည်ပြုချက်</Text>}
        centered
        size="sm"
        styles={modalStyles}
      >
        <Text size="sm" className={activeTheme.textSecondary}>
          <strong>{deletingProduct?.name}</strong> ({deletingProduct?.barcode}) ကို
          အပြီးဖျက်မှာ သေချာပါသလား?
        </Text>
        <Group justify="flex-end" mt="lg">
          <Button variant="subtle" color="gray" onClick={() => setDeletingProduct(null)}>
            မလုပ်တော့ပါ
          </Button>
          <Button color="red" loading={deleting} onClick={() => void handleConfirmDelete()}>
            ဖျက်မည်
          </Button>
        </Group>
      </Modal>
    </div>
  );
}