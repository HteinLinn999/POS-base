import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class SaleItemDto {
  @IsString()
  productId: string;

  @IsNumber()
  quantity: number;

  @IsNumber()
  price: number;
}

export class CreateSaleDto {
  @IsString()
  invoiceNo: string;

  @IsNumber()
  totalAmount: number;

  @IsNumber()
  cashReceived: number;

  @IsNumber()
  changeGiven: number;

  @IsString()
  @IsOptional()
  paymentMethod?: string;

  @IsString()
  @IsOptional()
  branchId?: string;

  @IsArray()
  @ArrayMinSize(1, {
    message: 'အရောင်းစာရင်းတွင် ပစ္စည်း အနည်းဆုံး တစ်ခု ပါဝင်ရပါမည်။',
  })
  @ValidateNested({ each: true })
  @Type(() => SaleItemDto)
  items: SaleItemDto[];
}
