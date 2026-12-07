import type { CreateItemGroupDto, ItemGroupDto, ItemGroupKind } from '@easypos/shared';
import { BadRequestError, ConflictError, NotFoundError } from '../../lib/errors';
import { toItemGroupDto } from './item-group.mapper';
import type { ItemGroupRepository } from './item-group.repository';

/** Asks whether an item still uses this group. Wired in routes.ts, so this module does not need to know items. */
export type UsageChecker = (tenantId: string, groupId: string) => Promise<boolean>;

const LABEL: Record<ItemGroupKind, string> = { category: 'Category', subcategory: 'Sub category', department: 'Department', company: 'Company', unit: 'Unit', supplier: 'Purchase From' };

export class ItemGroupService {
  constructor(
    private readonly repository: ItemGroupRepository,
    private readonly isUsed: UsageChecker,
  ) {}

  async list(tenantId: string, kind?: ItemGroupKind): Promise<ItemGroupDto[]> {
    return (await this.repository.list(tenantId, kind)).map(toItemGroupDto);
  }

  async create(tenantId: string, input: CreateItemGroupDto): Promise<ItemGroupDto> {
    const parentId = input.parentId ?? null;
    if (parentId) {
      const parent = await this.repository.findById(tenantId, parentId);
      if (!parent || parent.kind !== 'category') throw new BadRequestError('invalid_reference', 'Category does not exist');
    }
    if (await this.repository.findByName(tenantId, input.kind, input.name, parentId)) {
      throw new ConflictError('name_taken', `${input.name} already exists in ${LABEL[input.kind]}`);
    }
    return toItemGroupDto(await this.repository.create(tenantId, { kind: input.kind, name: input.name, parentId }));
  }

  async rename(tenantId: string, id: string, name: string): Promise<ItemGroupDto> {
    const current = await this.repository.findById(tenantId, id);
    if (!current) throw new NotFoundError('Entry');
    const same = await this.repository.findByName(tenantId, current.kind, name, current.parentId);
    if (same && same.id !== id) throw new ConflictError('name_taken', `${name} already exists in ${LABEL[current.kind]}`);
    // Items point at the id, so every item that uses it shows the new name at once.
    const row = await this.repository.rename(tenantId, id, name);
    if (!row) throw new NotFoundError('Entry');
    return toItemGroupDto(row);
  }

  async remove(tenantId: string, id: string): Promise<void> {
    const current = await this.repository.findById(tenantId, id);
    if (!current) throw new NotFoundError('Entry');
    if (await this.repository.hasChildren(tenantId, id)) {
      throw new ConflictError('in_use', `${LABEL[current.kind]} ${current.name} has sub categories, so it cannot be deleted`);
    }
    if (await this.isUsed(tenantId, id)) {
      throw new ConflictError('in_use', `${LABEL[current.kind]} ${current.name} is used by items, so it cannot be deleted`);
    }
    await this.repository.remove(tenantId, id);
  }

  /** Each reference must be a group of the kind named; otherwise the request is wrong. */
  async ensureKinds(tenantId: string, refs: Array<{ id: string; kind: ItemGroupKind }>): Promise<void> {
    const rows = await this.repository.findManyByIds(tenantId, [...new Set(refs.map((r) => r.id))]);
    for (const ref of refs) {
      const row = rows.find((r) => r.id === ref.id);
      if (!row || row.kind !== ref.kind) throw new BadRequestError('invalid_reference', `${LABEL[ref.kind]} does not exist`);
    }
  }

  /** The sub category must belong to the category the item is in. */
  async ensureSubcategoryOf(tenantId: string, subcategoryId: string, categoryId: string): Promise<void> {
    const [row] = await this.repository.findManyByIds(tenantId, [subcategoryId]);
    if (!row || row.kind !== 'subcategory' || row.parentId !== categoryId) throw new BadRequestError('invalid_reference', 'Sub category is not in this category');
  }

  async namesByIds(tenantId: string, ids: string[]): Promise<Map<string, string>> {
    return new Map((await this.repository.findManyByIds(tenantId, ids)).map((g) => [g.id, g.name]));
  }

  idsMatching(tenantId: string, text: string, kinds: ItemGroupKind[]): Promise<string[]> {
    return this.repository.idsMatching(tenantId, text, kinds);
  }

  count(tenantId: string, kind: ItemGroupKind): Promise<number> {
    return this.repository.count(tenantId, kind);
  }
}
