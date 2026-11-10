import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { createOrder } from "../api/ordersApi";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Field, inputClass } from "../components/common/FormField";
import { formatInr } from "../utils/money";
import { estimateOrderCosts } from "../utils/orderEstimates";
import { getErrorMessage } from "../utils/errors";

const schema = z.object({
  deliveryLocation: z.string().min(3, "Where should this be delivered?"),
  items: z
      .array(
          z.object({
            productName: z.string().min(1, "Item name is required"),
            quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
            expectedPrice: z.coerce.number().positive("Expected unit price must be greater than 0"),
          }),
      )
      .min(1, "Add at least one item"),
});

type FormValues = z.infer<typeof schema>;

export function CreateRequestPage() {
  const navigate = useNavigate();
  const {
    control,
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      deliveryLocation: "",
      items: [{ productName: "", quantity: 1, expectedPrice: 0 }],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const items = watch("items");
  const estimate = estimateOrderCosts(items ?? []);

  return (
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <section>
          <h1 className="font-display text-4xl">New campus request</h1>
          <p className="mt-2 text-sm text-slate-500">
            These numbers are estimates. The Spring Boot service calculates escrow and commission when the request is
            created.
          </p>
          <form
              className="mt-6 space-y-5"
              onSubmit={handleSubmit(async (values) => {
                try {
                  const order = await createOrder(values);
                  navigate(`/app/orders/${order.id}?view=consumer`);
                } catch (error) {
                  setError("root", { message: getErrorMessage(error, "Could not create the request.") });
                }
              })}
          >
            {errors.root?.message ? <ErrorBanner message={errors.root.message} /> : null}
            <Field label="Delivery location" error={errors.deliveryLocation?.message}>
              <input {...register("deliveryLocation")} placeholder="Hostel B, room 214" className={inputClass} />
            </Field>
            <div className="space-y-4">
              {fields.map((field, index) => (
                  <div key={field.id} className="rounded-3xl border border-stone-200 bg-white p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold">Item {index + 1}</p>
                      {fields.length > 1 ? (
                          <button type="button" onClick={() => remove(index)} className="text-red-700" aria-label="Remove item">
                            <Trash2 className="h-4 w-4" />
                          </button>
                      ) : null}
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <input {...register(`items.${index}.productName`)} placeholder="Product" className={inputClass} />
                      <input type="number" min={1} {...register(`items.${index}.quantity`)} className={inputClass} />
                      <input
                          type="number"
                          min={0}
                          step="0.01"
                          {...register(`items.${index}.expectedPrice`)}
                          placeholder="Expected unit price"
                          className={inputClass}
                      />
                    </div>
                    {errors.items?.[index]?.productName?.message ||
                    errors.items?.[index]?.quantity?.message ||
                    errors.items?.[index]?.expectedPrice?.message ? (
                        <p className="mt-2 text-xs text-red-700">
                          {errors.items?.[index]?.productName?.message ||
                              errors.items?.[index]?.quantity?.message ||
                              errors.items?.[index]?.expectedPrice?.message}
                        </p>
                    ) : null}
                  </div>
              ))}
              <button
                  type="button"
                  onClick={() => append({ productName: "", quantity: 1, expectedPrice: 0 })}
                  className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold"
              >
                <Plus className="h-4 w-4" /> Add item
              </button>
            </div>
            <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full bg-indigo-600 px-5 py-3 font-semibold text-white disabled:opacity-60"
            >
              {isSubmitting ? "Locking escrow…" : "Create request"}
            </button>
          </form>
        </section>
        <aside className="h-fit rounded-3xl bg-slate-900 p-6 text-white">
          <h2 className="font-display text-2xl">Estimate</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <Row label="Expected total" value={formatInr(estimate.expectedTotal)} />
            <Row label="Escrow (50%)" value={formatInr(estimate.escrow)} />
            <Row label="Platform commission" value={formatInr(estimate.commission)} />
            <Row label="Wallet required now" value={formatInr(estimate.requiredBalance)} />
          </dl>
          <p className="mt-5 text-xs leading-5 text-stone-300">
            If the wallet cannot cover escrow plus commission, the backend returns an insufficient-balance error. Top up
            first — that endpoint credits the balance directly and is not a payment gateway.
          </p>
        </aside>
      </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
      <div className="flex items-center justify-between gap-4">
        <dt className="text-stone-300">{label}</dt>
        <dd className="font-semibold">{value}</dd>
      </div>
  );
}
