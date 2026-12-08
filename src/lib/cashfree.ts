import crypto from "crypto";
import { EVENT_CONFIG } from "@/lib/config";

const API_VERSION = "2023-08-01";

function getCashfreeBaseUrl(): string {
  return process.env.CASHFREE_ENV === "production"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";
}

function getCashfreeHeaders(): HeadersInit {
  const appId = process.env.CASHFREE_APP_ID;
  const secretKey = process.env.CASHFREE_SECRET_KEY;

  if (!appId || !secretKey) {
    throw new Error(
      "Missing CASHFREE_APP_ID or CASHFREE_SECRET_KEY environment variables."
    );
  }

  return {
    "Content-Type": "application/json",
    "x-api-version": API_VERSION,
    "x-client-id": appId,
    "x-client-secret": secretKey,
  };
}

export interface CreateCashfreeOrderParams {
  orderId: string;
  amount: number;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  expiresAtIso: string;
}

export interface CashfreeOrderResponse {
  order_id: string;
  payment_session_id: string;
  order_status: string;
}

export async function createCashfreeOrder(
  params: CreateCashfreeOrderParams
): Promise<CashfreeOrderResponse> {
  const rawSiteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || `https://${EVENT_CONFIG.SITE_DOMAIN}`;
  const siteUrl = rawSiteUrl.replace(/\/+$/, "");

  const orderExpiryTime = new Date(Date.now() + 20 * 60 * 1000).toISOString();

  const res = await fetch(`${getCashfreeBaseUrl()}/orders`, {
    method: "POST",
    headers: getCashfreeHeaders(),
    body: JSON.stringify({
      order_id: params.orderId,
      order_amount: params.amount,
      order_currency: EVENT_CONFIG.CURRENCY,
      customer_details: {
        customer_id: params.customerId,
        customer_name: params.customerName,
        customer_email: params.customerEmail,
        customer_phone: params.customerPhone,
      },
      order_meta: {
        return_url: `${siteUrl}/payment/status?order_id={order_id}`,
        notify_url: `${siteUrl}/api/cashfree/webhook`,
      },
      order_expiry_time: orderExpiryTime,
      order_note: `${EVENT_CONFIG.EVENT_NAME} - ${EVENT_CONFIG.ORGANISER_BYLINE}`,
    }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.payment_session_id) {
    throw new Error(
      `Cashfree create order failed (${res.status}): ${JSON.stringify(data)}`
    );
  }

  return data as CashfreeOrderResponse;
}

export interface CashfreeOrderStatus {
  order_id: string;
  order_status: "PAID" | "ACTIVE" | "EXPIRED" | "TERMINATED" | string;
  order_amount?: number;
}

export async function fetchCashfreeOrder(
  orderId: string
): Promise<CashfreeOrderStatus | null> {
  try {
    const res = await fetch(
      `${getCashfreeBaseUrl()}/orders/${encodeURIComponent(orderId)}`,
      {
        method: "GET",
        headers: getCashfreeHeaders(),
        cache: "no-store",
      }
    );

    if (!res.ok) return null;
    return (await res.json()) as CashfreeOrderStatus;
  } catch {
    return null;
  }
}

export async function checkCashfreeCredentials(): Promise<{
  ok: boolean;
  message: string;
}> {
  try {
    const res = await fetch(
      `${getCashfreeBaseUrl()}/orders/healthcheck_nonexistent_order`,
      {
        method: "GET",
        headers: getCashfreeHeaders(),
        cache: "no-store",
      }
    );

    // 404 means authentication succeeded and Cashfree recognized the request
    if (res.status === 200 || res.status === 404) {
      return {
        ok: true,
        message: `Authenticated (${process.env.CASHFREE_ENV === "production" ? "production" : "sandbox"})`,
      };
    }

    const body = await res.json().catch(() => null);
    return {
      ok: false,
      message: body?.message || `HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Cashfree unreachable",
    };
  }
}

export function verifyCashfreeWebhookSignature(
  rawBody: string,
  signature: string | null,
  timestamp: string | null
): boolean {
  const webhookSecret =
    process.env.CASHFREE_WEBHOOK_SECRET || process.env.CASHFREE_SECRET_KEY;
  if (!webhookSecret || !signature || !timestamp) return false;

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(`${timestamp}${rawBody}`)
    .digest("base64");

  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");

  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
