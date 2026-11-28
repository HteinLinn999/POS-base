import { api } from "../api/axios";

export interface SalesSummary {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
}

export interface SaleItemProduct {
  id: string;
  name: string;
  sku: string;
  barcode?: string;
  price: number;
}

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  product: SaleItemProduct;
}

export interface SaleCashier {
  username: string;
}

export type PaymentMethod = "CASH" | "CARD" | "QR" | "MOBILE";
export interface Sale {
  id: string;
  invoiceNo: string;
  totalAmount: number;
  cashReceived: number;
  changeGiven: number;
  //   paymentMethod: string;
  paymentMethod: PaymentMethod;
  cashierId: string;
  branchId: string;
  createdAt: string;
  updatedAt: string;
  saleItems: SaleItem[];
  cashier: SaleCashier;
}

export type SalesResponse = {
  summary: SalesSummary;
  sales: Sale[];
};
// ============================================================
// Query Parameters
// ============================================================

export interface FetchSalesParams {
  startDate?: string; // ISO date string (YYYY-MM-DD)
  endDate?: string; // ISO date string (YYYY-MM-DD)
}

// ============================================================
// Service Functions
// ============================================================

export type SalesFetcher = (
  branchId: string,
  params?: FetchSalesParams,
) => Promise<SalesResponse>;

export const fetchSalesByBranch: SalesFetcher = async (
  branchId: string,
  params: FetchSalesParams = {},
): Promise<SalesResponse> => {
  if (!branchId || branchId === "undefined" || branchId === "null") {
    throw new Error("Branch ID မမှန်ကန်ပါ");
  }

  const { startDate, endDate } = params;

  // Axios ရဲ့ `params` option ကို သုံး — query string ကို အလိုအလျောက်
  // မှန်ကန်စွာ (URL-encoded ပါ) တည်ဆောက်ပေးတယ်။
  const response = await api.get<SalesResponse>(
    `/sales/branch/${encodeURIComponent(branchId)}`,
    {
      params: {
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
      },
    },
  );

  return response.data;
};
