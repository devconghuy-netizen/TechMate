import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

import { Category } from './entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
    constructor(
        @InjectRepository(Category)
        private readonly categoryRepository: Repository<Category>,
    ) { }

    async create(dto: CreateCategoryDto): Promise<Category> {
        const slugExists = await this.categoryRepository.findOne({
            where: { slug: dto.slug },
        });

        if (slugExists) {
            throw new BadRequestException('Category slug already exists');
        }

        if (dto.parentId) {
            const parent = await this.categoryRepository.findOne({
                where: { id: dto.parentId },
            });

            if (!parent) {
                throw new BadRequestException('Parent category not found');
            }
        }

        const category = this.categoryRepository.create(dto);
        return this.categoryRepository.save(category);
    }

    async findAll(): Promise<Category[]> {
        return this.categoryRepository.find({
            relations: ['parent', 'children'],
            order: {
                createdAt: 'ASC',
            },
        });
    }

    async findTree(): Promise<Category[]> {
        const categories = await this.categoryRepository.find({
            where: { isActive: true },
            order: {
                createdAt: 'ASC',
            },
        });

        return this.buildTree(categories);
    }

    async findRootCategories(): Promise<Category[]> {
        return this.categoryRepository.find({
            where: {
                parentId: IsNull(),
                isActive: true,
            },
            order: {
                createdAt: 'ASC',
            },
        });
    }

    async findOne(id: string): Promise<Category> {
        const category = await this.categoryRepository.findOne({
            where: { id },
            relations: ['parent', 'children'],
        });

        if (!category) {
            throw new NotFoundException('Category not found');
        }

        return category;
    }

    async update(id: string, dto: UpdateCategoryDto): Promise<Category> {
        const category = await this.findOne(id);

        if (dto.slug && dto.slug !== category.slug) {
            const slugExists = await this.categoryRepository.findOne({
                where: { slug: dto.slug },
            });

            if (slugExists) {
                throw new BadRequestException('Category slug already exists');
            }
        }

        if (dto.parentId) {
            if (dto.parentId === id) {
                throw new BadRequestException('Category cannot be parent of itself');
            }

            await this.findOne(dto.parentId);
        }

        Object.assign(category, dto);

        return this.categoryRepository.save(category);
    }

    async remove(id: string) {
        const category = await this.findOne(id);

        const childrenCount = await this.categoryRepository.count({
            where: { parentId: id },
        });

        if (childrenCount > 0) {
            throw new BadRequestException(
                'Cannot delete category that has child categories',
            );
        }

        await this.categoryRepository.remove(category);

        return {
            message: 'Category deleted successfully',
        };
    }

    private buildTree(categories: Category[]): Category[] {
        const map = new Map<string, Category & { children: Category[] }>();
        const roots: Category[] = [];

        for (const category of categories) {
            map.set(category.id, {
                ...category,
                children: [],
            });
        }

        for (const category of map.values()) {
            if (category.parentId) {
                const parent = map.get(category.parentId);

                if (parent) {
                    parent.children.push(category);
                }
            } else {
                roots.push(category);
            }
        }

        return roots;
    }
}