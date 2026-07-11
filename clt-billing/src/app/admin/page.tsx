import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard-shell";
import { createPlan, createStaffUser, togglePlanActive } from "./actions";

export default async function AdminPage() {
  const session = await auth();
  const [plans, userCounts, invoiceStats] = await Promise.all([
    prisma.plan.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.user.groupBy({ by: ["role"], _count: true }),
    prisma.invoice.groupBy({ by: ["status"], _count: true }),
  ]);

  const countFor = (role: string) =>
    userCounts.find((u) => u.role === role)?._count ?? 0;
  const invoiceCountFor = (status: string) =>
    invoiceStats.find((i) => i.status === status)?._count ?? 0;

  return (
    <DashboardShell role="ADMIN" userName={session?.user?.name ?? "Admin"}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Customers" value={countFor("CUSTOMER")} />
        <StatCard label="Agents" value={countFor("AGENT")} />
        <StatCard label="Unpaid invoices" value={invoiceCountFor("UNPAID")} />
        <StatCard label="Overdue invoices" value={invoiceCountFor("OVERDUE")} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            Plans
          </h2>
          <ul className="space-y-2 mb-6">
            {plans.map((plan) => (
              <li
                key={plan.id}
                className="flex items-center justify-between text-sm border border-slate-100 rounded-md px-3 py-2"
              >
                <div>
                  <p className="font-medium text-slate-900">
                    {plan.name}{" "}
                    <span className="text-slate-400 font-normal">
                      ({plan.billingType.toLowerCase()})
                    </span>
                  </p>
                  <p className="text-slate-500">₱{plan.price.toString()}/mo</p>
                </div>
                <form
                  action={togglePlanActive.bind(null, plan.id, !plan.isActive)}
                >
                  <button
                    className={`text-xs px-2 py-1 rounded-full ${
                      plan.isActive
                        ? "bg-green-100 text-green-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {plan.isActive ? "Active" : "Inactive"}
                  </button>
                </form>
              </li>
            ))}
            {plans.length === 0 && (
              <p className="text-sm text-slate-400">No plans yet.</p>
            )}
          </ul>

          <form action={createPlan} className="space-y-2 border-t border-slate-100 pt-4">
            <p className="text-xs font-medium text-slate-500 mb-2">
              Add a plan
            </p>
            <input
              name="name"
              placeholder="Plan name (e.g. Fiber 50Mbps)"
              required
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                name="price"
                type="number"
                step="0.01"
                placeholder="Price"
                required
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                name="billingType"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="POSTPAID">Postpaid</option>
                <option value="PREPAID">Prepaid</option>
              </select>
            </div>
            <input
              name="description"
              placeholder="Description (optional)"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <button className="w-full rounded-md bg-slate-900 text-white text-sm font-medium py-2 hover:bg-slate-800">
              Create plan
            </button>
          </form>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            Add a staff or customer account
          </h2>
          <form action={createStaffUser} className="space-y-2">
            <input
              name="name"
              placeholder="Full name"
              required
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              name="email"
              type="email"
              placeholder="Email"
              required
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              name="phone"
              type="tel"
              placeholder="Mobile number (e.g. 09171234567) — for SMS reminders"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              name="password"
              type="password"
              placeholder="Temporary password"
              required
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              name="role"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="CUSTOMER">Customer</option>
              <option value="AGENT">Agent</option>
              <option value="ADMIN">Admin</option>
            </select>
            <button className="w-full rounded-md bg-slate-900 text-white text-sm font-medium py-2 hover:bg-slate-800">
              Create account
            </button>
          </form>
        </section>
      </div>
    </DashboardShell>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <p className="text-2xl font-semibold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500 mt-1">{label}</p>
    </div>
  );
}
