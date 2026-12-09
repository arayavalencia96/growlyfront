import {
  ArrowLeft,
  CalendarDays,
  Flag,
  Plus,
  TrendingUp,
  WalletCards,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ConfirmModal } from "@/common/components/ConfirmModal";
import { Modal } from "@/common/components/Modal";
import { SensitiveMoney } from "@/common/components/BalancePrivacy";
import { toastService } from "@/common/services/toast.service";
import { GoalMovementForm } from "@/modules/goal-movements/components/GoalMovementForm";
import { CashyContributionsPanel } from "@/modules/integration/CashyContributionsPanel";
import { integrationService } from "@/modules/integration/integration.service";
import type { ContributionConfirmPayload } from "@/modules/integration/contribution.types";
import { GoalMovementsList } from "@/modules/goal-movements/components/GoalMovementsList";
import type {
  IGoalMovement,
  IGoalMovementPayload,
} from "@/modules/goal-movements/interfaces/goal-movements.interface";
import { goalMovementsService } from "@/modules/goal-movements/services/goal-movements.service";
import type { IGoal } from "@/modules/goals/interfaces/goals.interface";
import { GoalDetailSkeleton } from "@/modules/goals/components/GoalsSkeletons";
import {
  GoalDetailContent,
  type GoalDetailSelection,
} from "@/modules/goals/components/GoalDetailContent";
import { goalsService } from "@/modules/goals/services/goals.service";
import { InvestmentOperationForm } from "@/modules/investment-operations/components/InvestmentOperationForm";
import { InvestmentOperationsList } from "@/modules/investment-operations/components/InvestmentOperationsList";
import type {
  IInvestmentOperation,
  IInvestmentOperationPayload,
  InvestmentOperationUpdatePayload,
} from "@/modules/investment-operations/interfaces/investment-operations.interface";
import { investmentOperationsService } from "@/modules/investment-operations/services/investment-operations.service";
import { GoalSummaryPanel } from "@/modules/summaries/components/GoalSummaryPanel";
import type { IGoalSummary } from "@/modules/summaries/interfaces/summaries.interface";
import { summariesService } from "@/modules/summaries/services/summaries.service";
import { useRealizedProfitStore } from "@/modules/summaries/stores/realized-profit.context";
import { getErrorMessage } from "@/utils/error.utils";
import { formatDate } from "@/utils/format.utils";
import { TransferControl } from "@/modules/transfers/TransferControl";
import { TransfersActivity } from "@/modules/transfers/TransfersActivity";

type DetailTab = "movements" | "operations" | "cashy" | "transfers";
type FormMode = "movements" | "operations" | null;
type DeletionTarget =
  | { type: "movement"; item: IGoalMovement }
  | { type: "operation"; item: IInvestmentOperation };

export function GoalDetailPage() {
  const { goalId = "" } = useParams();
  return <GoalDetailScreen key={goalId} goalId={goalId} />;
}

function GoalDetailScreen({ goalId }: { readonly goalId: string }) {
  const [goal, setGoal] = useState<IGoal | null>(null);
  const [summary, setSummary] = useState<IGoalSummary | null>(null);
  const [movements, setMovements] = useState<IGoalMovement[]>([]);
  const [operations, setOperations] = useState<IInvestmentOperation[]>([]);
  const [editingMovement, setEditingMovement] = useState<IGoalMovement | null>(
    null,
  );
  const [editingOperation, setEditingOperation] =
    useState<IInvestmentOperation | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>("operations");
  const [formMode, setFormMode] = useState<FormMode>(null);
  const [detail, setDetail] = useState<GoalDetailSelection | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cashyRevision, setCashyRevision] = useState(0);
  const [transferRevision, setTransferRevision] = useState(0);
  const [trackedCashyId, setTrackedCashyId] = useState("");
  const [deletionTarget, setDeletionTarget] = useState<DeletionTarget | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const [isRealizedProfitDetailsOpen, setIsRealizedProfitDetailsOpen] =
    useState(false);
  const { detailsByGoalId, setDetails } = useRealizedProfitStore();

  useEffect(() => {
    let isActive = true;

    Promise.all([
      goalsService.getById(goalId),
      goalMovementsService.getByGoal(goalId),
      investmentOperationsService.getByGoal(goalId),
      summariesService.getByGoal(goalId),
    ])
      .then(
        ([
          goalResponse,
          movementsResponse,
          operationsResponse,
          summaryResponse,
        ]) => {
          if (!isActive) return;
          setGoal(goalResponse.result);
          setMovements(movementsResponse.result);
          setOperations(operationsResponse.result);
          setSummary(summaryResponse.result);
          setDetails(
            goalId,
            summaryResponse.result.realizedProfitDetails ?? [],
          );
        },
      )
      .catch((requestError: unknown) => {
        if (isActive) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [goalId, setDetails]);

  const refreshSummary = async () => {
    const { result } = await summariesService.getByGoal(goalId);
    setSummary(result);
    setDetails(goalId, result.realizedProfitDetails ?? []);
  };

  const openMovementForm = (movement: IGoalMovement | null = null) => {
    setEditingMovement(movement);
    setFormMode("movements");
  };

  const refreshCashyMovements = async () => {
    const { result } = await goalMovementsService.getByGoal(goalId);
    setMovements(result);
    await refreshSummary();
  };
  const refreshTransfers = async () => {
    setTransferRevision((current) => current + 1);
    await refreshSummary();
  };
  const confirmCashy = async (payload: ContributionConfirmPayload) => {
    const { result } = await integrationService.confirmContribution(payload);
    closeForm();
    setActiveTab("cashy");
    setTrackedCashyId(result.status === "pending" ? result.id : "");
    setCashyRevision((current) => current + 1);
    if (result.status === "confirmed") {
      toastService.success("Aporte de Cashy confirmado", result.message);
      await refreshCashyMovements().catch((failure) =>
        toastService.error(
          "El aporte se confirmó, pero no se pudo actualizar la vista",
          getErrorMessage(failure),
        ),
      );
    } else if (result.status === "pending") {
      toastService.info(
        "Aporte recibido",
        "Estamos procesando el movimiento. Te avisaremos cuando termine.",
      );
    } else {
      toastService.error("El aporte requiere atención", result.message);
    }
    return result;
  };

  const openOperationForm = (operation: IInvestmentOperation | null = null) => {
    setEditingOperation(operation);
    setFormMode("operations");
  };

  const closeForm = () => {
    setFormMode(null);
    setEditingMovement(null);
    setEditingOperation(null);
  };

  const saveMovement = async (payload: IGoalMovementPayload) => {
    setIsSubmitting(true);
    setError("");
    try {
      if (editingMovement) {
        const updatePayload = {
          type: payload.type,
          ...(payload.fundingSource
            ? { fundingSource: payload.fundingSource }
            : {}),
          amount: payload.amount,
          currency: payload.currency,
          movementDate: payload.movementDate,
          exchangeRateArsPerUsd: payload.exchangeRateArsPerUsd,
          platform: payload.platform,
          notes: payload.notes,
        };
        const { result } = await goalMovementsService.update(
          editingMovement.id,
          updatePayload,
        );
        setMovements((current) =>
          current.map((movement) =>
            movement.id === result.id ? result : movement,
          ),
        );
      } else {
        const { result } = await goalMovementsService.create(payload);
        setMovements((current) => [result, ...current]);
      }
      await refreshSummary();
      closeForm();
      toastService.success(
        editingMovement
          ? "Movimiento actualizado correctamente"
          : "Movimiento registrado correctamente",
      );
    } catch (requestError: unknown) {
      toastService.error(
        editingMovement
          ? "No pudimos actualizar el movimiento"
          : "No pudimos registrar el movimiento",
        getErrorMessage(requestError),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const saveOperation = async (payload: IInvestmentOperationPayload) => {
    setIsSubmitting(true);
    setError("");
    try {
      if (editingOperation) {
        const updatePayload: InvestmentOperationUpdatePayload = {
          platform: payload.platform,
          ticker: payload.ticker,
          type: payload.type,
          operationDate: payload.operationDate,
          quantity: payload.quantity,
          unitPrice: payload.unitPrice,
          totalAmount: payload.totalAmount,
          currency: payload.currency,
          exchangeRateArsPerUsd: payload.exchangeRateArsPerUsd,
          notes: payload.notes,
          sourceTicker: payload.sourceTicker,
          sourceQuantity: payload.sourceQuantity,
        };
        const { result } = await investmentOperationsService.update(
          editingOperation.id,
          updatePayload,
        );
        setOperations((current) =>
          current.map((operation) =>
            operation.id === result.id ? result : operation,
          ),
        );
      } else {
        const { result } = await investmentOperationsService.create(payload);
        setOperations((current) => [result, ...current]);
      }
      await refreshSummary();
      closeForm();
      toastService.success(
        editingOperation
          ? "Operación actualizada correctamente"
          : "Operación registrada correctamente",
      );
    } catch (requestError: unknown) {
      toastService.error(
        editingOperation
          ? "No pudimos actualizar la operación"
          : "No pudimos registrar la operación",
        getErrorMessage(requestError),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteMovement = (movement: IGoalMovement) =>
    setDeletionTarget({ type: "movement", item: movement });

  const deleteOperation = (operation: IInvestmentOperation) =>
    setDeletionTarget({ type: "operation", item: operation });

  const confirmDeletion = async () => {
    if (!deletionTarget) return;
    setIsDeleting(true);
    try {
      if (deletionTarget.type === "movement") {
        await goalMovementsService.remove(deletionTarget.item.id);
        setMovements((current) =>
          current.filter(({ id }) => id !== deletionTarget.item.id),
        );
      } else {
        await investmentOperationsService.remove(deletionTarget.item.id);
        setOperations((current) =>
          current.filter(({ id }) => id !== deletionTarget.item.id),
        );
      }
      await refreshSummary();
      toastService.success(
        deletionTarget.type === "movement"
          ? "Movimiento eliminado correctamente"
          : "Operación eliminada correctamente",
      );
      setDeletionTarget(null);
    } catch (requestError: unknown) {
      toastService.error(
        deletionTarget.type === "movement"
          ? "No pudimos eliminar el movimiento"
          : "No pudimos eliminar la operación",
        getErrorMessage(requestError),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <GoalDetailSkeleton />;
  }

  if (!goal || !summary) {
    return (
      <div className="mx-auto max-w-3xl rounded-4xl bg-surface p-10 text-center">
        <h1 className="font-display text-4xl text-primary">
          No encontramos el objetivo
        </h1>
        <p className="mt-3 text-sm text-body/50">{error}</p>
        <Link
          to="/objectives"
          className="mt-6 inline-block font-bold text-primary"
        >
          Volver
        </Link>
      </div>
    );
  }

  const realizedProfitDetails =
    detailsByGoalId[goalId] ?? summary.realizedProfitDetails ?? [];

  return (
    <section className="mx-auto max-w-7xl">
      <Link
        to="/objectives"
        className="inline-flex items-center gap-2 text-sm font-bold text-secondary hover:text-primary"
      >
        <ArrowLeft size={17} />
        Volver
      </Link>

      <div className="mt-6 overflow-hidden rounded-4xl bg-brand text-white shadow-[0_24px_70px_rgba(20,54,44,0.18)]">
        <div className="relative p-7 sm:p-10">
          <div className="absolute -top-20 -right-14 size-64 rounded-full border-45 border-accent/8" />
          <div className="relative flex flex-col justify-between gap-8 xl:flex-row xl:items-end">
            <div>
              <p className="text-xs font-bold tracking-[0.2em] text-accent-text uppercase">
                {goal.type === "long_term"
                  ? "Objetivo de largo plazo"
                  : "Objetivo de corto plazo"}
              </p>
              <h1 className="mt-3 font-display text-5xl leading-none sm:text-6xl">
                {goal.name}
              </h1>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/55">
                <span className="inline-flex items-center gap-2">
                  <Flag size={15} />
                  Meta{" "}
                  <SensitiveMoney
                    amount={goal.targetAmount}
                    currency={goal.currency}
                  />
                </span>
                <span className="inline-flex items-center gap-2">
                  <CalendarDays size={15} />
                  {goal.endDate ? formatDate(goal.endDate) : "Sin fecha límite"}
                </span>
              </div>
            </div>
            <div className="grid w-full items-start gap-3 sm:grid-cols-3 xl:max-w-xl">
              <TransferControl
                key={goal.id}
                goal={goal}
                onChanged={refreshTransfers}
              />
              <button
                type="button"
                onClick={() => openMovementForm()}
                className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/8 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/15"
              >
                <Plus size={18} />
                Aporte / extracción
              </button>
              <button
                type="button"
                onClick={() => openOperationForm()}
                className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 text-sm font-bold text-primary transition hover:brightness-95"
              >
                <TrendingUp size={18} />
                Conversión
              </button>
            </div>
          </div>
        </div>
      </div>

      {error ? (
        <div className="mt-6 rounded-2xl border border-ember/20 bg-ember/8 px-5 py-4 text-sm font-semibold text-ember">
          {error}
        </div>
      ) : null}

      <div className="mt-6">
        <GoalSummaryPanel
          summary={summary}
          onCashBalanceClick={() => setDetail({ type: "cash", summary })}
          onRealizedProfitClick={() => setIsRealizedProfitDetailsOpen(true)}
        />
      </div>

      <div className="mt-8 rounded-4xl border border-outline/8 bg-surface-soft p-5 sm:p-7">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-accent text-primary">
              {activeTab === "operations" ? (
                <TrendingUp size={19} />
              ) : (
                <WalletCards size={19} />
              )}
            </span>
            <div>
              <h2 className="font-display text-3xl text-primary">Actividad</h2>
              <p className="text-xs text-body/45">
                {movements.length} movimientos · {operations.length} operaciones
              </p>
            </div>
          </div>
          <div className="flex rounded-2xl bg-page p-1">
            <button
              type="button"
              onClick={() => setActiveTab("operations")}
              className={
                "rounded-xl px-4 py-2 text-xs font-bold transition " +
                (activeTab === "operations"
                  ? "bg-surface text-primary shadow-sm"
                  : "text-secondary")
              }
            >
              Inversiones
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("movements")}
              className={
                "rounded-xl px-4 py-2 text-xs font-bold transition " +
                (activeTab === "movements"
                  ? "bg-surface text-primary shadow-sm"
                  : "text-secondary")
              }
            >
              Caja
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("cashy")}
              aria-pressed={activeTab === "cashy"}
              className={
                "rounded-xl px-4 py-2 text-xs font-bold transition " +
                (activeTab === "cashy"
                  ? "bg-surface text-primary shadow-sm"
                  : "text-secondary")
              }
            >
              Cashy
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("transfers")}
              aria-pressed={activeTab === "transfers"}
              className={
                "rounded-xl px-4 py-2 text-xs font-bold transition " +
                (activeTab === "transfers"
                  ? "bg-surface text-primary shadow-sm"
                  : "text-secondary")
              }
            >
              Transferencias
            </button>
          </div>
        </div>

        {activeTab === "operations" ? (
          <InvestmentOperationsList
            operations={operations}
            onView={(operation) => setDetail({ type: "operation", operation })}
            onEdit={openOperationForm}
            onDelete={deleteOperation}
          />
        ) : activeTab === "movements" ? (
          <GoalMovementsList
            movements={movements}
            onView={(movement) => setDetail({ type: "movement", movement })}
            onEdit={openMovementForm}
            onDelete={deleteMovement}
          />
        ) : null}
        {activeTab === "transfers" ? (
          <TransfersActivity
            key={goalId}
            goalId={goalId}
            revision={transferRevision}
            onChanged={refreshTransfers}
          />
        ) : null}
        <div hidden={activeTab !== "cashy"}>
          <CashyContributionsPanel
            key={goalId + ":" + cashyRevision}
            goalId={goalId}
            trackedId={trackedCashyId}
            onChanged={refreshCashyMovements}
          />
        </div>
      </div>

      {detail ? (
        <Modal
          eyebrow={
            detail.type === "cash"
              ? "Caja del objetivo"
              : detail.type === "movement"
                ? "Detalle de caja"
                : "Detalle de inversión"
          }
          title={
            detail.type === "cash"
              ? "Efectivo disponible"
              : detail.type === "movement"
                ? detail.movement.type === "contribution"
                  ? "Aporte"
                  : "Extracción"
                : detail.operation.type === "conversion"
                  ? detail.operation.sourceTicker + " \u2192 " + detail.operation.ticker
                  : `${detail.operation.type === "buy" ? "Compra" : "Venta"} de ${detail.operation.ticker}`
          }
          onClose={() => setDetail(null)}
        >
          <GoalDetailContent detail={detail} />
        </Modal>
      ) : null}

      {isRealizedProfitDetailsOpen ? (
        <Modal
          eyebrow="Resultado de conversiones"
          title="Ganancias y pérdidas realizadas"
          onClose={() => setIsRealizedProfitDetailsOpen(false)}
        >
          <p className="text-sm leading-6 text-secondary">
            Cada resultado compara el valor recibido con el costo de la inversión
            entregada. Incluye intercambios entre dos inversiones.
          </p>
          {realizedProfitDetails.length ? (
            <div className="mt-5 space-y-3">
              {realizedProfitDetails.map((item) => {
                const resultAmount =
                  item.profitOrLoss.usd || item.profitOrLoss.ars;
                const hasProfit = resultAmount >= 0;
                return (
                  <article
                    key={item.operationId}
                    className="rounded-2xl border border-outline/8 bg-surface p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-display text-2xl text-primary">
                          {item.ticker}{item.destinationTicker ? " → " + item.destinationTicker : ""}
                        </p>
                        <p className="mt-1 text-xs font-bold tracking-[0.1em] text-secondary uppercase">
                          {item.platform} · {formatDate(item.operationDate)}
                        </p>
                      </div>
                      <p className="text-sm font-bold text-primary">
                        {item.quantity} unidades
                      </p>
                    </div>
                    <div className="mt-4 grid gap-3 border-t border-outline/8 pt-4 sm:grid-cols-3">
                      <div>
                        <p className="text-[10px] font-bold tracking-[0.1em] text-body/45 uppercase">
                          Costo asignado
                        </p>
                        <p className="mt-1 text-sm font-bold text-primary">
                          <SensitiveMoney
                            amount={item.costBasis.usd}
                            currency="USD"
                          />
                        </p>
                        <p className="text-xs text-secondary">
                          <SensitiveMoney
                            amount={item.costBasis.ars}
                            currency="ARS"
                          />
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold tracking-[0.1em] text-body/45 uppercase">
                          Neto obtenido
                        </p>
                        <p className="mt-1 text-sm font-bold text-primary">
                          <SensitiveMoney
                            amount={item.proceeds.usd}
                            currency="USD"
                          />
                        </p>
                        <p className="text-xs text-secondary">
                          <SensitiveMoney
                            amount={item.proceeds.ars}
                            currency="ARS"
                          />
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold tracking-[0.1em] text-body/45 uppercase">
                          {hasProfit ? "Ganancia" : "Pérdida"}
                        </p>
                        <p
                          className={
                            "mt-1 text-sm font-bold " +
                            (hasProfit ? "text-emerald-700" : "text-ember")
                          }
                        >
                          <SensitiveMoney
                            amount={item.profitOrLoss.usd}
                            currency="USD"
                          />
                        </p>
                        <p
                          className={
                            hasProfit
                              ? "text-xs text-emerald-700"
                              : "text-xs text-ember"
                          }
                        >
                          <SensitiveMoney
                            amount={item.profitOrLoss.ars}
                            currency="ARS"
                          />
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-outline/15 py-10 text-center text-sm text-body/45">
              Todavía no registraste ventas.
            </div>
          )}
        </Modal>
      ) : null}

      {formMode === "movements" ? (
        <Modal
          eyebrow={editingMovement ? "Editar registro" : "Caja del objetivo"}
          title={editingMovement ? "Modificar movimiento" : "Nuevo movimiento"}
          onClose={closeForm}
        >
          <GoalMovementForm
            goalId={goal.id}
            defaultCurrency={goal.currency}
            cashBalances={summary.cashBalances}
            movement={editingMovement || undefined}
            isSubmitting={isSubmitting}
            onSubmit={saveMovement}
            onConfirmCashy={confirmCashy}
            onCancel={closeForm}
          />
        </Modal>
      ) : null}

      {formMode === "operations" ? (
        <Modal
          size="lg"
          eyebrow={editingOperation ? "Editar inversión" : "Libro de inversión"}
          title={editingOperation ? "Modificar operación" : "Nueva operación"}
          onClose={closeForm}
        >
          <InvestmentOperationForm
            currentSummary={summary}
            goalId={goal.id}
            defaultCurrency={goal.currency}
            openingPositions={goal.openingPositions}
            operations={operations}
            operation={editingOperation || undefined}
            isSubmitting={isSubmitting}
            onSubmit={saveOperation}
            onCancel={closeForm}
          />
        </Modal>
      ) : null}

      {deletionTarget ? (
        <ConfirmModal
          eyebrow={
            deletionTarget.type === "movement"
              ? "Eliminar movimiento"
              : "Eliminar operación"
          }
          title={
            deletionTarget.type === "movement"
              ? "¿Eliminar este movimiento?"
              : "¿Eliminar esta operación?"
          }
          description="Esta acción modificará los saldos y el resumen del objetivo. No se puede deshacer."
          confirmLabel={
            deletionTarget.type === "movement"
              ? "Eliminar movimiento"
              : "Eliminar operación"
          }
          variant="danger"
          isLoading={isDeleting}
          onConfirm={confirmDeletion}
          onClose={() => {
            if (!isDeleting) setDeletionTarget(null);
          }}
        />
      ) : null}
    </section>
  );
}
