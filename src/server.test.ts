import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Client } from "@modelcontextprotocol/client";
import { catalogTransport } from "./client.js";

const client = new Client({ name: "catalog-integration-tests", version: "1.0.0" });

before(async () => {
  await client.connect(catalogTransport());
});

after(async () => {
  await client.close();
});

test("negotiates stdio and advertises only three read-only tools with input and output schemas", async () => {
  assert.equal(client.getProtocolEra(), "legacy");
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(tool => tool.name).sort(), ["check_stock", "get_product", "search_products"]);
  for (const tool of tools) {
    assert.equal(tool.annotations?.readOnlyHint, true);
    assert.equal(tool.annotations?.openWorldHint, false);
    assert.equal(tool.inputSchema.type, "object");
    assert.equal(tool.outputSchema?.type, "object");
  }
});

test("negotiates the 2026-07-28 protocol and returns structured data", async () => {
  const current = new Client(
    { name: "catalog-modern-tests", version: "1.0.0" },
    { versionNegotiation: { mode: { pin: "2026-07-28" } } },
  );
  try {
    await current.connect(catalogTransport());
    assert.equal(current.getProtocolEra(), "modern");
    const { tools } = await current.listTools();
    assert.equal(tools.length, 3);
    const response = await current.callTool({ name: "check_stock", arguments: { sku: "LAMP-01" } });
    assert.ok(!response.isError);
    assert.deepEqual(response.structuredContent, { sku: "LAMP-01", available: true, unitsInStock: 12 });
  } finally {
    await current.close();
  }
});

test("combines search terms and inventory/category filters", async () => {
  const response = await client.callTool({
    name: "search_products",
    arguments: { query: "  DESK Lamp  ", category: "lighting", inStockOnly: true },
  });
  assert.ok(!response.isError);
  assert.deepEqual(response.structuredContent, {
    totalMatches: 1,
    products: [{ sku: "LAMP-01", name: "Ridge Desk Lamp", category: "lighting", currency: "INR", priceMinor: 249900 }],
  });
});

test("limits search output while preserving total matches", async () => {
  const response = await client.callTool({
    name: "search_products", arguments: { query: "lamp", limit: 1 },
  });
  const output = response.structuredContent as { products: unknown[]; totalMatches: number };
  assert.ok(!response.isError);
  assert.equal(output.totalMatches, 2);
  assert.equal(output.products.length, 1);
});

test("empty search matches return a typed empty result", async () => {
  const response = await client.callTool({
    name: "search_products", arguments: { query: "ottoman" },
  });
  assert.ok(!response.isError);
  assert.deepEqual(response.structuredContent, { products: [], totalMatches: 0 });
});

test("looks up product details by normalized SKU", async () => {
  const response = await client.callTool({
    name: "get_product", arguments: { sku: " lamp-01 " },
  });
  assert.ok(!response.isError);
  assert.match(JSON.stringify(response.structuredContent), /Oak and powder-coated steel/);
});

test("distinguishes a sold-out item from an unknown SKU", async () => {
  const soldOut = await client.callTool({
    name: "check_stock", arguments: { sku: "LAMP-02" },
  });
  assert.ok(!soldOut.isError);
  assert.deepEqual(soldOut.structuredContent, { sku: "LAMP-02", available: false, unitsInStock: 0 });

  const missing = await client.callTool({
    name: "check_stock", arguments: { sku: "LAMP-99" },
  });
  assert.equal(missing.isError, true);
  assert.match(JSON.stringify(missing.content), /Unknown SKU/);
});

test("rejects invalid inputs and leaves subsequent valid calls available", async () => {
  for (const args of [
    { query: "  " },
    { query: "lamp", limit: 11 },
    { query: "lamp", category: "unlisted" },
    { query: "lamp", write: true },
  ]) {
    const rejected = await client.callTool({ name: "search_products", arguments: args });
    assert.equal(rejected.isError, true);
  }

  const response = await client.callTool({ name: "check_stock", arguments: { sku: "LAMP-01" } });
  assert.deepEqual(response.structuredContent, { sku: "LAMP-01", available: true, unitsInStock: 12 });
});
