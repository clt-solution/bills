"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";

export async function createPlan(formData: FormData) {
  const name = formData.get("name") as string;
  const price = Number(formData.get("price"));
  const billingType = formData.get("billingType") as "PREPAID" | "POSTPAID";
  const description = (formData.get("description") as string) || undefined;

  await prisma.plan.create({
    data: { name, price, billingType, description },
  });

  revalidatePath("/admin");
}

export async function togglePlanActive(planId: string, isActive: boolean) {
  await prisma.plan.update({ where: { id: planId }, data: { isActive } });
  revalidatePath("/admin");
}

export async function createStaffUser(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const phone = (formData.get("phone") as string) || undefined;
  const password = formData.get("password") as string;
  const role = formData.get("role") as "AGENT" | "ADMIN" | "CUSTOMER";

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: { name, email, phone, passwordHash, role },
  });

  revalidatePath("/admin");
}
