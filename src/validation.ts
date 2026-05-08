const SERVER_NAME_PATTERN = /^[a-z][a-z0-9-]{1,48}[a-z0-9]$/;
const RESERVED_SERVER_NAMES = new Set(["gateway", "mcp-gateway", "system", "admin", "root", "default"]);

export function validateServerName(name: string): string[] {
  const errors: string[] = [];
  if (!SERVER_NAME_PATTERN.test(name)) {
    errors.push("name must be lowercase kebab-case, 3-50 chars, start with a letter, and contain only a-z, 0-9, and hyphen");
  }
  if (name.includes("__")) errors.push("name must not contain double underscore because gateway uses namespace separator '__'");
  if (RESERVED_SERVER_NAMES.has(name)) errors.push(`name '${name}' is reserved`);
  return errors;
}

export function assertServerName(name: string): void {
  const errors = validateServerName(name);
  if (errors.length > 0) throw new Error(errors.join("; "));
}
