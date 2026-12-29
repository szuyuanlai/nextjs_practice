"use client";

import Image from "next/image";
import { useState } from "react";

type Props = {
  src?: string | null;
  name: string;
  size: number;
  className?: string;
};

export function Avatar({ src, name, size, className = "" }: Props) {
  const [failed, setFailed] = useState<string>();
  const url = src?.trim();
  return (
    <span aria-hidden="true" className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-blue-100 font-bold text-studio ${className}`}>
      {url && /^https?:\/\//i.test(url) && url !== failed ?
        <Image src={url} alt="" width={size} height={size} unoptimized referrerPolicy="no-referrer"
          onError={() => setFailed(url)} className="size-full object-cover" />
        : name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
