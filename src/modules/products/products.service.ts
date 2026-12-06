import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ProductRepository } from '../../repository/product.repository.js';
import { S3Service } from '../../common/modules/s3/s3.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { UserHydratedDocument } from '../../models/user.model.js';
import { BrandRepository } from '../../repository/brand.repository.js';
import { Types } from 'mongoose';
import { type uploadProductFilesDto } from './interfaces/upload-files.interface.js';
import { CategoryRepository } from '../../repository/category.repository.js';
import { CacheService } from '../../common/modules/cache/cache.service.js';
import { PaginationDTO } from '../../common/dto/pagination.dto.js';

@Injectable()
export class ProductService {
  constructor(
    private readonly productRepo: ProductRepository,
    private readonly brandRepo: BrandRepository,
    private readonly categoryRepo: CategoryRepository,
    private readonly s3Service: S3Service,
    private readonly cacheService: CacheService
  ) { }

  async find({
    limit,
    page,
    search
  }: PaginationDTO) {
    const product = await this.productRepo.paginate({
      filter: {
        ...(search && {
          $or: [
            {
              name: {
                $regex: search,
                $options: 'i',
              },
            },
            {
              description: {
                $regex: search,
                $options: 'i',
              },
            },
          ],
        }),
      },
      page,
      limit,
    });

    return product;

  }

  async create(
    data: CreateProductDto,
    user: UserHydratedDocument,
    files?: uploadProductFilesDto,
  ) {

    const {
      brandId,
      categoryId,
      name
    } = data;

    const image = files?.image;
    const gallery = files?.gallery;

    const existProduct = await this.productRepo.findOne({ name });
    if (existProduct) throw new ConflictException('Product exist');

    const existCategory = await this.categoryRepo.findOne({ _id: categoryId });
    if (!existCategory) throw new ConflictException('Category not exist')

    const existBrand = await this.brandRepo.findOne({ _id: brandId });
    if (!existBrand) throw new ConflictException('Brand not exist')


    const imgUrl = await this.s3Service.uploadFile({
      file: image!,
      folder: 'product',
      path: `${existCategory.name}`
    })

    let urls: string[] = [];

    if (gallery?.length) {
      urls = await this.s3Service.uploadFiles({
        files: gallery,
        folder: 'product',
        path: 'gallery'
      })
    }

    const product = await this.productRepo.create({
      ...data,
      brandId: new Types.ObjectId(data.brandId),
      categoryId: new Types.ObjectId(data.categoryId),
      createdBy: user._id,
      updatedBy: user._id,
      image: imgUrl,
      gallery: urls
    })

    if (!product) {
      this.s3Service.deleteFiles({
        files: [...urls, imgUrl]
      });

      throw new BadRequestException('Product failed to create');
    }

    return product;

  }

  async update(
    id: string,
    data: UpdateProductDto,
    user: UserHydratedDocument,
    file?: Express.Multer.File,
  ) {

  }

  async findAll() {
    const cacheKey = this.cacheService.cacheKeyProducts();
    const cachedProducts = await this.cacheService.get(cacheKey);
    if (cachedProducts !== undefined) return cachedProducts;

    const products = await this.productRepo.find();

    await this.cacheService.set(
      cacheKey,
      products,
      60_000,
    );

    return products;
  }
}
