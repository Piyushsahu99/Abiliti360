import { useState, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { HeartHandshake, Store, PackageOpen } from "lucide-react";
import { photos } from "./photos";
import { useLang } from "../language";
import "./exchange.css";
export function EquipmentLinks() {
  const { t } = useLang();
  return (
    <div className="eqLinks">
      <Link to="/donate">
        <HeartHandshake aria-hidden />
        {t("Donate equipment", "उपकरण दान करें")}
      </Link>
      <Link to="/marketplace">
        <Store aria-hidden />
        {t("Shop assistive products", "उपकरण बाज़ार")}
      </Link>
    </div>
  );
}
export function Photo({
  shape,
  photo,
  children,
  label,
  example = true,
}: {
  shape: string;
  photo?: string;
  children?: ReactNode;
  label?: string;
  example?: boolean;
}) {
  const { t } = useLang();
  const src = photo || photos[shape];
  const [failed, set] = useState("");
  if (!src || src === failed)
    return (
      <div className="eqImage">
        {children && photos[shape] ? (
          children
        ) : (
          <PackageOpen size={52} aria-hidden />
        )}
        <span>{t("Illustration", "चित्र")}</span>
      </div>
    );
  return (
    <div className="eqImage">
      <img
        src={src}
        alt={label || ""}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => set(src)}
      />
      {(photo || example) && (
        <span>
          {photo
            ? t("Submitted photo", "भेजी गई तस्वीर")
            : t("Example photo", "उदाहरण फोटो")}
        </span>
      )}
    </div>
  );
}
export function PhotoInput() {
  const [value, set] = useState(""),
    [message, say] = useState("");
  const version = useRef(0);
  return (
    <div>
      <label>
        Equipment photo (optional)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const input = e.currentTarget,
              file = input.files?.[0],
              v = ++version.current;
            set("");
            say("");
            input.setCustomValidity("");
            if (!file) return;
            input.setCustomValidity("Wait for photo processing.");
            say("Preparing photo…");
            try {
              if (
                !/^image\/(jpeg|png|webp)$/.test(file.type) ||
                file.size > 10000000
              )
                throw Error();
              const bitmap = await createImageBitmap(file);
              const canvas = document.createElement("canvas");
              const scale = Math.min(
                1,
                640 / Math.max(bitmap.width, bitmap.height),
              );
              canvas.width = Math.max(1, Math.round(bitmap.width * scale));
              canvas.height = Math.max(1, Math.round(bitmap.height * scale));
              const ctx = canvas.getContext("2d")!;
              ctx.fillStyle = "#fff";
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
              bitmap.close();
              let data = "";
              for (const q of [0.84, 0.67, 0.5, 0.32, 0.2]) {
                data = canvas.toDataURL("image/jpeg", q);
                if (data.length <= 64000) break;
              }
              if (data.length > 64000) throw Error();
              if (v === version.current) {
                set(data);
                say("Photo ready");
                input.setCustomValidity("");
              }
            } catch {
              if (v === version.current) {
                input.value = "";
                say("Choose a smaller JPG, PNG or WebP under 10 MB.");
                input.setCustomValidity("");
              }
            }
          }}
        />
      </label>
      <p>
        Use your own photo of the item only. Leave out faces, paperwork and
        addresses. Approved listings can show this image to members.
      </p>
      <input type="hidden" name="photo" value={value} />
      <p role="status">{message}</p>
      {value && <img src={value} width="150" alt="Equipment preview" />}
    </div>
  );
}
