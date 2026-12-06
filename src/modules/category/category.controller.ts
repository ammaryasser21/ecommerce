import { Controller, Get, Post, Body, Patch, Param, Delete, UploadedFile, UseInterceptors } from '@nestjs/common';
import { CategoryService } from './category.service.js';
import { Auth } from '../../common/decorators/auth.decorator.js';
import { Role } from '../../common/enums/role.js';
import { tokenTypes } from '../../common/enums/token.js';
import { CloudUpload } from '../../common/decorators/upload.decorator.js';
import { STORAGE_TYPES } from '../../common/enums/multer.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import type { UserHydratedDocument } from '../../models/user.model.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { LoggingInterceptor } from '../../common/interceptors/logging.interceptor.js';
import { ParamsCategoryDto } from './dto/params-category.dto.js';

@UseInterceptors(LoggingInterceptor)
@Controller('category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Auth({
    roles: [Role.ADMIN],
    tokenType: tokenTypes.ACCESS,
  })
  @CloudUpload('img', {
    storageType: STORAGE_TYPES.MEMORY,
    folder: 'brands',
  })
  @Post()
  create(
    @Body() data: CreateCategoryDto,
    @CurrentUser() user: UserHydratedDocument,
    @UploadedFile() file: Express.Multer.File

  ) {
    return this.categoryService.create(data, user, file);
  }



  @Auth({
    roles: [Role.ADMIN],
    tokenType: tokenTypes.ACCESS,
  })
  @CloudUpload('img', {
    storageType: STORAGE_TYPES.MEMORY,
    folder: 'brands',
  })
  @Patch(':id')
  update(
    @Param('id') { id }: ParamsCategoryDto,
    @Body() data: UpdateCategoryDto,
    @CurrentUser() user: UserHydratedDocument,
    @UploadedFile() file: Express.Multer.File

  ) {
    return this.categoryService.update(id,data,user,file);
  }
}
