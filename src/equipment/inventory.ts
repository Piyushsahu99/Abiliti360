import type { Item } from "./rentals";

export function ownerInventory(items: Item[], day: string) {
  const own = items.filter(i => i.mine);
  return {
    open: own.filter(i =>
      i.status === "Listed" && i.mode !== "sale" &&
      i.start <= day && day <= i.end &&
      !i.reserved.some(r => r.start <= day && day <= r.end) &&
      !i.bookings.some(b => b.state === "Collected" || b.state === "Return requested" ||
        b.deliveryStatus === "Dispatched" && b.state === "Approved")
    ).length,
    overdue: own.filter(i => i.mode !== "sale" && i.bookings.some(b =>
      b.end < day && (b.state === "Collected" || b.state === "Return requested" ||
        (b.state === "Approved" && b.deliveryStatus === "Dispatched"))
    )).length,
    pending: own.reduce((count, i) => count + i.bookings.filter(b => b.state === "Pending").length, 0),
    paused: own.filter(i => i.status === "Paused").length,
    review: own.filter(i => i.status === "In review").length,
  };
}
