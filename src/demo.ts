import { withCatalogClient } from "./client.js";

await withCatalogClient(async client => {
  const { tools } = await client.listTools();
  console.log("Connected via MCP stdio:", tools.map(tool => tool.name).join(", "));

  for (const call of [
    { name: "search_products", arguments: { query: "lamp", inStockOnly: true } },
    { name: "get_product", arguments: { sku: "LAMP-01" } },
    { name: "check_stock", arguments: { sku: "LAMP-01" } },
    { name: "check_stock", arguments: { sku: "LAMP-02" } },
  ]) {
    const response = await client.callTool(call);
    if (response.isError) {
      throw new Error(`Tool ${call.name} failed: ${JSON.stringify(response.content)}`);
    }
    console.log(`\n${call.name} ${JSON.stringify(call.arguments)}`);
    console.log(JSON.stringify(response.structuredContent, null, 2));
  }
});
