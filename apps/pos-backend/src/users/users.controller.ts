  import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Post,
    Put,
    Req,
    UseGuards,
    UsePipes,
    ValidationPipe,
  } from '@nestjs/common';
  import { AuthGuard } from '@nestjs/passport';
  import { UserRole } from '@pos/shared-types';
  import { Roles } from '../common/decorators/roles.decorator.js';
  import { RolesGuard } from '../common/guards/roles.guard.js';
  import { CreateStaffDto, UpdateStaffDto } from './dto/index.js';
  import { StaffService } from './staff.service.js';

  interface RequestWithUser {
    user?: {
      id?: string;
      sub?: string;
      role?: UserRole;
    };
  }

  @Controller('users')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER)
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )
  export class UsersController {
    constructor(private readonly staffService: StaffService) {}

    @Get()
    findAll() {
      return this.staffService.findAllStaff();
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
      return this.staffService.findStaffById(id);
    }

    @Post()
    create(@Body() body: CreateStaffDto ,@Req() req:RequestWithUser) {
      return this.staffService.createStaff(body,req.user?.role);
    }

    @Put(':id')
    update(@Param('id') id: string, @Body() body: UpdateStaffDto,@Req() req: RequestWithUser,) {
      return this.staffService.updateStaff(id, body,req.user?.role);
    }

    @Delete(':id')
    remove(@Param('id') id: string, @Req() req: RequestWithUser) {
      const currentUserId = req.user?.id ?? req.user?.sub;
      return this.staffService.removeStaff(id, currentUserId,req.user?.role);
    }
  }