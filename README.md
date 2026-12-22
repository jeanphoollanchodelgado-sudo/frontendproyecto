# Zapateriaweb

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.31.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner and
generate the LCOV coverage report used by SonarQube, use:

```bash
npm test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Backend connection

The generated OpenAPI client under `src/app/api` uses the root URL provided by
`src/environments/environment.ts`. Development targets `http://localhost:8080`;
`src/environments/environment.prod.ts` intentionally leaves `apiUrl` empty until
the deployed backend URL is known. Configure that real URL before deployment;
no production address is assumed.

The API client is configured in `src/app/app.config.ts`, and PrimeNG's Aura
theme and PrimeIcons are loaded globally. To start the frontend, run
`npm start` from this folder and open `http://localhost:4200/`. To verify a
production build, run `npm run build`.

## Visual structure

- `/` is the public storefront landing page.
- `/catalogo` loads products from the backend; `/productos/:id` shows a
  product's detail. Catalog access requires a CLIENTE or ADMIN session.
  `/marcas` and homepage categories load public backend data. `/mi-cuenta`
  provides login, registration, session details, and sign-out. `/carrito`,
  `/checkout`, and `/mis-pedidos` use the authenticated customer's server-side
  cart and orders.
- `/admin` opens the dashboard. `/admin/productos` manages products,
  `/admin/marcas` manages brands, and `/admin/categorias` manages categories;
  `/admin/variantes` manages product variants, `/admin/inventario` shows stock,
  `/admin/movimientos-stock` shows movement history, and `/admin/clientes`
  manages customers. `/admin/pedidos` provides read-only order details and
  `/admin/pagos` lists payments and supports academic payment simulations.
  `/admin/comprobantes` lists, creates, and downloads academic receipt PDFs.
  Other administrative sections remain placeholders.
- Unknown routes display the 404 page.

The homepage's featured product cards remain explicitly illustrative
placeholders; category names come from the backend. The `/admin/dashboard` page
loads its indicators and recent activity from the existing backend services.
Authentication metadata and the bearer token are stored in the current
browser tab's `sessionStorage`; passwords are not stored. The admin route guard
improves navigation UX; backend authorization remains authoritative and is the
actual access control.

## Administrative dashboard

The dashboard reuses the existing product, customer, order, payment, receipt,
variant, and stock-movement list services. It requests each list once per load;
the current API endpoints return complete lists without pagination. Failed
sources are reported separately and are not displayed as zero. Brand and
category lists are not requested because this dashboard has no indicator that
uses them.

Counts are based on unique backend identifiers. Pending and paid orders use the
backend's `Pendiente` and `Pagado` statuses; approved-payment count uses
`APPROVED`. Sales income sums each paid order's returned `total` once, and does
not add payment amounts. Orders missing a total are reported separately. The
seven-day sales chart uses that order total and the payment date only when there
is exactly one approved payment for the order; it is omitted when the source
data cannot support it.

Status distributions use the statuses actually returned by the APIs. The
top-selling products list aggregates quantities from backend `SALE` inventory
movements, which are generated during payment confirmation. Stock alerts
include only active variants with a known stock value. Since the backend
defines no low-stock rule, the dashboard starts with a local visual threshold
of 5 units; an administrator can change it on the page. A value of zero or
below is classified as out of stock, and values from 1 through the selected
threshold are classified as low stock. This threshold is not a backend rule.
Charts use CSS and require no additional charting dependency.

## Product module

The product module uses the generated API functions for:

- `GET /api/product` — list products; name search is filtered in the client.
- `GET /api/product/{id}` — product detail.
- `POST /api/product` — create.
- `PUT /api/product/{id}` — update.
- `DELETE /api/product/{id}` — delete after confirmation.
- `GET /api/category` and `GET /api/brand` — required references for product
  create/update forms.

The generated product functions had `void` response types and hard-coded
example IDs. The product, brand, and category functions used by these modules
were corrected to match backend response types and use dynamic identifiers.
The backend sets `status` to `ACTIVE` on create/update and exposes no
status-only endpoint, so the UI does not offer a status toggle. Product prices
are displayed in Peruvian soles (PEN) in the Angular interface.

The public catalog GET operations return `ProductCatalogResponse`, which
intentionally omits `purchasePrice` and includes safe brand/category IDs and
names for storefront cards and product details. The admin page additionally
calls `GET /api/product/admin` through
`ProductApiService` for `ProductResponse`, so its table and edit form retain
purchase price, brand, and category after a reload without exposing purchase
costs to customers. The route is restricted to ADMIN. Product create/update
also return `ProductResponse`.
The storefront catalog search calls `GET /api/product/search` with the search
term and page parameters, so filtering and pagination run in the backend.

Product, order, payment, checkout, and receipt amounts are displayed in
Peruvian soles (PEN) on the frontend. The backend still stores numeric amounts;
no database schema change is needed for this display choice.

## Brand and category modules

The administrative pages use the generated API client through
`BrandApiService` and `CategoryApiService`:

- Brands: `GET /api/brand`, `GET /api/brand/{id}`, `POST /api/brand`,
  `PUT /api/brand/{id}`, and `DELETE /api/brand/{id}`.
- Categories: `GET /api/category`, `GET /api/category/{id}`,
  `POST /api/category`, `PUT /api/category/{id}`, and
  `DELETE /api/category/{id}`.

Create and update accept `name` and `description`, and return the saved entity.
The backend assigns `ACTIVE` on create and update; it does not expose a
status-only operation. Deletion returns `204 No Content` and can fail if a
record is still referenced by products. Product forms load their category and
brand options from these same services. The store's `/marcas` page and
homepage category section use the public GET operations.

## Product variants and inventory

The variant, inventory, and movement history pages use:

- Variants: `GET /api/product-variant`,
  `GET /api/product-variant/{id}`, `POST /api/product-variant`,
  `PUT /api/product-variant/{id}`, and `DELETE /api/product-variant/{id}`.
- Inventory history and movements:
  `GET /api/stock-movement`, `GET /api/stock-movement/{id}`, and
  `POST /api/stock-movement`.
- The movement form reads `/api/user` only to select the required user ID;
  that endpoint returns `UserResponse` without a password.

Variants are created with zero stock and `Activo` status. The variant DELETE
endpoint is a soft deactivation, not a physical delete. Variant updates change
product, size, color, and barcode; they do not change stock or status.
Inventory allows `ENTRY`, `EXIT`, and `ADJUSTMENT`. An adjustment quantity is
the resulting stock, exits are checked by the backend, and `SALE` movements
are generated during payment confirmation. The backend preserves movement
history; its DELETE operation always rejects deletion, so the UI exposes no
delete action. The backend requires a valid user for a manual movement, which
the form selects from real user records.
Manual movements require a positive integer quantity, so the current API does
not permit adjusting stock to zero through `ADJUSTMENT`.
These APIs are ADMIN-only under the current Spring Security rules. In
particular, CLIENTE can read `/api/product` but cannot read product variants,
so the storefront cannot validate sizes/stock or add an item to its local cart
until the backend grants the appropriate safe read access.

## Customer module

The customer administration uses:

- `GET /api/customer` and `GET /api/customer/{id}` to list and consult
  `CustomerResponse`.
- `POST /api/customer` and `PUT /api/customer/{id}` to save the fields from
  `CustomerRequest`.
- `DELETE /api/customer/{id}` to delete a customer; the backend returns
  `204 No Content`.
- `GET /api/user` only to select an existing account. Its `UserResponse`
  excludes passwords.

A customer must be linked to an existing user through `idUser`; the UI does
not create accounts or request passwords. The entity maps the relationship as
one-to-one, so accounts already linked to another customer are excluded from
the selector. The request only requires `idUser`; document number is limited to
20 characters and business name to 200. No customer status operation exists.

## Shopping cart

The customer cart is stored by the backend and scoped to the authenticated
CLIENTE from the JWT subject. Angular calls `GET /api/cart/me`,
`POST /api/cart/me/details`, `PUT /api/cart/me/details/{idCartDetail}`, and
`DELETE /api/cart/me/details/{idCartDetail}` (or `/api/cart/me/details` to
clear it). These routes do not accept customer or cart IDs from the browser.
The backend validates active products/variants and available stock, and
calculates prices and totals from current product data.

The administrative cart and cart-detail routes remain available to ADMIN for
management. They are separate from the customer `/me` routes and are not used
by the storefront.

## Orders

The administrative order page uses `GET /api/order` and
`GET /api/order/{id}` for `OrderResponse`, plus `GET /api/order-detail` for
`OrderDetailResponse`. The detail endpoint returns all lines; the frontend
filters them by `idOrder` because there is no endpoint to list lines by order.
The response contains the order status, customer name/ID, delivery fields,
line quantities and price snapshots, subtotal, IGV, and total. It does not
include a payment status. The detail view reads payment statuses through
`GET /api/payment/order/{idOrder}`; it does not create, simulate, or update
payments.

Customer checkout uses `GET /api/order/me/checkout-summary` and
`POST /api/order/me`; the backend resolves the active cart from the JWT
subject, recalculates current prices, validates stock, and creates the order
and its line snapshots transactionally. It does not accept a cart/customer ID
or client-supplied totals. `GET /api/order/me` and
`GET /api/order/me/{id}` return only the authenticated customer's orders.
Order creation does not reserve or decrement stock; stock movements are
generated when an administrator approves the academic payment simulation.
The administrative `POST /api/order` route remains separate.

## Payments

The payment administration page uses:

- `GET /api/payment` and `GET /api/payment/{id}` to list and consult the
  `PaymentResponse` fields.
- `POST /api/payment` to register a pending payment for a backend order.
  The backend takes the amount from the order; the frontend sends no amount.
- `POST /api/payment/{idPayment}/simulate` with one of the backend-supported
  results: `APPROVED`, `REJECTED`, or `PENDING`.
- `GET /api/order` after a simulation to refresh the order state.

For a new simulation, the page selects a real pending order without an active
payment, registers a payment with the explicitly academic method/provider, then
calls the backend simulation endpoint after user confirmation. Existing
pending payments can also be simulated from their row. A pending result leaves
the payment and order pending. A rejected result marks the payment
`Rechazado`; it does not confirm the order or change inventory. An approved
result marks the payment `APPROVED`, the order `Pagado`, and the backend
registers `SALE` stock movements in the same payment-confirmation flow. The
frontend does not issue stock movements or accept card numbers, CVVs, bank
passwords, or gateway credentials; this is not a real payment-gateway
integration.

The backend's active-payment check prevents creating another pending or
approved payment for the same order. Rejected payments do not count as active,
so a pending order can be selected for another attempt. Payment and payment
simulation endpoints are ADMIN-only; customer checkout creates a pending
order but does not initiate a payment.
The backend order controller has no update or delete operation; order details
do expose write endpoints, but they are not used to avoid changing order lines
without recalculating the order totals. The order status is set to `Pendiente`
on creation and becomes `Pagado` after an approved payment simulation. Payment
records can report `Pendiente`, `APPROVED`, or `Rechazado`; the page displays
the returned values without offering status changes. Backend authorization
requires ADMIN for payment and simulation operations.

## Receipts

The administrative receipt page uses:

- `GET /api/receipt` and `GET /api/receipt/{idReceipt}` for listing and detail.
- `POST /api/receipt` to generate a receipt for a paid order. It sends the
  selected order ID, `BOLETA`/`FACTURA`, and the document/name/address from that
  order's existing customer record; it does not send or recalculate amounts.
- `GET /api/receipt/{idReceipt}/pdf` for the backend-stored PDF (`application/pdf`,
  attachment filename `<receiptNumber>.pdf`).

The PDF is generated with PDFBox on the backend and stored in the receipt
record's `pdfFile` field. The frontend receives it as a `Blob`, validates the
MIME type, then allows download or browser preview. If the browser cannot read
`Content-Disposition` cross-origin, the filename falls back to the real
receipt number returned by the API.

The backend permits creation only for an order whose status is `Pagado`, with
order lines and complete subtotal/IGV/total values. It accepts `BOLETA` or
`FACTURA`; a factura requires a customer RUC of 11 digits, while a boleta
requires an 8-digit DNI or 11-digit RUC. The customer is loaded from the order's
actual `idCustomer`; the UI does not accept a customer ID or identity details
from arbitrary input. The frontend filters out orders that already appear in
the receipt list and checks again immediately before creation. The backend
also enforces a one-to-one order/receipt relation and rejects duplicates.

`ReceiptResponse` has no status field, so the interface does not invent one.
Subtotal, IGV and total are displayed as returned by the backend. Both the
page and generated document identify these as academic demonstrations, not
official SUNAT electronic tax documents. Receipt, customer, and order
endpoints require ADMIN. The backend's CORS configuration allows
`http://localhost:4200` in development and exposes the PDF filename header.

## Security review and deployment blockers

The backend uses stateless Bearer JWT authentication. Login and registration
are public; brand/category GET operations are public; product GET is available
to CLIENTE and ADMIN; customer cart/order `/me` routes require CLIENTE; other
management operations require ADMIN. Registration assigns CLIENTE on the
backend, passwords are BCrypt encoded, and the authentication response
includes the token, user ID, email, and role. CORS is configured for the
Angular development origin; it is not itself an authorization control.

Customer cart and order routes are scoped to the authenticated CLIENTE and
enforce ownership in the backend. Customer administration, payment simulation,
and receipts remain ADMIN-only; customer checkout does not yet include a
customer-facing payment flow. Before public deployment, decide and implement
any real payment integration, review payment simulation and inventory
workflows, and configure TLS, production CORS allowlists, and response
security headers. The Angular route guard improves navigation UX but is not
an access control; backend authorization remains the security boundary.

`application.properties` currently contains configured database connection
values. Their values are intentionally not repeated here. Move credentials
out of source-controlled configuration into deployment secrets, restrict the
database account to least privilege, and rotate any real credentials that
have been exposed. The frontend contains no database or payment-gateway
credentials and does not collect card numbers or CVVs.

The Angular admin route guard redirects anonymous users to `/mi-cuenta` and
CLIENTE users to the storefront; backend API requests still independently
enforce authorization. On HTTP 401, the interceptor clears the browser-tab
session and returns to `/mi-cuenta`; HTTP 403 is reported to the user. The
interceptor attaches tokens only to configured backend API requests and
excludes login/registration. Product images are rendered as images, not HTML;
dynamic product images use `referrerpolicy="no-referrer"`.

The production environment intentionally has no backend URL configured. Set
the real deployed API URL and backend CORS origin before deployment. Live
development integration has been exercised against the running API; it does
not replace testing an ADMIN account or configuring production infrastructure.

**Deployment status: not production-ready.** A production URL and CORS
configuration, TLS, deployment secrets, a real payment flow if required, and
production integration tests remain prerequisites.
