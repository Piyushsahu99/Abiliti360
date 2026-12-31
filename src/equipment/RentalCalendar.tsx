import { useState } from "react";
import { useLang } from "../language";
import { days, formatDate, type Dates, type Item } from "./rentals";

function add(date: string, offset: number) {
  return new Date(Date.parse(date) + offset * 86400000).toISOString().slice(0, 10);
}

export function RentalCalendar({ item, min, start, end, choose }: Dates & {
  item: Item; min: string; choose: (range: Dates) => void;
}) {
  const { t } = useLang();
  const [page, move] = useState("");
  const origin = start >= min && start <= item.end ? start : min;
  const first = page >= min && page <= item.end ? page : origin;
  const length = days({start, end});
  if (!(length >= 1 && length <= 30) || min > item.end) return null;
  const last = add(first, 6);
  const week = Array.from({length: 7}, (_, n) => add(first, n)).filter(d => d <= item.end);
  return <details className="rental-week">
    <summary>{t("Check available dates", "खाली तारीखें देखें")}</summary>
    <p>{t("Choose a start date. All rental days must be free. The owner still needs to approve.", "शुरू करने की तारीख चुनें। पूरी अवधि खाली होनी चाहिए। मालिक की मंज़ूरी ज़रूरी है।")}</p>
    <p role="status" aria-atomic="true">
      {formatDate(first)} – {formatDate(week[week.length - 1])} · {length} {t(length === 1 ? "day" : "days", "दिन")}
    </p>
    <div className="actions">
      <button className="secondary" type="button" disabled={first <= min}
        onClick={() => move(add(first,-7) < min ? min : add(first,-7))}>{t("Previous week","पिछला सप्ताह")}</button>
      <button className="secondary" type="button" disabled={last >= item.end}
        onClick={() => move(add(first,7))}>{t("Next week","अगला सप्ताह")}</button>
    </div>
    <div className="rental-days">
      {week.map(date => {
        const finish = add(date, length - 1);
        const reason = finish > item.end ? t("Too few days","दिन कम हैं")
          : item.reserved.some(r => r.start <= finish && r.end >= date) ? t("Booking overlap","बुकिंग है") : "";
        return <button key={date} type="button" className="secondary" disabled={!!reason}
          aria-pressed={!reason && start === date} onClick={() => { move(first); choose({start:date, end:finish}); }}>
          {formatDate(date)}<span>{reason || (start === date ? t("Selected","चुना गया") : t("Open","खाली"))}</span>
        </button>;
      })}
    </div>
  </details>;
}
