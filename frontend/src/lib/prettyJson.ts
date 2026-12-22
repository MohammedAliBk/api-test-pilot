/** The value inside the JSON, or the text itself when it is not JSON. */
export function parseJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return json;
  }
}

/** Indents JSON and leaves any other text as it is. */
export function prettyJson(json: string): string {
  const value = parseJson(json);
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}

/** One line, without quotes around text. */
export function plainJson(json: string): string {
  const value = parseJson(json);
  return typeof value === 'string' ? value : JSON.stringify(value);
}
