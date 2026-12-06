import { Body, Controller, Patch, Post } from '@nestjs/common';
import { CartService } from './cart.service.js';
import { RequireRoles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/enums/role.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import type { UserHydratedDocument } from '../../models/user.model.js';
import { AddItemDto } from './dto/add-item.dto.js';
import { RemoveItemsDto } from './dto/remove-items.dto.js';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Post()
  @RequireRoles(Role.ADMIN, Role.USER)
  addItem(
    @Body() body: AddItemDto,
    @CurrentUser() user: UserHydratedDocument,
  ) {
    return this.cartService.addItem(body, user);
  }

  @Patch()
  @RequireRoles(Role.ADMIN, Role.USER)
  removeItems(
    @Body() body: RemoveItemsDto,
    @CurrentUser() user: UserHydratedDocument,
  ) {
    return this.cartService.removeItem(body, user);
  }
}
