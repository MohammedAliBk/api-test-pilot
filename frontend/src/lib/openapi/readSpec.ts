import { parse } from 'yaml';
import type { HttpMethod } from '@/lib/api';

export interface SpecField {
  name: string;
  in: string;
  type: string;
  required: boolean;
}

export interface SpecEndpoint {
  /** Method and path, unique within one file. */
  id: string;
  method: HttpMethod;
  path: string;
  tag: string;
  summary: string;
  deprecated: boolean;
  secured: boolean;
  fields: SpecField[];
  responses: string[];
}

export interface SpecServer {
  url: string;
  name: string;
}

export interface Spec {
  fileName: string;
  title: string;
  version: string;
  openApiVersion: string;
  servers: SpecServer[];
  endpoints: SpecEndpoint[];
  /** The whole document as JSON, whichever format the file used. */
  json: string;
}

/** Thrown with a message that is ready to show to the user. */
export class SpecError extends Error {}

const METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];
const MAX_REF_DEPTH = 10;

/** A node of a document we did not write, so any property may be missing or of another type. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = Record<string, any>;

const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const asNode = (value: unknown): Node => (isNode(value) ? value : {});
const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const asText = (value: unknown, fallback = ''): string =>
  value === undefined || value === null ? fallback : String(value);

function parseDocument(text: string): Node {
  let document: unknown;
  try {
    document = parse(text);
  } catch (error) {
    const [reason] = asText((error as Error).message).split('\n');
    throw new SpecError(`This file is not valid JSON or YAML. ${reason}`);
  }
  if (!isNode(document) || !(document.openapi || document.swagger)) {
    throw new SpecError(
      'This is not an OpenAPI or Swagger file. It has no "openapi" or "swagger" version at the top.'
    );
  }
  return document;
}

/** Follows local references. Anything else resolves to an empty node. */
function createResolver(document: Node) {
  return (value: unknown): Node => {
    let node = asNode(value);
    for (let depth = 0; typeof node.$ref === 'string'; depth++) {
      if (depth === MAX_REF_DEPTH || !node.$ref.startsWith('#/')) return {};
      const keys = node.$ref.slice(2).split('/');
      node = asNode(
        keys.reduce<unknown>(
          (parent, key) => asNode(parent)[key.replace(/~1/g, '/').replace(/~0/g, '~')],
          document
        )
      );
    }
    return node;
  };
}

/** Only absolute addresses, because the tests need a host to call. */
function readServers(document: Node): SpecServer[] {
  const servers = document.swagger
    ? document.host
      ? [{ url: `${asList(document.schemes)[0] ?? 'https'}://${document.host}${document.basePath ?? ''}` }]
      : []
    : asList(document.servers).map(asNode);
  return servers
    .map((server: Node) => {
      const url = asText(server.url).replace(/\/$/, '');
      return { url, name: asText(server.description, url) };
    })
    .filter(
      ({ url }, index, all) =>
        /^https?:\/\//.test(url) && all.findIndex((other) => other.url === url) === index
    );
}

export function readSpec(text: string, fileName: string): Spec {
  const document = parseDocument(text);
  const resolve = createResolver(document);
  const endpoints: SpecEndpoint[] = [];

  for (const [path, rawItem] of Object.entries(asNode(document.paths))) {
    const item = resolve(rawItem);
    for (const method of METHODS) {
      const operation = item[method.toLowerCase()];
      if (!isNode(operation)) continue;

      const parameters = [...asList(item.parameters), ...asList(operation.parameters)].map(resolve);
      const media = Object.values(asNode(resolve(operation.requestBody).content))[0];
      // Swagger 2 describes the body as a parameter.
      const body = resolve((asNode(media).schema ?? parameters.find((p) => p.in === 'body')?.schema));
      const requiredInBody = asList(body.required);

      endpoints.push({
        id: `${method} ${path}`,
        method,
        path,
        tag: asText(asList(operation.tags)[0], 'Other'),
        summary: asText(operation.summary ?? operation.operationId),
        deprecated: operation.deprecated === true,
        secured: asList(operation.security ?? document.security).length > 0,
        fields: [
          ...parameters
            .filter((p) => p.name && p.in !== 'body')
            .map((p) => ({
              name: asText(p.name),
              in: asText(p.in),
              type: asText(resolve(p.schema).type ?? p.type, 'any'),
              required: p.required === true,
            })),
          ...Object.entries(asNode(body.properties)).map(([name, schema]) => ({
            name,
            in: 'body',
            type: asText(resolve(schema).type, 'object'),
            required: requiredInBody.includes(name),
          })),
        ],
        responses: Object.keys(asNode(operation.responses)),
      });
    }
  }

  if (!endpoints.length) {
    throw new SpecError('This file has no endpoints. Check that its "paths" section is not empty.');
  }

  const info = asNode(document.info);
  return {
    fileName,
    title: asText(info.title, fileName),
    version: asText(info.version),
    openApiVersion: asText(document.openapi ?? document.swagger),
    servers: readServers(document),
    endpoints,
    json: JSON.stringify(document),
  };
}
