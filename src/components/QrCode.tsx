"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

export function QrCode({ text }: { text: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(text, { margin: 1, width: 360, color: { dark: "#0b2a4a", light: "#ffffff" } })
      .then((url) => live && setSrc(url))
      .catch(() => live && setSrc(null));
    return () => {
      live = false;
    };
  }, [text]);
  if (!src) return <div className="qr qr-empty" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="qr" src={src} alt="QR code to join the game" />;
}
