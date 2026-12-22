export interface Customer {
  idCustomer: string;
  idUser: string | null;
  firstName: string | null;
  surName: string | null;
  email: string | null;
  documentType: string | null;
  documentNumber: string | null;
  businessName: string | null;
  phone: string | null;
  address: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface CustomerUpsertRequest {
  idUser: string;
  documentType: string | null;
  documentNumber: string | null;
  businessName: string | null;
  phone: string | null;
  address: string | null;
}
