import { z } from "zod";
import { GOAL_CURRENCIES } from "@/modules/goals/interfaces/goals.interface";
import {
  CUSTOM_INVESTMENT_PLATFORM,
  INVESTMENT_OPERATION_TYPES,
  INVESTMENT_PLATFORM_SELECTIONS,
} from "@/modules/investment-operations/interfaces/investment-operations.interface";

export const investmentOperationSchema = z
  .object({
    platformOption: z.enum(INVESTMENT_PLATFORM_SELECTIONS),
    customPlatform: z.string().trim().max(120),
    ticker: z.string().trim().min(1, "Ingresá el destino").max(30),
    sourceTicker: z.string().trim().max(30),
    sourceQuantity: z.number(),
    type: z.enum(INVESTMENT_OPERATION_TYPES),
    operationDate: z.string().min(1, "Seleccioná una fecha"),
    quantity: z.number().positive("La cantidad recibida debe ser mayor a cero"),
    totalAmount: z.number().positive("El valor debe ser mayor a cero"),
    currency: z.enum(GOAL_CURRENCIES),
    exchangeRateArsPerUsd: z.number().min(0),
    notes: z.string().trim().max(500),
  })
  .superRefine((values, context) => {
    const {
      platformOption, customPlatform, ticker, sourceTicker, sourceQuantity,
      quantity, totalAmount, currency, exchangeRateArsPerUsd, type,
    } = values;
    const issue = (path: string, message: string) =>
      context.addIssue({ code: "custom", path: [path], message });

    if (type !== "conversion") issue("type", "Registrá una conversión");
    if (platformOption === CUSTOM_INVESTMENT_PLATFORM && customPlatform.length < 2)
      issue("customPlatform", "Ingresá el nombre de la plataforma");
    if (!sourceTicker) issue("sourceTicker", "Ingresá la moneda o activo de origen");
    if (sourceTicker.toUpperCase() === ticker.toUpperCase())
      issue("sourceTicker", "El origen y el destino deben ser distintos");
    if (!sourceQuantity || sourceQuantity <= 0)
      issue("sourceQuantity", "Ingresá la cantidad de origen");
    if (currency === "USDT") issue("currency", "Valuá la operación en ARS o USD");
    if (!exchangeRateArsPerUsd)
      issue("exchangeRateArsPerUsd", "Ingresá una cotización ARS por USD");

    const destination = ticker.toUpperCase();
    const source = sourceTicker.toUpperCase();
    const destinationIsCash = destination === "ARS" || destination === "USD";
    const sourceIsCash = source === "ARS" || source === "USD";
    if (destinationIsCash && sourceIsCash && exchangeRateArsPerUsd > 0) {
      const arsQuantity = source === "ARS" ? sourceQuantity : quantity;
      const usdQuantity = source === "USD" ? sourceQuantity : quantity;
      const rateRoundingTolerance = Math.abs(usdQuantity * 0.005) + 0.01;
      if (Math.abs(arsQuantity - usdQuantity * exchangeRateArsPerUsd) > rateRoundingTolerance)
        issue("sourceQuantity", "Los montos ARS y USD no coinciden con la cotizaci\u00f3n");
    }
    const cashTicker = destinationIsCash ? destination : sourceIsCash ? source : null;
    const cashQuantity = destinationIsCash ? quantity : sourceQuantity;
    if (cashTicker && (currency !== cashTicker || Math.abs(totalAmount - cashQuantity) > 0.00000001))
      issue("totalAmount", "El valor debe coincidir con la cantidad en ARS o USD");
  });
