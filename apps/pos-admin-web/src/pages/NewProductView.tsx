import { useState, useEffect, useMemo } from 'react';
import {
  TextInput,
  Paper,
  Text,
  Button,
  Group,
  NumberInput,
  Select,
  Divider,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { api } from '../api/axios';
import { getApiErrorMessage } from '../services/api.types';
import { useCartStore } from '../store/useCartStore';
import { useThemeStore } from '../store/useThemeStore';

const PRODUCT_UNITS = ['Pcs', 'Kg', 'Pack', 'Gram', 'Bottle', 'Box'];
const SALE_TYPES = ['UNIT', 'WEIGHT'];

export function NewProductView() {
  const { theme: activeTheme } = useThemeStore();
  const isDark = activeTheme.mode === 'dark';

  const { categories, fetchCategories } = useCartStore();

  const [prodName, setProdName] = useState<string>('');
  const [prodBarcode, setProdBarcode] = useState<string>('');
  const [prodSku, setProdSku] = useState<string>('');
  const [prodPrice, setProdPrice] = useState<number | string>('');
  const [prodCost, setProdCost] = useState<number | string>('');
  const [prodStock, setProdStock] = useState<number | string>('');
  const [prodSaleType, setProdSaleType] = useState<string>('UNIT');
  const [prodUnit, setProdUnit] = useState<string>('Pcs');
  const [prodCategoryId, setProdCategoryId] = useState<string>('');
  const [formLoading, setFormLoading] = useState<boolean>(false);

  const inputStyles = useMemo(
    () => ({
      input: {
        backgroundColor: activeTheme.inputBg,
        color: isDark ? '#ffffff' : '#0f172a',
        border: `1px solid ${isDark ? '#2e303a' : '#e2e8f0'}`,
      },
      label: { color: isDark ? '#9ca3af' : '#374151' },
    }),
    [activeTheme.inputBg, isDark],
  );

  const highlightInputStyles = useMemo(
    () => ({
      ...inputStyles,
      input: {
        ...inputStyles.input,
        fontSize: '16px',
        border: '2px solid #00d8ff',
      },
    }),
    [inputStyles],
  );

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    if (categories.length > 0 && !prodCategoryId) {
      setProdCategoryId(String(categories[0].id));
    }
  }, [categories, prodCategoryId]);

  const categoryOptions = useMemo(
    () =>
      categories.map((cat) => ({
        value: String(cat.id),
        label: String(cat.name),
      })),
    [categories],
  );

  const resetForm = () => {
    setProdName('');
    setProdBarcode('');
    setProdSku('');
    setProdPrice('');
    setProdCost('');
    setProdStock('');
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!prodName.trim() || !prodBarcode.trim() || !prodSku.trim()) {
      notifications.show({
        title: 'ဖြည့်စွက်ရန် လိုအပ်ပါသည်',
        message: 'အမည်၊ ဘားကုဒ် နှင့် SKU ကုဒ်များအား ဖြည့်စွက်ပါ',
        color: 'orange',
      });
      return;
    }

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
        name: prodName.trim(),
        barcode: prodBarcode.trim(),
        sku: prodSku.trim(),
        price: Number(prodPrice) || 0,
        cost: Number(prodCost) || 0,
        stockQuantity: Number(prodStock) || 0,
        saleType: prodSaleType,
        unitOfMeasurement: prodUnit,
        categoryId: prodCategoryId,
      });

      notifications.show({
        title: 'သိမ်းဆည်းပြီးပါပြီ 🟢',
        message: `ကုန်ပစ္စည်း: ${prodName.trim()} အား ဒေတာဘေ့စ်ထဲသို့ အောင်မြင်စွာ ထည့်သွင်းပြီးပါပြီ`,
        color: 'teal',
      });
      resetForm();
    } catch (error: unknown) {
      notifications.show({
        title: 'သိမ်းဆည်းမှု မအောင်မြင်ပါ ❌',
        message: getApiErrorMessage(error, 'ပစ္စည်းအသစ်ဆောက်မှု ကျရှုံးပါသည်'),
        color: 'red',
      });
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <Paper
      p="xl"
      radius="md"
      className={`min-h-0 min-w-0 flex-1 overflow-auto ${activeTheme.panel} border ${activeTheme.border}`}
      style={{ maxWidth: '800px', margin: '0 auto', width: '100%' }}
    >
      <div className="mb-6">
        <Text size="xl" fw={800} className={activeTheme.textPrimary}>
          NEW PRODUCT ENTRY (ကုန်ပစ္စည်းအသစ် ထည့်သွင်းခြင်း Form)
        </Text>
        <Text size="xs" className={`mt-1 ${activeTheme.textSecondary}`}>
          လုပ်ငန်းခွင်သုံး စနစ်အတွင်းသို့ ကုန်ပစ္စည်းအချက်အလက်အသစ်များ
          အပြီးသတ် သတ်မှတ်သိမ်းဆည်းရန် ဖြစ်ပါသည်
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
            styles={highlightInputStyles}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextInput
            label="SKU ကုဒ်နံပါတ်"
            placeholder="ဥပမာ - PEPSI-330"
            required
            value={prodSku}
            onChange={(e) => setProdSku(e.target.value)}
            styles={highlightInputStyles}
          />
          <Select
            label="ရောင်းချသည့်ပုံစံ (Sale Type)"
            data={SALE_TYPES}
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
              input: { ...inputStyles.input, fontFamily: 'monospace' },
            }}
          />
          <NumberInput
            label="ရောင်းဈေး (Selling Price)"
            placeholder="0 MMK"
            value={prodPrice}
            onChange={(val) => setProdPrice(val || 0)}
            thousandSeparator=","
            styles={highlightInputStyles}
          />
          <NumberInput
            label="အစဦးလက်ကျန်အရေအတွက်"
            placeholder="0"
            value={prodStock}
            onChange={(val) => setProdStock(val || 0)}
            thousandSeparator=","
            styles={highlightInputStyles}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="တိုင်းတာသည့်ယူနစ် (Unit)"
            placeholder="တိုင်းတာသည့် ယူနစ်ရွေးချယ်ပါ"
            data={PRODUCT_UNITS}
            value={prodUnit}
            onChange={(val) => setProdUnit(val || 'Pcs')}
            styles={highlightInputStyles}
          />

          <Select
            label="ကုန်ပစ္စည်းအုပ်စု (Category)"
            placeholder={
              categories.length === 0
                ? 'Category များအား ဆွဲယူနေပါသည်...'
                : 'ပစ္စည်းအုပ်စု ရွေးချယ်ပါ'
            }
            data={categoryOptions}
            value={prodCategoryId}
            onChange={(val) => setProdCategoryId(val || prodCategoryId)}
            styles={highlightInputStyles}
          />
        </div>

        <Divider className={`my-2 ${activeTheme.border}`} />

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
  );
}