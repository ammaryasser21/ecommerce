import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CategoryRepository } from '../../repository/category.repository.js';
import { S3Service } from '../../common/modules/s3/s3.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { UserHydratedDocument } from '../../models/user.model.js';
import { BrandRepository } from '../../repository/brand.repository.js';
import { Types } from 'mongoose';
import { generateSlug } from '../../common/utils/generate-slug.js';
import { CategoryHydratedDocument } from '../../models/category.model.js';
import { ICategory } from '../../common/interface/category.interface.js';

@Injectable()
export class CategoryService {
  constructor(
    private readonly categoryRepo: CategoryRepository,
    private readonly brandRepo: BrandRepository,
    private readonly s3Service: S3Service,
  ) { }

  async create(
    data: CreateCategoryDto,
    user: UserHydratedDocument,
    file?: Express.Multer.File,
  ) {
    const { name, brandIds } = data;

    const existCategory = await this.categoryRepo.findOne({
      name,
    });

    if (existCategory) {
      throw new ConflictException('Category name already exists');
    }

    if (brandIds?.length) {
      const brands = await this.brandRepo.findOne({
        filter: {
          _id: {
            $in: brandIds?.map((e) => new Types.ObjectId(e)),
          },
        },
      });

      if (String(brands).length != brandIds.length) {
        throw new BadRequestException("Invalid BrandIds");
      }
    }

    if (!file) {
      throw new BadRequestException('Category image is required');
    }

    const imageUrl = await this.s3Service.uploadFile({
      file,
      folder: 'category',
      path: 'category',
    });

    try {
      const category = await this.categoryRepo.create({
        name,
        image: imageUrl,
        createdBy: user._id,
        updatedBy: user._id,
        brandIds: brandIds?.map((e) => new Types.ObjectId(e))
      });

      if (!category) {
        throw new BadRequestException('Failed to create category');
      }

      return category;

    } catch (error) {
      await this.s3Service.deleteFile({
        fileName: imageUrl,
      });

      throw error;
    }
  }

  async update(
    id: string,
    data: UpdateCategoryDto,
    user: UserHydratedDocument,
    file?: Express.Multer.File,
  ) {
    const { name } = data;

    const category = await this.categoryRepo.findById(id);

    if (!category) throw new NotFoundException('Category not found');

    if (name && name !== category.name) {

      const existCategory = await this.categoryRepo.findOne({
        _id: { $ne: id },
        name: name,
      });

      if (existCategory) throw new ConflictException('Category name already exists');

    }

    let brandIds: Types.ObjectId[] = [];

    if (data?.brandIds?.length) {
      brandIds = data.brandIds.map(
        (brandId) => new Types.ObjectId(brandId),
      );

      const brandsCount = await this.brandRepo.count({
        _id: {
          $in: brandIds
        },
      });

      if (brandsCount !== data.brandIds.length) throw new BadRequestException('Invalid BrandIds');
    }

    let remove_brandIds: Types.ObjectId[] = [];

    if (data?.remove_brandIds?.length) {
      remove_brandIds = data.remove_brandIds.map(
        (rm_brandId) => new Types.ObjectId(rm_brandId)
      );
    }

    let uploadedImage: string | undefined;

    try {

      if (file) {
        uploadedImage = await this.s3Service.uploadFile({
          file,
          folder: 'category',
          path: 'category',
        });
      }

      const updatedCategory = await this.categoryRepo.findOneAndUpdate(
        { _id: id },
        [
         { $set: {
            ...(name && { name }),
            ...(uploadedImage && { image: uploadedImage }),
            updatedBy: user._id,
            brandIds: {
              $setUnion:
              {
                $setDifference: [
                  '$brandIds',
                  remove_brandIds,
                ],
              },
              brandIds,
            },
          },}
        ],
        { runValidators: true },
      );

      if (!updatedCategory) throw new NotFoundException('Category not found');

      if (uploadedImage && category.image) {
        await this.s3Service.deleteFile({
          fileName: category.image,
        });
      }

      return updatedCategory;

    } catch (error) {
      if (uploadedImage) {
        await this.s3Service.deleteFile({
          fileName: uploadedImage,
        });
      }

      throw error;
    }
  }

}
