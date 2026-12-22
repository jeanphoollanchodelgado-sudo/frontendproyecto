export interface Category {
  idCategory: string;
  name: string;
  description: string | null;
  status: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export type CategoryReference = Pick<Category, 'idCategory' | 'name'> &
  Partial<Omit<Category, 'idCategory' | 'name'>>;

export interface CategoryUpsertRequest {
  name: string;
  description: string | null;
}
