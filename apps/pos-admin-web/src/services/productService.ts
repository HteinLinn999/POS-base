import { SaleType } from "@pos/shared-types";
import { api } from "../api/axios";

export interface GetProductsParams {
  search?: string;
  categoryId?: string;
  saleType?: string;
  isAlcohol?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedProductsResponse {
  items: ProductRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ProductRecord {
  id: string;
  name: string;
  barcode: string;
  sku: string;
  price: number;
  cost: number;
  stockQuantity: number;
  saleType: SaleType | "UNIT" | "WEIGHT";
  unitOfMeasurement: string;
  isAlcohol?: boolean;
  expiryDate?: string | null;
  categoryId: string;
  category?: {
    id: string;
    name: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateProductPayload {
  name: string;
  barcode: string;
  sku: string;
  price: number;
  cost: number;
  stockQuantity: number;
  saleType: string;
  unitOfMeasurement: string;
  categoryId: string;
  isAlcohol?: boolean;
  expiryDate?: string;
}

export type UpdateProductPayload = Partial<CreateProductPayload>;

//findAll က []  မပြန်တော့ပဲ Pagination ပြန်လို့မလိုတော့ဘူး
// function unwrapList<T>(raw: unknown): T[] {
//   if (Array.isArray(raw)) return raw as T[];
//   if (typeof raw === "object" && raw !== null && "data" in raw) {
//     const inner = (raw as { data?: unknown }).data;
//     if (Array.isArray(inner)) return inner as T[];
//   }
//   return [];
// }

function unwrapItem<T>(raw: unknown): T {
  if (typeof raw === "object" && raw !== null && "data" in raw) {
    const inner = (raw as { data?: unknown }).data;
    if (inner && typeof inner === "object") return inner as T;
  }
  return raw as T;
}

export const productService = {
  // FindAll
  async getAll(
    params: GetProductsParams = {},
  ): Promise<PaginatedProductsResponse> {
    const searchParams = new URLSearchParams();

    if (params.search?.trim()) {
      searchParams.set("search", params.search.trim());
    }
    if (params.categoryId && params.categoryId !== "ALL") {
      searchParams.set("categoryId", params.categoryId);
    }
    if (params.saleType && params.saleType !== "ALL") {
      searchParams.set("saleType", params.saleType);
    }
    if (params.isAlcohol && params.isAlcohol !== "ALL") {
      searchParams.set("isAlcohol", params.isAlcohol);
    }

    searchParams.set("page", String(params.page ?? 1));
    searchParams.set("limit", String(params.limit ?? 10));

    const res = await api.get(`/products?${searchParams.toString()}`);
    const raw = res.data;

    // Backend paginated response ({ items, total, page, limit, totalPages })
    if (raw && typeof raw === "object" && Array.isArray(raw.items)) {
      return {
        items: raw.items,
        total: Number(raw.total ?? raw.items.length),
        page: Number(raw.page ?? params.page ?? 1),
        limit: Number(raw.limit ?? params.limit ?? 10),
        totalPages: Math.max(1, Number(raw.totalPages ?? 1)),
      };
    }

    // Fallback if plain array is ever returned
    const list = Array.isArray(raw) ? raw : [];
    return {
      items: list,
      total: list.length,
      page: 1,
      limit: params.limit ?? 10,
      totalPages: Math.max(1, Math.ceil(list.length / (params.limit ?? 10))),
    };
  },

  // Create
  async create(payload: CreateProductPayload): Promise<ProductRecord> {
    const res = await api.post("/products", payload);
    return unwrapItem<ProductRecord>(res.data);
  },

  // Update
  async update(
    id: string,
    payload: UpdateProductPayload,
  ): Promise<ProductRecord> {
    const res = await api.patch(`/products/${encodeURIComponent(id)}`, payload);
    return unwrapItem<ProductRecord>(res.data);
  },

  // Delete
  async remove(id: string): Promise<void> {
    await api.delete(`/products/${encodeURIComponent(id)}`);
  },
};
