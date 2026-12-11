import {
  Controller,
  Post,
  Body,
  UsePipes,
  ValidationPipe,
  Get,
  Param,
  NotFoundException,
  Delete,
  Patch,
  Query,
} from '@nestjs/common';
import { ProductsService } from './products.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  //Without Pagination
  // @Get()
  // async findAll() {
  //   return this.productsService.findAll();
  // }

  //With Pagination
  @Get()
  async findAll(
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('saleType') saleType?: string,
    @Query('isAlcohol') isAlcohol?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.productsService.findAll({
      search,
      categoryId,
      saleType,
      isAlcohol,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 10,
    });
  }

  @Post()
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.createProduct(createProductDto);
  }

  @Get('barcode/:barcode')
  async findByBarcode(@Param('barcode') barcode: string) {
    const product = await this.productsService.findByBarcode(barcode);

    return product;
  }

  @Post('stock-in')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async stockIn(@Body() body: { barcode: string; quantity: number }) {
    return this.productsService.stockInByBarcode(body.barcode, body.quantity);
  }
  @Get('categories')
  async getCategories() {
    return this.productsService.getAllCategories();
  }
  @Get('low-stock') // GET /products/low-stock ဝင်ပေါက်လမ်းကြောင်းဖွင့်လှစ်ခြင်း 🎯
  async getLowStock() {
    return this.productsService.getLowStockProducts();
  }

  @Patch(':id')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async update(
    @Param('id') id: string,
    @Body() updateProductDto: Partial<CreateProductDto>,
  ) {
    return this.productsService.updateProduct(id, updateProductDto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.productsService.deleteProduct(id);
  }
}
