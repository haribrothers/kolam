import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { rupees } from "./format";
import { productById, products } from "./products";
import { findCoupon, totals } from "./store-config";

const cart = [
  { id: "kolam-mug-indigo", quantity: 2 },
  { id: "stoneware-bowl-set-of-4", quantity: 1 },
  { id: "clay-diya-pair", quantity: 1 },
];

describe("US-BLK-46 the shop's sample rules", () => {
  it("adds up the cart, takes the coupon off and names the tax inside the total", () => {
    expect(totals(cart, { coupon: "FIRST10", delivery: "standard" })).toEqual({
      subtotal: 7450,
      discount: 745,
      shipping: 0,
      total: 6705,
      gst: 718,
    });
  });

  it("charges for express, and for standard once the discount takes the order under ₹2,000", () => {
    expect(totals(cart, { coupon: "FIRST10", delivery: "express" })).toMatchObject({
      shipping: 250,
      total: 6955,
    });
    const order = [{ id: "own", price: 2000, quantity: 1 }];
    expect(totals(order, { delivery: "standard" }).shipping).toBe(0);
    expect(totals(order, { coupon: "FIRST10", delivery: "standard" })).toMatchObject({
      discount: 200,
      shipping: 99,
      total: 1899,
    });
  });

  it("rounds to whole rupees, and an empty order costs nothing", () => {
    expect(totals([{ id: "own", price: 1455, quantity: 1 }], { coupon: "FIRST10" }).discount).toBe(
      146,
    );
    expect(totals([], { delivery: "express" })).toEqual({
      subtotal: 0,
      discount: 0,
      shipping: 0,
      total: 0,
      gst: 0,
    });
  });

  it("knows a coupon however it is typed, and no other", () => {
    expect(findCoupon(" first10 ")).toBe("FIRST10");
    expect(findCoupon("FIRST20")).toBeUndefined();
    expect(findCoupon("constructor")).toBeUndefined();
    expect(totals(cart, { coupon: "FIRST20" }).discount).toBe(0);
  });
});

describe("US-BLK-40 the shop's products", () => {
  it("writes prices in rupees, grouped as in India", () => {
    expect(rupees(1200)).toBe("₹1,200");
    expect(rupees(124560)).toBe("₹1,24,560");
  });

  it("has eight products, each with its photo in the item", () => {
    expect(products).toHaveLength(8);
    expect(new Set(products.map(({ id }) => id)).size).toBe(8);
    for (const { photo } of products) {
      const file = photo.replace("/images/mitti/", "");
      expect(existsSync(path.join(__dirname, "../../../kits/assets/mitti", file)), photo).toBe(
        true,
      );
    }
    expect(productById("kolam-mug-indigo")?.name).toBe("Kolam Mug, Indigo");
    expect(productById("missing")).toBeUndefined();
  });
});
