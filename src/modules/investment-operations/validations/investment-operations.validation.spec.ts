import { describe, expect, it } from "vitest";
import { investmentOperationSchema } from "./investment-operations.validation";

const base = {
  platformOption: "IOL",
  customPlatform: "",
  ticker: "USD",
  sourceTicker: "ARS",
  sourceQuantity: 1000,
  type: "conversion",
  operationDate: "2026-10-01",
  quantity: 1,
  totalAmount: 1,
  currency: "USD",
  exchangeRateArsPerUsd: 1000,
  notes: "",
};

describe("investmentOperationSchema", () => {
  it("accepts an ARS/USD conversion at the entered rate", () => {
    expect(investmentOperationSchema.safeParse(base).success).toBe(true);
  });

  it("accepts position to position conversions valued in USD", () => {
    expect(investmentOperationSchema.safeParse({ ...base, sourceTicker: "BTC", ticker: "USDT", sourceQuantity: 0.01, quantity: 500, totalAmount: 500 }).success).toBe(true);
  });

  it.each([
    [{ type: "buy" }, "type"],
    [{ sourceTicker: "USD" }, "sourceTicker"],
    [{ sourceQuantity: 999 }, "sourceQuantity"],
    [{ totalAmount: 2 }, "totalAmount"],
    [{ currency: "USDT" }, "currency"],
    [{ ticker: "USDT", sourceTicker: "USD", sourceQuantity: 1, quantity: 1, totalAmount: 2 }, "totalAmount"],
  ])("rejects inconsistent conversion %s", (changes, field) => {
    const result = investmentOperationSchema.safeParse({ ...base, ...changes });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues.map((issue) => issue.path[0])).toContain(field);
  });
});
