import { isIP } from "node:net";

type HeaderSource = Headers | Record<string, unknown> | undefined;

function readHeader(headers: HeaderSource, name: string) {
  if (!headers) {
    return null;
  }

  if (headers instanceof Headers) {
    return headers.get(name);
  }

  const value = headers[name] ?? headers[name.toLowerCase()];
  return Array.isArray(value) ? String(value[0] ?? "") : String(value ?? "");
}

export function getTrustedClientAddress(headers: HeaderSource) {
  if (process.env.TRUST_PROXY !== "true") {
    return "untrusted-client";
  }

  const candidate =
    readHeader(headers, "x-forwarded-for")?.split(",")[0]?.trim() ||
    readHeader(headers, "x-real-ip")?.trim() ||
    "";

  return isIP(candidate) ? candidate : "unknown-client";
}
