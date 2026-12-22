import { describe, expect, it } from 'vitest';
import { readSpec } from './readSpec';

const OPENAPI = `
openapi: 3.0.3
info: { title: Clinic API, version: 1.2.0 }
security: [{ bearer: [] }]
servers:
  - { url: https://api.example.com/v1/, description: Production }
  - { url: /v1 }
paths:
  /visits/{id}:
    parameters: [{ $ref: '#/components/parameters/Id' }]
    get:
      tags: [Visits]
      summary: Get a visit
      responses: { '200': { description: OK }, '404': { description: Missing } }
    delete:
      deprecated: true
      security: []
      responses: { '204': { description: Gone } }
  /visits:
    post:
      requestBody:
        content: { application/json: { schema: { $ref: '#/components/schemas/Visit' } } }
      responses: { '201': { description: Created } }
components:
  parameters:
    Id: { name: id, in: path, required: true, schema: { type: integer } }
  schemas:
    Visit: { type: object, required: [doctor], properties: { doctor: { type: string }, note: { type: string } } }
`;

describe('readSpec', () => {
  it('reads endpoints, references and security from OpenAPI YAML', () => {
    const spec = readSpec(OPENAPI, 'clinic.yaml');
    expect(spec).toMatchObject({ title: 'Clinic API', version: '1.2.0', openApiVersion: '3.0.3' });
    expect(spec.endpoints).toMatchObject([
      {
        id: 'GET /visits/{id}',
        tag: 'Visits',
        secured: true,
        fields: [{ name: 'id', in: 'path', type: 'integer', required: true }],
        responses: ['200', '404'],
      },
      { id: 'DELETE /visits/{id}', tag: 'Other', deprecated: true, secured: false },
      {
        id: 'POST /visits',
        fields: [
          { name: 'doctor', in: 'body', required: true },
          { name: 'note', in: 'body', required: false },
        ],
      },
    ]);
    expect(JSON.parse(spec.json).info.title).toBe('Clinic API');
  });

  it('keeps only servers with a full address', () => {
    expect(readSpec(OPENAPI, 'clinic.yaml').servers).toEqual([
      { url: 'https://api.example.com/v1', name: 'Production' },
    ]);
  });

  it('reads Swagger 2 JSON', () => {
    const spec = readSpec(
      JSON.stringify({
        swagger: '2.0',
        host: 'api.example.com',
        basePath: '/v2',
        paths: {
          '/pets': {
            post: {
              parameters: [
                { in: 'body', name: 'pet', schema: { required: ['name'], properties: { name: { type: 'string' } } } },
              ],
            },
          },
        },
      }),
      'pets.json'
    );
    expect(spec.title).toBe('pets.json');
    expect(spec.servers).toEqual([
      { url: 'https://api.example.com/v2', name: 'https://api.example.com/v2' },
    ]);
    expect(spec.endpoints[0].fields).toEqual([
      { name: 'name', in: 'body', type: 'string', required: true },
    ]);
  });

  it('survives circular and external references', () => {
    const spec = readSpec(
      JSON.stringify({
        openapi: '3.1.0',
        paths: {
          '/a': { get: { parameters: [{ $ref: '#/components/parameters/Loop' }, { $ref: 'other.yaml#/X' }] } },
        },
        components: { parameters: { Loop: { $ref: '#/components/parameters/Loop' } } },
      }),
      'loop.json'
    );
    expect(spec.endpoints[0].fields).toEqual([]);
  });

  it.each([
    ['{ "a": ', /not valid JSON or YAML/],
    ['{ "name": "x" }', /not an OpenAPI or Swagger file/],
    ['just text', /not an OpenAPI or Swagger file/],
    ['{ "openapi": "3.0.0", "paths": {} }', /no endpoints/],
  ])('explains what is wrong with %s', (text, message) => {
    expect(() => readSpec(text, 'file')).toThrow(message);
  });
});
