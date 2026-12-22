export const SAMPLE_FILE_NAME = 'store-api.yaml';

/** A small shop API for trying the import without a file. */
export const SAMPLE_SPEC = `openapi: 3.0.3
info: { title: Store API, version: 2.4.0 }
servers:
  - { url: https://staging.store.example.com/v2, description: Staging }
  - { url: https://api.store.example.com/v2, description: Production }
security: [{ bearer: [] }]
paths:
  /auth/login:
    post:
      tags: [Auth]
      summary: Sign in and get a token
      security: []
      requestBody: { content: { application/json: { schema: { required: [email, password], properties: { email: { type: string }, password: { type: string } } } } } }
      responses: { '200': { description: Token }, '401': { description: Wrong credentials } }
  /auth/refresh:
    post:
      tags: [Auth]
      summary: Refresh a token
      responses: { '200': { description: Token }, '401': { description: Expired } }
  /products:
    get:
      tags: [Products]
      summary: List products
      parameters:
        - { name: page, in: query, schema: { type: integer } }
        - { name: category, in: query, schema: { type: string } }
      responses: { '200': { description: Products } }
    post:
      tags: [Products]
      summary: Add a product
      requestBody: { content: { application/json: { schema: { required: [name, price], properties: { name: { type: string }, price: { type: number }, stock: { type: integer } } } } } }
      responses: { '201': { description: Created }, '400': { description: Invalid }, '401': { description: No token } }
  /products/{productId}:
    parameters: [{ name: productId, in: path, required: true, schema: { type: string } }]
    get:
      tags: [Products]
      summary: Get one product
      responses: { '200': { description: Product }, '404': { description: Not found } }
    patch:
      tags: [Products]
      summary: Update a product
      requestBody: { content: { application/json: { schema: { properties: { price: { type: number }, stock: { type: integer } } } } } }
      responses: { '200': { description: Updated }, '400': { description: Invalid }, '404': { description: Not found } }
    delete:
      tags: [Products]
      summary: Remove a product
      responses: { '204': { description: Removed }, '404': { description: Not found } }
  /orders:
    get:
      tags: [Orders]
      summary: List orders
      parameters: [{ name: status, in: query, schema: { type: string } }]
      responses: { '200': { description: Orders }, '401': { description: No token } }
    post:
      tags: [Orders]
      summary: Place an order
      requestBody: { content: { application/json: { schema: { required: [items, addressId], properties: { items: { type: array }, addressId: { type: string }, coupon: { type: string } } } } } }
      responses: { '201': { description: Created }, '400': { description: Invalid }, '409': { description: Out of stock } }
  /orders/{orderId}:
    get:
      tags: [Orders]
      summary: Get one order
      parameters: [{ name: orderId, in: path, required: true, schema: { type: string } }]
      responses: { '200': { description: Order }, '404': { description: Not found } }
  /orders/{orderId}/cancel:
    post:
      tags: [Orders]
      summary: Cancel an order
      parameters: [{ name: orderId, in: path, required: true, schema: { type: string } }]
      responses: { '200': { description: Cancelled }, '404': { description: Not found }, '409': { description: Already shipped } }
  /payments:
    post:
      tags: [Payments]
      summary: Pay for an order
      requestBody: { content: { application/json: { schema: { required: [orderId, amount, method], properties: { orderId: { type: string }, amount: { type: number }, method: { type: string } } } } } }
      responses: { '201': { description: Paid }, '402': { description: Declined }, '422': { description: Invalid } }
  /payments/{paymentId}/refund:
    post:
      tags: [Payments]
      summary: Refund a payment
      parameters: [{ name: paymentId, in: path, required: true, schema: { type: string } }]
      responses: { '200': { description: Refunded }, '404': { description: Not found } }
  /payments/{paymentId}/capture:
    put:
      tags: [Payments]
      summary: Capture a held payment
      deprecated: true
      parameters: [{ name: paymentId, in: path, required: true, schema: { type: string } }]
      responses: { '200': { description: Captured }, '404': { description: Not found } }
`;
