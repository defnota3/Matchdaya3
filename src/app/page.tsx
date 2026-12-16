import { Newsroom } from "@/components/Newsroom";
import { getDashboardData } from "@/lib/queries";
import { overnightStart } from "@/lib/time";
import { isOwner } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Home() {
  // Enforced here as well as in middleware, so the lock can't be skipped.
  if (!(await isOwner())) redirect("/login");
  const data = await getDashboardData();
  return <Newsroom data={data} overnightFrom={overnightStart().toISOString()} />;
}
