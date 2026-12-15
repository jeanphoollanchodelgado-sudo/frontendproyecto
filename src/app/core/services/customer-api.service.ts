import { Injectable, inject } from '@angular/core';
import { Api } from '../../api/api';
import { apicustomerdelete } from '../../api/fn/customer/apicustomerdelete';
import { apicustomergetall } from '../../api/fn/customer/apicustomergetall';
import { apicustomergetbyid } from '../../api/fn/customer/apicustomergetbyid';
import { apicustomerinsert } from '../../api/fn/customer/apicustomerinsert';
import { apicustomerupdate } from '../../api/fn/customer/apicustomerupdate';
import { Customer, CustomerUpsertRequest } from '../models/customer.models';

@Injectable({ providedIn: 'root' })
export class CustomerApiService {
  private readonly api = inject(Api);

  async getCustomers(): Promise<Customer[]> {
    const customers = await this.api.invoke(apicustomergetall);
    if (!Array.isArray(customers) || !customers.every((customer) =>
      customer && typeof customer.idCustomer === 'string'
    )) {
      throw new Error('El backend no devolvió una lista de clientes válida.');
    }
    return customers;
  }

  async getCustomerById(id: string): Promise<Customer> {
    return this.requireCustomer(await this.api.invoke(apicustomergetbyid, { id }));
  }

  async createCustomer(request: CustomerUpsertRequest): Promise<Customer> {
    return this.requireCustomer(await this.api.invoke(apicustomerinsert, {
      body: this.toApiRequest(request)
    }));
  }

  async updateCustomer(id: string, request: CustomerUpsertRequest): Promise<Customer> {
    return this.requireCustomer(await this.api.invoke(apicustomerupdate, {
      id,
      body: this.toApiRequest(request)
    }));
  }

  async deleteCustomer(id: string): Promise<void> {
    await this.api.invoke(apicustomerdelete, { id });
  }

  private toApiRequest(request: CustomerUpsertRequest) {
    return {
      idUser: request.idUser,
      documentType: request.documentType ?? undefined,
      documentNumber: request.documentNumber ?? undefined,
      businessName: request.businessName ?? undefined,
      phone: request.phone ?? undefined,
      address: request.address ?? undefined
    };
  }

  private requireCustomer(customer: Customer): Customer {
    if (!customer || typeof customer.idCustomer !== 'string') {
      throw new Error('El backend devolvió una respuesta vacía o inválida para el cliente.');
    }
    return customer;
  }
}
