import { currentRecordDay } from "@/utils/format.utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { FormFieldLabel } from "@/common/components/FormFieldLabel";
import { useMepExchangeRate } from "@/common/hooks/useMepExchangeRate";
import type {
  IInvestmentOperationFormProps,
  IInvestmentOperationFormValues,
  InvestmentPlatform,
} from "@/modules/investment-operations/interfaces/investment-operations.interface";
import {
  CUSTOM_INVESTMENT_PLATFORM,
  INVESTMENT_PLATFORM_LABELS,
  INVESTMENT_PLATFORMS,
} from "@/modules/investment-operations/interfaces/investment-operations.interface";
import { investmentOperationSchema } from "@/modules/investment-operations/validations/investment-operations.validation";
import { formatDateTime, toDateInput } from "@/utils/format.utils";

function isKnownPlatform(value: string): value is InvestmentPlatform {
  return INVESTMENT_PLATFORMS.includes(value as InvestmentPlatform);
}

export function InvestmentOperationForm({
  goalId,
  defaultCurrency,
  operation,
  isSubmitting,
  onSubmit,
  onCancel,
}: Readonly<IInvestmentOperationFormProps>) {
  const savedPlatform = operation?.platform.toUpperCase() || "";
  const isSavedPlatformKnown = isKnownPlatform(savedPlatform);
  const {
    register,
    handleSubmit,
    control,
    getFieldState,
    setValue,
    formState: { errors },
  } = useForm<IInvestmentOperationFormValues>({
    resolver: zodResolver(investmentOperationSchema),
    defaultValues: {
      platformOption: isSavedPlatformKnown
        ? savedPlatform
        : operation
          ? CUSTOM_INVESTMENT_PLATFORM
          : "IOL",
      customPlatform:
        operation && !isSavedPlatformKnown ? operation.platform : "",
      ticker: operation?.ticker || "",
      type: "conversion",
      operationDate: operation
        ? toDateInput(operation.operationDate)
        : currentRecordDay(),
      quantity: operation?.quantity || 0,
      totalAmount: operation?.totalAmount || 0,
      currency:
        operation?.currency === "USDT"
          ? "USD"
          : operation?.currency ||
            (defaultCurrency === "USDT" ? "USD" : defaultCurrency),
      exchangeRateArsPerUsd: operation?.exchangeRateArsPerUsd || 0,
      notes: operation?.notes || "",
      sourceTicker: operation?.sourceTicker || "",
      sourceQuantity: operation?.sourceQuantity || 0,
    },
  });
  const {
    quote,
    isLoading: isRateLoading,
    hasError: hasRateError,
  } = useMepExchangeRate(!operation);
  const sourceTicker = useWatch({ control, name: "sourceTicker" });
  const sourceQuantity = useWatch({ control, name: "sourceQuantity" });
  const platformOption = useWatch({ control, name: "platformOption" });
  const ticker = useWatch({ control, name: "ticker" });
  const quantity = useWatch({ control, name: "quantity" });
  const hasCashSide = [ticker, sourceTicker].some((value) =>
    ["ARS", "USD"].includes(value.trim().toUpperCase()),
  );
  useEffect(() => {
    if (!quote || getFieldState("exchangeRateArsPerUsd").isDirty) return;

    setValue("exchangeRateArsPerUsd", quote.venta, { shouldValidate: true });
  }, [getFieldState, quote, setValue]);

  useEffect(() => {
    const destinationCurrency = ticker.trim().toUpperCase();
    const originCurrency = sourceTicker.trim().toUpperCase();
    if (destinationCurrency === "ARS" || destinationCurrency === "USD") {
      setValue("currency", destinationCurrency, { shouldValidate: true });
      setValue("totalAmount", quantity || 0, { shouldValidate: true });
    } else if (originCurrency === "ARS" || originCurrency === "USD") {
      setValue("currency", originCurrency, { shouldValidate: true });
      setValue("totalAmount", sourceQuantity || 0, { shouldValidate: true });
    }
  }, [quantity, setValue, sourceQuantity, sourceTicker, ticker]);

  const submit = handleSubmit(
    async ({ platformOption: selectedPlatform, customPlatform, ...values }) => {
      await onSubmit({
        goalId,
        ...values,
        platform:
          selectedPlatform === CUSTOM_INVESTMENT_PLATFORM
            ? customPlatform.trim()
            : selectedPlatform,
        ticker: values.ticker.trim().toUpperCase(),
        operationDate:
          operation &&
          values.operationDate === toDateInput(operation.operationDate)
            ? operation.operationDate
            : values.operationDate,
        exchangeRateArsPerUsd: values.exchangeRateArsPerUsd || null,
        notes: values.notes || null,
        sourceTicker: values.sourceTicker.trim().toUpperCase(),
        sourceQuantity: values.sourceQuantity,
      });
    },
  );

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <span className="app-label">Operación</span>
          <input type="hidden" {...register("type")} />
          <p className="app-field">{"Conversi\u00f3n"}</p>
        </div>
        <div>
          <label className="app-label" htmlFor="operation-date">
            Fecha
          </label>
          <input
            id="operation-date"
            type="date"
            className="app-field"
            {...register("operationDate")}
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="app-label" htmlFor="operation-source-ticker">Moneda o activo de origen</label>
            <input id="operation-source-ticker" className="app-field uppercase" placeholder="USDT" {...register("sourceTicker", { setValueAs: (value: string) => value.toUpperCase() })} />
            {errors.sourceTicker ? <p className="mt-1.5 text-xs text-ember">{errors.sourceTicker.message}</p> : null}
          </div>
          <div>
            <label className="app-label" htmlFor="operation-source-quantity">Cantidad de origen</label>
            <input id="operation-source-quantity" type="number" min="0" step="0.00000001" className="app-field" {...register("sourceQuantity", { valueAsNumber: true })} />
            {errors.sourceQuantity ? <p className="mt-1.5 text-xs text-ember">{errors.sourceQuantity.message}</p> : null}
          </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="app-label" htmlFor="operation-platform">
            Plataforma
          </label>
          <select
            id="operation-platform"
            className="app-field"
            {...register("platformOption")}
          >
            {INVESTMENT_PLATFORMS.map((platform) => (
              <option key={platform} value={platform}>
                {INVESTMENT_PLATFORM_LABELS[platform]}
              </option>
            ))}
            <option value={CUSTOM_INVESTMENT_PLATFORM}>
              {INVESTMENT_PLATFORM_LABELS[CUSTOM_INVESTMENT_PLATFORM]}
            </option>
          </select>
          {errors.platformOption ? (
            <p className="mt-1.5 text-xs text-ember">
              {errors.platformOption.message}
            </p>
          ) : null}
          {platformOption === CUSTOM_INVESTMENT_PLATFORM ? (
            <div className="mt-3">
              <label className="app-label" htmlFor="operation-custom-platform">
                Nombre de la plataforma
              </label>
              <input
                id="operation-custom-platform"
                className="app-field"
                placeholder="Ingresa la plataforma"
                {...register("customPlatform")}
              />
              {errors.customPlatform ? (
                <p className="mt-1.5 text-xs text-ember">
                  {errors.customPlatform.message}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
        <div>
          <label className="app-label" htmlFor="operation-ticker">
            Moneda o activo recibido
          </label>
          <input
            id="operation-ticker"
            className="app-field uppercase"
            placeholder="AAPL, SPY, MELI"
            {...register("ticker", {
              setValueAs: (value: string) => value.toUpperCase(),
            })}
            onInput={(event) => {
              event.currentTarget.value =
                event.currentTarget.value.toUpperCase();
            }}
          />
          {errors.ticker ? (
            <p className="mt-1.5 text-xs text-ember">{errors.ticker.message}</p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <FormFieldLabel
            htmlFor="operation-quantity"
            label="Cantidad recibida"
            help="Cantidad recibida de la moneda o activo de destino."
          />
          <input
            id="operation-quantity"
            type="number"
            min="0"
            step="0.00000001"
            className="app-field"
            {...register("quantity", { valueAsNumber: true })}
          />
          {errors.quantity ? (
            <p className="mt-1.5 text-xs text-ember">
              {errors.quantity.message}
            </p>
          ) : null}
        </div>

      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <FormFieldLabel
            htmlFor="operation-total-amount"
            label={"Valor de la conversi\u00f3n"}
            help="Valor de lo recibido. Si interviene ARS o USD, se completa con esa cantidad."
          />
          <input
            id="operation-total-amount"
            type="number"
            min="0"
            step="0.00000001"
            className="app-field"
            readOnly={hasCashSide}
            {...register("totalAmount", { valueAsNumber: true })}
          />
          {errors.totalAmount ? (
            <p className="mt-1.5 text-xs text-ember">
              {errors.totalAmount.message}
            </p>
          ) : null}
        </div>
        <div>
          <label className="app-label" htmlFor="operation-currency">
            {"Moneda de valuaci\u00f3n"}
          </label>
          <select
            id="operation-currency"
            className="app-field"
            {...register("currency")}
          >
            <option value="USD">USD</option>
            <option value="ARS">ARS</option>
          </select>
        </div>
        <div>
          <FormFieldLabel
            htmlFor="operation-rate"
            label="Dólar MEP / CCL"
            help="Cotización de venta utilizada para convertir esta operación entre ARS y USD. Se sugiere automáticamente y puedes modificarla."
          />
          <input
            id="operation-rate"
            type="number"
            min="0"
            step="0.00000001"
            className="app-field"
            placeholder="ARS por USD"
            {...register("exchangeRateArsPerUsd", { valueAsNumber: true })}
          />
          {errors.exchangeRateArsPerUsd ? (
            <p className="mt-1.5 text-xs text-ember">{errors.exchangeRateArsPerUsd.message}</p>
          ) : null}
          {!operation ? (
            <p aria-live="polite" className="mt-1.5 text-xs text-body/45">
              {isRateLoading
                ? "Obteniendo cotización de venta..."
                : hasRateError
                  ? "No pudimos obtenerla. Puedes ingresarla manualmente."
                  : quote
                    ? "Actualizada el " +
                      formatDateTime(quote.fechaActualizacion)
                    : null}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label className="app-label" htmlFor="operation-notes">
          Notas
        </label>
        <textarea
          id="operation-notes"
          rows={3}
          className="app-field resize-none"
          placeholder="Tesis, estrategia o detalle de la operación..."
          {...register("notes")}
        />
      </div>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-2xl border border-outline/12 bg-surface px-5 py-3 text-sm font-bold text-primary"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-2xl bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-hover disabled:opacity-50"
        >
          {isSubmitting
            ? "Guardando..."
            : operation
              ? "Guardar cambios"
              : "Registrar operación"}
        </button>
      </div>
    </form>
  );
}
