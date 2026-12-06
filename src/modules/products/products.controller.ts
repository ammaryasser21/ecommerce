import { Controller, Get, Post, Body, Patch, Param, Delete, UploadedFile, UseInterceptors, UploadedFiles, ParseFilePipe, Query } from '@nestjs/common';
import { ProductService } from './products.service.js';
import { Auth } from '../../common/decorators/auth.decorator.js';
import { Role } from '../../common/enums/role.js';
import { tokenTypes } from '../../common/enums/token.js';
import { CloudUpload, CloudUploadFields, CloudUploads } from '../../common/decorators/upload.decorator.js';
import { STORAGE_TYPES } from '../../common/enums/multer.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import type { UserHydratedDocument } from '../../models/user.model.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { LoggingInterceptor } from '../../common/interceptors/logging.interceptor.js';
import { ParamsProductDto } from './dto/params-product.dto.js';
import { RequireRoles } from '../../common/decorators/roles.decorator.js';
import type { uploadProductFilesDto } from './interfaces/upload-files.interface.js';
import { Cache } from '../../common/decorators/cache.decorator.js';
import { PaginationDTO } from '../../common/dto/pagination.dto.js';

@UseInterceptors(LoggingInterceptor)
@Controller('product')
export class ProductController {
  constructor(private readonly productService: ProductService) { }

  @RequireRoles(Role.ADMIN)
  @CloudUploadFields([
    {
      name: 'image',
      maxCount: 1
    },
    {
      name: 'gallery',
      maxCount: 5
    }
  ], {
    storageType: STORAGE_TYPES.MEMORY,
    folder: 'brands',
  })
  @Post()
  create(
    @Body() data: CreateProductDto,
    @CurrentUser() user: UserHydratedDocument,
    @UploadedFiles(new ParseFilePipe({ fileIsRequired: false })) files: uploadProductFilesDto

  ) {
    return this.productService.create(data, user, files);
  }



  @RequireRoles(Role.ADMIN)
  @CloudUpload('img', {
    storageType: STORAGE_TYPES.MEMORY,
    folder: 'brands',
  })
  @Patch(':id')
  update(
    @Param('id') { id }: ParamsProductDto,
    @Body() data: UpdateProductDto,
    @CurrentUser() user: UserHydratedDocument,
    @UploadedFile() file: Express.Multer.File

  ) {
    return this.productService.update(id, data, user, file);
  }

  @Get()
  @Cache()
  findAll() {
    return this.productService.findAll();
  }

  @Get()
  find(@Query() query:PaginationDTO) {
    return this.productService.find(query);
  }
}
