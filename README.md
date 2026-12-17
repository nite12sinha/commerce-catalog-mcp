# Commerce Catalog MCP

A local, read-only Model Context Protocol (MCP) server that gives AI assistants typed tools to search products, read product details, and check inventory. The repo includes a synthetic homewares catalog, a deterministic client demonstration, and end-to-end tests against a child process over stdio.

This Codex-assisted portfolio project explores how a commerce team can give an assistant precise access to catalog data. The catalog is synthetic, and the demonstration runs locally without model credentials.

## Quick start

Requires Node.js 20.19 or later and npm. Install the locked packages from the repository root, then run the demo.

```sh
npm ci
npm run demo
npm test
```

The demo discovers the tools, searches for in-stock lamps, looks up one product, and compares an in-stock SKU with a known sold-out SKU. Each tool returns JSON structured data and a text representation for hosts that display tool results.

| Tool | Example arguments | Returns |
| --- | --- | --- |
| `search_products` | `{"query":"lamp","category":"lighting","inStockOnly":true}` | Matching products and a total count. Supports a result limit of 1–10. |
| `get_product` | `{"sku":"LAMP-01"}` | Product description, material, care, price, and stock. |
| `check_stock` | `{"sku":"LAMP-02"}` | Availability and unit count. An existing sold-out product returns zero. An unknown SKU returns a tool error. |

Prices use INR with integers in paise. The demo catalog lists the Ridge Desk Lamp at `249900` paise, or ₹2,499. Search matches every query word and accepts category and stock filters.

## Connect to Codex

With the server built, run these commands from the repository root in a POSIX shell. They use the actual executable path of Node and the absolute path to the compiled server.

```sh
npm run build
codex mcp add commerce-catalog -- "$(command -v node)" "$PWD/dist/server.js"
codex mcp list
```

Start a new Codex session and try this request.

> Use the commerce-catalog MCP tools to find an in-stock desk lamp. Give its SKU, INR price, stock count, and material based on the tool results.

A stdio host starts the server itself. Point the host directly at Node and `dist/server.js` so stdout carries only protocol messages. For another MCP host, use its local stdio configuration with the same command and argument. [Codex local MCP setup](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)

## Design and verification

```mermaid
flowchart LR
  A[Codex or local demo client] <-->|MCP over stdio| B[Catalog tools]
  B --> C[Validate inputs and outputs]
  C --> D[Synthetic catalog]
```

- `src/server.ts` registers the three tools using the official TypeScript SDK. Zod defines the request and response shapes.
- `src/catalog.ts` contains four in-memory sample products. The tools only read those records.
- `src/demo.ts` exercises the normal client path and closes the child process when finished.
- `src/server.test.ts` checks both the 2025-era handshake and 2026-07-28 protocol negotiation. The suite also covers tool discovery, validation, filtered search, result limits, no matches, details, and the difference between zero stock and an unknown SKU.

In a production integration, the catalog adapter would fetch data from an authorized commerce API. Authentication, access policies, audit records, price and inventory freshness, and data ownership would need their own design and tests. The current scope is a single-machine demonstration with fixed synthetic data.

[MCP TypeScript SDK](https://ts.sdk.modelcontextprotocol.io/v2/) · [MCP stdio transport](https://ts.sdk.modelcontextprotocol.io/v2/serving/stdio)
