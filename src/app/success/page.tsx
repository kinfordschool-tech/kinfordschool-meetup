import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function SuccessRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string }>;
}) {
  const { order_id } = await searchParams;
  if (order_id) {
    redirect(`/payment/status?order_id=${encodeURIComponent(order_id)}`);
  }
  redirect("/payment/status");
}
