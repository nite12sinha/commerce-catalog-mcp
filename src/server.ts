import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";
import { catalog, categories, productRecord, sku, stockRecord, summary } from "./catalog.js";

const readOnly = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

function result<T>(value: T) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(value) }],
    structuredContent: value,
  };
}

function missingProduct() {
  return {
    content: [{ type: "text" as const, text: "Unknown SKU. Use search_products to find an existing product." }],
    isError: true as const,
  };
}

function createServer() {
  const server = new McpServer({
    name: "commerce-catalog-mcp",
    version: "1.0.0",
  });

  server.registerTool("search_products", {
    title: "Search catalog",
    description: "Find products by case-insensitive SKU, name, category, description, or material. All words must match. Returns synthetic prices only.",
    inputSchema: z.strictObject({
      query: z.string().trim().min(1).max(80).describe("Words to match, such as desk lamp."),
      category: categories.optional(),
      inStockOnly: z.boolean().optional(),
      limit: z.number().int().min(1).max(10).optional().describe("Maximum rows returned. Defaults to 5."),
    }),
    outputSchema: z.strictObject({ products: z.array(summary), totalMatches: z.number().int().nonnegative() }),
    annotations: readOnly,
  }, async ({ query, category, inStockOnly = false, limit = 5 }) => {
    const terms = query.toLowerCase().split(/\s+/);
    const matches = catalog.filter(product => {
      if (category && product.category !== category) return false;
      if (inStockOnly && product.unitsInStock === 0) return false;
      const searchable = [
        product.sku, product.name, product.category, product.description, product.material,
      ].join(" ").toLowerCase();
      return terms.every(term => searchable.includes(term));
    });

    return result({
      totalMatches: matches.length,
      products: matches.slice(0, limit).map(({ sku, name, category, currency, priceMinor }) => ({
        sku, name, category, currency, priceMinor,
      })),
    });
  });

  server.registerTool("get_product", {
    title: "Read product details",
    description: "Read one synthetic product record, including its material and care instructions.",
    inputSchema: z.strictObject({ sku }),
    outputSchema: productRecord,
    annotations: readOnly,
  }, async ({ sku }) => {
    const product = catalog.find(record => record.sku === sku.toUpperCase());
    return product ? result(product) : missingProduct();
  });

  server.registerTool("check_stock", {
    title: "Check product stock",
    description: "Read the quantity in synthetic stock for an exact SKU. A known SKU can have zero stock.",
    inputSchema: z.strictObject({ sku }),
    outputSchema: stockRecord,
    annotations: readOnly,
  }, async ({ sku }) => {
    const product = catalog.find(record => record.sku === sku.toUpperCase());
    if (!product) return missingProduct();

    return result({
      sku: product.sku,
      available: product.unitsInStock > 0,
      unitsInStock: product.unitsInStock,
    });
  });

  return server;
}

serveStdio(createServer);
