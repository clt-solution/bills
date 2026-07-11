import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard-shell";
import { recordInvoicePayment, recordTopup, enrollCustomer } from "./actions";

export default async function AgentPage() {
  const session = await auth();

  const [customers, plans] = await Promise.all([
    prisma.user.findMany({
      where: { role: "CUSTOMER" },
      include: {
        subscriptions: {
          include: { plan: true, invoices: { orderBy: { dueDate: "desc" } } },
        },
        wallet: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.plan.findMany({ where: { isActive: true } }),
  ]);

  return (
    <DashboardShell role="AGENT" userName={session?.user?.name ?? "Agent"}>
      <div className="space-y-6">
        {customers.map((customer) => (
          <div
            key={customer.id}
            className="bg-white border border-slate-200 rounded-xl p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="font-medium text-slate-900">{customer.name}</p>
                <p className="text-sm text-slate-500">{customer.email}</p>
              </div>
              {customer.subscriptions.length === 0 && (
                <form action={enrollCustomer} className="flex gap-2">
                  <input type="hidden" name="customerId" value={customer.id} />
                  <select
                    name="planId"
                    className="text-sm border border-slate-300 rounded-md px-2 py-1.5"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <button className="text-sm bg-slate-900 text-white px-3 py-1.5 rounded-md hover:bg-slate-800">
                    Enroll
                  </button>
                </form>
              )}
            </div>

            {customer.wallet && (
              <div className="mb-4 flex items-center justify-between bg-slate-50 rounded-md p-3">
                <p className="text-sm text-slate-600">
                  Wallet balance:{" "}
                  <span className="font-semibold text-slate-900">
                    ₱{customer.wallet.balance.toString()}
                  </span>
                </p>
                <form action={recordTopup} className="flex gap-2">
                  <input type="hidden" name="walletId" value={customer.wallet.id} />
                  <input
                    name="amount"
                    type="number"
                    step="0.01"
                    placeholder="Amount"
                    required
                    className="text-sm border border-slate-300 rounded-md px-2 py-1.5 w-24"
                  />
                  <select
                    name="method"
                    className="text-sm border border-slate-300 rounded-md px-2 py-1.5"
                  >
                    <option value="CASH">Cash</option>
                    <option value="GCASH">GCash</option>
                    <option value="BANK_TRANSFER">Bank transfer</option>
                    <option value="OTHER">Other</option>
                  </select>
                  <button className="text-sm bg-slate-900 text-white px-3 py-1.5 rounded-md hover:bg-slate-800">
                    Record top-up
                  </button>
                </form>
              </div>
            )}

            {customer.subscriptions.map((sub) => (
              <div key={sub.id} className="border-t border-slate-100 pt-3 mt-3">
                <p className="text-sm text-slate-600 mb-2">
                  Plan: <span className="font-medium">{sub.plan.name}</span>{" "}
                  ({sub.plan.billingType.toLowerCase()})
                </p>
                {sub.invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between text-sm py-2 border-b border-slate-50 last:border-0"
                  >
                    <div>
                      <span className="font-medium text-slate-900">
                        ₱{inv.amount.toString()}
                      </span>{" "}
                      <span className="text-slate-400">
                        due {inv.dueDate.toDateString()}
                      </span>{" "}
                      <span
                        className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                          inv.status === "PAID"
                            ? "bg-green-100 text-green-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {inv.status}
                      </span>
                    </div>
                    {inv.status !== "PAID" && (
                      <form action={recordInvoicePayment} className="flex gap-2">
                        <input type="hidden" name="invoiceId" value={inv.id} />
                        <input
                          name="amount"
                          type="number"
                          step="0.01"
                          defaultValue={inv.amount.toString()}
                          className="text-sm border border-slate-300 rounded-md px-2 py-1 w-24"
                        />
                        <select
                          name="method"
                          className="text-sm border border-slate-300 rounded-md px-2 py-1"
                        >
                          <option value="CASH">Cash</option>
                          <option value="GCASH">GCash</option>
                          <option value="BANK_TRANSFER">Bank transfer</option>
                          <option value="OTHER">Other</option>
                        </select>
                        <button className="text-sm bg-slate-900 text-white px-3 py-1 rounded-md hover:bg-slate-800">
                          Record payment
                        </button>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}
        {customers.length === 0 && (
          <p className="text-sm text-slate-400">
            No customers yet — add one from the Admin dashboard.
          </p>
        )}
      </div>
    </DashboardShell>
  );
}
