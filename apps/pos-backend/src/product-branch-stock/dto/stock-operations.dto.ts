import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  //IsEnum,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

// export enum StockAdjustmentType {
//   ADJUSTMENT = 'ADJUSTMENT',
//   STOCK_OUT = 'STOCK_OUT',
// }
export type StockAdjustmentType = 'ADJUSTMENT' | 'STOCK_OUT';

export class AdjustStockDto {
  @IsString()
  @IsNotEmpty({ message: 'Branch ID မဖြစ်မနေ ပါဝင်ရပါမည်။' })
  branchId: string;

  @IsString()
  @IsNotEmpty({ message: 'Product ID မဖြစ်မနေ ပါဝင်ရပါမည်။' })
  productId: string;

  @IsNumber()
  quantity: number;

  // @IsEnum(StockAdjustmentType, {
  //   message: 'transactionType သည် ADJUSTMENT သို့မဟုတ် STOCK_OUT ဖြစ်ရပါမည်။',
  // })
  @IsIn(['ADJUSTMENT', 'STOCK_OUT'], {
    message: 'transactionType သည် ADJUSTMENT သို့မဟုတ် STOCK_OUT ဖြစ်ရပါမည်။',
  })
  transactionType: StockAdjustmentType;

  @IsString()
  @IsNotEmpty({ message: 'ချိန်ညှိရသည့် အကြောင်းရင်း (reason) ထည့်သွင်းပါ။' })
  reason: string;
}

export class BulkStockInItemDto {
  @IsString()
  @IsNotEmpty()
  productId: string;

  @IsNumber()
  @Min(1, { message: 'ပစ္စည်းအရေအတွက်သည် အနည်းဆုံး ၁ ဖြစ်ရပါမည်။' })
  quantity: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  costPrice?: number;
}

export class BulkStockInDto {
  @IsString()
  @IsNotEmpty({ message: 'Branch ID မဖြစ်မနေ ပါဝင်ရပါမည်။' })
  branchId: string;

  @IsString()
  @IsNotEmpty({ message: 'Reference / PO နံပါတ် ထည့်သွင်းပါ။' })
  referenceNo: string;

  @IsOptional()
  @IsString()
  supplierName?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'ပစ္စည်းစာရင်း အနည်းဆုံး ၁ ခု ပါဝင်ရပါမည်။' })
  @ValidateNested({ each: true })
  @Type(() => BulkStockInItemDto)
  items: BulkStockInItemDto[];
}