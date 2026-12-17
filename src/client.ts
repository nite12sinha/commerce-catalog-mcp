import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { fileURLToPath } from "node:url";

export function catalogTransport() {
  return new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL("./server.js", import.meta.url))],
  });
}

export async function withCatalogClient<T>(useClient: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ name: "catalog-local-client", version: "1.0.0" });

  try {
    await client.connect(catalogTransport());
    return await useClient(client);
  } finally {
    await client.close();
  }
}
