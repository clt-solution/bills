"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function recordInvoicePayment(formData: FormData) {
  const session = await auth();
  const agentId = (session?.user as { id?: string })?.id;

  const invoiceId = formData.get("invoiceId") as string;
  const amount = Number(formData.get("amount"));
  const method = formData.get("method") as
    | "CASH"
    | "GCASH"
    | "BANK_TRANSFER"
    | "OTHER";

  const invoice = await prisma.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
  });

  await prisma.payment.create({
    data: { invoiceId, amount, method, agentId },
  });

  const paid = await prisma.payment.aggregate({
    where: { invoiceId },
    _sum: { amount: true },
  });

  const totalPaid = paid._sum.amount?.toNumber() ?? 0;
  if (totalPaid >= invoice.amount.toNumber()) {
    await prisma.invoice.update({
      where: { id: invoiceId },
      data: { status: "PAID" },
    });
  }

  revalidatePath("/agent");
}

export async function recordTopup(formData: FormData) {
  const walletId = formData.get("walletId") as string;
  const amount = Number(formData.get("amount"));
  const method = formData.get("method") as
    | "CASH"
    | "GCASH"
    | "BANK_TRANSFER"
    | "OTHER";

  await prisma.$transaction([
    prisma.topup.create({ data: { walletId, amount, method } }),
    prisma.wallet.update({
      where: { id: walletId },
      data: { balance: { increment: amount } },
    }),
  ]);

  revalidatePath("/agent");
}

export async function enrollCustomer(formData: FormData) {
  const customerId = formData.get("customerId") as string;
  const planId = formData.get("planId") as string;

  const plan = await prisma.plan.findUniqueOrThrow({ where: { id: planId } });

  const subscription = await prisma.subscription.create({
    data: {
      customerId,
      planId,
      nextDueDate:
        plan.billingType === "POSTPAID"
          ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          : null,
    },
  });

  if (plan.billingType === "POSTPAID") {
    await prisma.invoice.create({
      data: {
        subscriptionId: subscription.id,
        periodStart: new Date(),
        periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        amount: plan.price,
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
  } else {
    await prisma.wallet.upsert({
      where: { userId: customerId },
      create: { userId: customerId, balance: 0 },
      update: {},
    });
  }

  revalidatePath("/agent");
}
