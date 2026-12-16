import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/security/auth";
import { prisma } from "@/lib/db";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const company = await prisma.companyProfile.findFirst({
    select: { name: true },
  });

  return (
    <DashboardShell
      user={{ name: user.name, email: user.email, role: user.role }}
      companyName={company?.name || "Company AI"}
    >
      {children}
    </DashboardShell>
  );
}
