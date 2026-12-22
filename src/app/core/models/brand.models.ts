export interface Brand {
  idBrand: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  status: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export type BrandReference = Pick<Brand, 'idBrand' | 'name'> &
  Partial<Omit<Brand, 'idBrand' | 'name'>>;

export interface BrandUpsertRequest {
  name: string;
  description: string | null;
  logoUrl?: string | null;
}
