import { useState } from "react";
import { useLang } from "../language";
import type { Item } from "./rentals";

export const centres = [
  ["Kanpur", 26.45, 80.33], ["Unnao", 26.55, 80.49], ["Lucknow", 26.85, 80.95],
  ["Delhi", 28.61, 77.21], ["Mumbai", 19.08, 72.88], ["Bengaluru", 12.97, 77.59],
  ["Hyderabad", 17.39, 78.49], ["Pune", 18.52, 73.86], ["Chennai", 13.08, 80.27],
] as const;

export function RentalMap({ items, area, select }: {
  items: Item[]; area: string; select: (key: string) => void;
}) {
  const { t } = useLang();
  const [loaded, show] = useState("");
  const groups = new Map<string, number>();
  for (const i of items) {
    const key = areaKey(i);
    groups.set(key, (groups.get(key) || 0) + 1);
  }
  const city = items.find(i => areaKey(i) === area)?.city.trim().toLowerCase();
  const point = centres.find(([name]) => name.toLowerCase() === city);
  const box = point && [point[2] - .12, point[1] - .09, point[2] + .12, point[1] + .09].join(",");
  return <section className="rent-area">
    <label>{t("Filter by neighbourhood", "मोहल्ला चुनें")}
      <select value={area} onChange={e => { select(e.target.value); show(""); }}>
        <option value="">{t("All areas", "सभी इलाके")} ({items.length})</option>
        {area && !groups.has(area) && <option value={area}>{area} (0)</option>}
        {[...groups].sort(([a],[b]) => a.localeCompare(b)).map(([name,count]) =>
          <option key={name} value={name}>{name} ({count})</option>)}
      </select>
    </label>
    {area && groups.has(area) && <>
      <p>{t("Maps show the general area only. OpenStreetMap receives the selected place when you open a map.", "नक्शा केवल इलाका दिखाता है। नक्शा खोलने पर चुनी गई जगह OpenStreetMap को भेजी जाएगी।")}</p>
      <div className="row">
        {box && <button type="button" className="secondary" aria-expanded={loaded === area}
          onClick={() => show(loaded === area ? "" : area)}>
          {loaded === area ? t("Hide city map","नक्शा हटाएँ") : t("Load city map","शहर का नक्शा खोलें")}
        </button>}
        <a href={"https://www.openstreetmap.org/search?query=" + encodeURIComponent(area + ", India")}
          target="_blank" rel="noopener noreferrer">{t("Search neighbourhood on OpenStreetMap ↗","OpenStreetMap पर मोहल्ला खोजें ↗")}</a>
      </div>
      {box && loaded === area && <iframe title={t("City overview", "शहर का नक्शा")} referrerPolicy="no-referrer"
        src={"https://www.openstreetmap.org/export/embed.html?layer=mapnik&bbox=" + box} />}
    </>}
  </section>;
}

export const areaKey = (i: Item) => i.area.trim() + ", " + i.city.trim();
