import * as z from "zod/v4";

export const categories = z.enum(["drinkware", "lighting", "textiles"]);
export const sku = z.string().trim().regex(/^[A-Za-z0-9-]{3,24}$/).describe("Product SKU, such as LAMP-01.");

export const summary = z.strictObject({
  sku: z.string(),
  name: z.string(),
  category: categories,
  currency: z.literal("INR"),
  priceMinor: z.number().int().positive().describe("Price in paise."),
});

export const productRecord = summary.extend({
  description: z.string(),
  material: z.string(),
  care: z.string(),
  unitsInStock: z.number().int().nonnegative(),
});

export const stockRecord = z.strictObject({
  sku: z.string(),
  available: z.boolean(),
  unitsInStock: z.number().int().nonnegative(),
});

export const catalog: ReadonlyArray<Readonly<z.infer<typeof productRecord>>> = [
  {
    sku: "LAMP-01",
    name: "Ridge Desk Lamp",
    category: "lighting",
    currency: "INR",
    priceMinor: 249900,
    description: "A compact desk lamp with an adjustable shade and oak base.",
    material: "Oak and powder-coated steel",
    care: "Unplug before wiping with a dry cloth.",
    unitsInStock: 12,
  },
  {
    sku: "LAMP-02",
    name: "Loft Reading Lamp",
    category: "lighting",
    currency: "INR",
    priceMinor: 469900,
    description: "A freestanding reading lamp with a directional shade.",
    material: "Powder-coated steel",
    care: "Unplug before wiping with a dry cloth.",
    unitsInStock: 0,
  },
  {
    sku: "MUG-01",
    name: "Harbor Stoneware Mug",
    category: "drinkware",
    currency: "INR",
    priceMinor: 64900,
    description: "An indigo-glazed 350 mL mug with a rounded handle.",
    material: "Glazed stoneware",
    care: "Hand wash with mild detergent.",
    unitsInStock: 8,
  },
  {
    sku: "TOWEL-01",
    name: "Coast Cotton Hand Towel",
    category: "textiles",
    currency: "INR",
    priceMinor: 89900,
    description: "A woven cotton hand towel in sand and indigo stripes.",
    material: "Cotton",
    care: "Machine wash at 30°C. Air dry.",
    unitsInStock: 3,
  },
];
