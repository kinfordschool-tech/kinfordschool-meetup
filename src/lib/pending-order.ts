const STORAGE_KEY = "kcm_pending_order";
const COOKIE_NAME = "kcm_pending_order";

export function savePendingOrderId(orderId: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, orderId);
  } catch {
    // Ignore storage errors
  }
  try {
    document.cookie = `${COOKIE_NAME}=${encodeURIComponent(orderId)}; path=/; max-age=1800; SameSite=Lax`;
  } catch {
    // Ignore cookie errors
  }
}

export function getPendingOrderId(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("order") || params.get("order_id");
    if (fromUrl && fromUrl.trim()) return fromUrl.trim();
  } catch {
    // Ignore URL errors
  }

  try {
    const fromStorage = localStorage.getItem(STORAGE_KEY);
    if (fromStorage && fromStorage.trim()) return fromStorage.trim();
  } catch {
    // Ignore storage errors
  }

  try {
    const match = document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${COOKIE_NAME}=`));
    if (match) {
      const val = decodeURIComponent(match.split("=").slice(1).join("="));
      if (val && val.trim()) return val.trim();
    }
  } catch {
    // Ignore cookie errors
  }

  return null;
}

export function clearPendingOrderId(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  try {
    document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
  } catch {
    // Ignore
  }
}
