"use client";

import Image from "next/image";
import { MapPin } from "lucide-react";
import { useState } from "react";
import { statusColor, type AqiStatus } from "@/lib/aqi";

type NodePhotoProps = {
  photo: string;
  photoAvailable?: boolean;
  name: string;
  location: string;
  status: AqiStatus;
  className?: string;
};

function NodePhotoInner({
  photo,
  photoAvailable = true,
  name,
  location,
  status,
  className = "rounded-2xl",
}: NodePhotoProps) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(!photoAvailable);
  const dotColor = statusColor(status);

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden border border-[#e8ecf2] bg-[#edf3f8] ${className}`}
    >
      {!loaded && !errored && (
        <div className="absolute inset-0 animate-pulse bg-slate-200/80" />
      )}

      {!errored ? (
        <Image
          src={photo}
          alt={`${name} — ${location}`}
          fill
          sizes="(max-width: 1024px) 100vw, 55vw"
          className={`object-cover transition-opacity duration-300 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setErrored(true);
            setLoaded(true);
          }}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#eef4fb] via-[#e6eef8] to-[#dfeadc] px-4 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#2563eb] shadow-sm">
            <MapPin size={20} />
          </div>
          <div className="mt-2.5 text-[14px] font-bold text-[#0f172a]">
            {name} · {location}
          </div>
          <div className="mt-0.5 text-[11px] text-[#64748b]">
            Add campus photo at /public{photo}
          </div>
        </div>
      )}

      <div className="absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#0f172a] shadow-sm backdrop-blur-sm">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
        <span>{status}</span>
      </div>
    </div>
  );
}

export function NodePhoto(props: NodePhotoProps) {
  return (
    <NodePhotoInner
      key={`${props.photo}-${String(props.photoAvailable)}`}
      {...props}
    />
  );
}
