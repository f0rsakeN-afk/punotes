import type { ClientUsageEventType } from "@/lib/usageEvents";
import type { ResourceType } from "@/lib/resourceMeta";

export interface UsageTracking {
  resourceType: ResourceType;
  resourceId: string;
}

/**
 * Fire-and-forget usage event for public resource interactions. The server
 * verifies the resource and derives branch/semester itself; failures are
 * intentionally swallowed so analytics never interrupts reading.
 */
export function trackUsageEvent(
  type: ClientUsageEventType,
  tracking: UsageTracking
): void {
  if (typeof window === "undefined") return;
  if (!tracking.resourceId || !tracking.resourceType) return;
  void fetch("/api/analytics/events", {
    method: "POST",
    credentials: "same-origin",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type,
      resourceType: tracking.resourceType,
      resourceId: tracking.resourceId,
    }),
  }).catch(() => {});
}
