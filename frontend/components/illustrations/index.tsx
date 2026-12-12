"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useAppStore } from "@/lib/store";

type IllustrationProps = {
  className?: string;
};

/**
 * Isometric Clay-style 3D Assets (3 flat face tones, brand token palette, zero gradients).
 * Loads /public/3d/{name}.png via next/image when present, falling back to inline SVG if missing.
 */
function Asset3DWithFallback({
  name,
  alt,
  className = "w-40 h-40",
  fallback,
}: {
  name:
    | "laptop"
    | "code-blocks"
    | "pen-tool"
    | "chart-cube"
    | "shield"
    | "certificate"
    | "thumbs-up";
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}) {
  const { available3dAssets } = useAppStore();
  const [failed, setFailed] = useState(false);

  if (available3dAssets.includes(name) && !failed) {
    return (
      <div className={`relative ${className}`}>
        <Image
          src={`/3d/${name}.png`}
          alt={alt}
          fill
          sizes="(max-width: 768px) 180px, 260px"
          className="object-contain"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  return <>{fallback}</>;
}

export function IsoLaptop({ className = "w-40 h-40" }: IllustrationProps) {
  return (
    <Asset3DWithFallback
      name="laptop"
      alt="3D Laptop with terminal"
      className={className}
      fallback={
        <svg
          viewBox="0 0 180 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <polygon points="24,132 90,162 158,128 92,98" fill="#0E0E10" opacity="0.14" />
          <polygon points="24,118 90,148 156,114 90,84" fill="#E8EEFF" />
          <polygon points="24,118 90,148 90,158 24,128" fill="#63CFF2" />
          <polygon points="90,148 156,114 156,124 90,158" fill="#2F5BFF" />
          <polygon points="74,126 92,134 108,126 90,118" fill="#FFFFFF" />
          <polygon points="48,112 88,130 132,108 92,90" fill="#1C1C22" />
          <polygon points="88,28 154,58 154,114 88,84" fill="#0E0E10" />
          <polygon points="82,31 88,28 88,84 82,87" fill="#2F5BFF" />
          <polygon points="82,31 88,28 154,58 148,61" fill="#63CFF2" />
          <polygon points="94,38 148,63 148,106 94,81" fill="#1C1C22" />
          <polygon points="100,50 116,57 116,62 100,55" fill="#FFE11A" />
          <polygon points="120,59 138,67 138,71 120,63" fill="#63CFF2" />
          <polygon points="100,63 130,77 130,81 100,67" fill="#FFFFFF" />
          <polygon points="100,72 122,82 122,86 100,76" fill="#1F9D55" />
          <polygon points="34,76 58,86 58,106 34,96" fill="#FFE11A" />
          <polygon points="34,76 42,72 66,82 58,86" fill="#FFF4C2" />
          <polygon points="58,86 66,82 66,102 58,106" fill="#C99A00" />
          <path d="M42 87L46 92L42 94" stroke="#0E0E10" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      }
    />
  );
}

export function IsoCodeBlocks({ className = "w-40 h-40" }: IllustrationProps) {
  return (
    <Asset3DWithFallback
      name="code-blocks"
      alt="3D stacked code blocks"
      className={className}
      fallback={
        <svg
          viewBox="0 0 180 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <polygon points="40,104 90,126 140,104 90,82" fill="#63CFF2" />
          <polygon points="40,104 90,126 90,158 40,136" fill="#2F5BFF" />
          <polygon points="90,126 140,104 140,136 90,158" fill="#1C1C22" />
          <polygon points="48,70 98,92 148,70 98,48" fill="#FFF4C2" />
          <polygon points="48,70 98,92 98,122 48,100" fill="#FFE11A" />
          <polygon points="98,92 148,70 148,100 98,122" fill="#C99A00" />
          <polygon points="36,38 78,56 120,38 78,20" fill="#FFFFFF" />
          <polygon points="36,38 78,56 78,82 36,64" fill="#E8EEFF" />
          <polygon points="78,56 120,38 120,64 78,82" fill="#2F5BFF" />
          <path
            d="M52 49L46 53L52 58M62 53L68 58L62 63"
            stroke="#0E0E10"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M66 88L78 93M66 96L82 103"
            stroke="#0E0E10"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      }
    />
  );
}

export function IsoShield({ className = "w-40 h-40" }: IllustrationProps) {
  return (
    <Asset3DWithFallback
      name="shield"
      alt="3D security shield with padlock"
      className={className}
      fallback={
        <svg
          viewBox="0 0 180 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M96 22L144 42V88C144 122 118 148 96 158L88 154L88 26L96 22Z"
            fill="#1C1C22"
          />
          <path
            d="M88 26L136 46V90C136 120 112 144 88 154C64 144 40 120 40 90V46L88 26Z"
            fill="#2F5BFF"
          />
          <path
            d="M88 26L136 46L128 50L88 34L48 50L40 46L88 26Z"
            fill="#63CFF2"
          />
          <path
            d="M72 78V66C72 57.2 79.2 50 88 50C96.8 50 104 57.2 104 66V78"
            stroke="#FFF4C2"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <rect x="64" y="76" width="48" height="40" rx="8" fill="#FFE11A" />
          <rect x="104" y="76" width="8" height="40" rx="4" fill="#C99A00" />
          <circle cx="88" cy="94" r="5" fill="#0E0E10" />
          <rect x="85.5" y="96" width="5" height="10" rx="2" fill="#0E0E10" />
        </svg>
      }
    />
  );
}

export function IsoChartCube({ className = "w-40 h-40" }: IllustrationProps) {
  return (
    <Asset3DWithFallback
      name="chart-cube"
      alt="3D bar chart cube"
      className={className}
      fallback={
        <svg
          viewBox="0 0 180 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <polygon points="24,126 90,156 156,126 90,96" fill="#E8EEFF" />
          <polygon points="24,126 90,156 90,166 24,136" fill="#63CFF2" />
          <polygon points="90,156 156,126 156,136 90,166" fill="#2F5BFF" />
          <polygon points="44,114 60,121 76,114 60,107" fill="#FFFFFF" />
          <polygon points="44,76 60,83 60,121 44,114" fill="#63CFF2" />
          <polygon points="60,83 76,76 76,114 60,121" fill="#2F5BFF" />
          <polygon points="44,76 60,69 76,76 60,83" fill="#E8EEFF" />
          <polygon points="74,54 90,61 90,132 74,125" fill="#2F5BFF" />
          <polygon points="90,61 106,54 106,125 90,132" fill="#1C1C22" />
          <polygon points="74,54 90,47 106,54 90,61" fill="#63CFF2" />
          <polygon points="104,34 120,41 120,120 104,113" fill="#FFE11A" />
          <polygon points="120,41 136,34 136,113 120,120" fill="#C99A00" />
          <polygon points="104,34 120,27 136,34 120,41" fill="#FFF4C2" />
        </svg>
      }
    />
  );
}

export function IsoPenTool({ className = "w-40 h-40" }: IllustrationProps) {
  return (
    <Asset3DWithFallback
      name="pen-tool"
      alt="3D pen tool with bezier nodes"
      className={className}
      fallback={
        <svg
          viewBox="0 0 180 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <polygon points="28,124 90,152 152,124 90,96" fill="#FFFFFF" />
          <polygon points="28,124 90,152 90,160 28,132" fill="#ECEDF1" />
          <polygon points="90,152 152,124 152,132 90,160" fill="#7D828C" />
          <path
            d="M52 122C66 102 104 126 124 104"
            stroke="#2F5BFF"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <rect x="46" y="116" width="12" height="12" rx="3" fill="#FFE11A" stroke="#0E0E10" strokeWidth="2.5" />
          <rect x="118" y="98" width="12" height="12" rx="3" fill="#FFE11A" stroke="#0E0E10" strokeWidth="2.5" />
          <polygon points="90,26 116,74 90,104 64,74" fill="#2F5BFF" />
          <polygon points="90,26 116,74 90,104" fill="#1C1C22" />
          <polygon points="74,26 106,26 106,38 74,38" fill="#FFE11A" />
          <circle cx="90" cy="64" r="7" fill="#FFFFFF" />
        </svg>
      }
    />
  );
}

export function ClayThumbsUp({ className = "w-36 h-36" }: IllustrationProps) {
  return (
    <Asset3DWithFallback
      name="thumbs-up"
      alt="3D clay thumbs-up hand"
      className={className}
      fallback={
        <svg
          viewBox="0 0 160 160"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <rect x="22" y="88" width="32" height="48" rx="10" fill="#FFE11A" />
          <rect x="22" y="120" width="32" height="16" rx="6" fill="#C99A00" />
          <circle cx="38" cy="106" r="4" fill="#0E0E10" />
          <rect x="48" y="70" width="70" height="64" rx="20" fill="#F5BFA0" />
          <rect x="48" y="112" width="70" height="22" rx="11" fill="#E3A482" />
          <path
            d="M66 74V40C66 29 75 22 84 22C92 22 97 29 97 38V68"
            fill="#F5BFA0"
          />
          <path
            d="M84 22C92 22 97 29 97 38V68H86V22Z"
            fill="#E3A482"
          />
          <rect x="104" y="74" width="24" height="14" rx="7" fill="#F5BFA0" />
          <rect x="108" y="90" width="22" height="14" rx="7" fill="#F5BFA0" />
          <rect x="104" y="106" width="20" height="14" rx="7" fill="#E3A482" />
          <path d="M126 36L130 44L138 48L130 52L126 60L122 52L114 48L122 44L126 36Z" fill="#FFE11A" />
        </svg>
      }
    />
  );
}

export function CertificateScroll({ className = "w-36 h-36" }: IllustrationProps) {
  return (
    <Asset3DWithFallback
      name="certificate"
      alt="3D certificate scroll with seal"
      className={className}
      fallback={
        <svg
          viewBox="0 0 160 160"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <rect x="26" y="34" width="108" height="84" rx="14" fill="#FFFFFF" />
          <rect x="26" y="104" width="108" height="14" rx="7" fill="#E8EEFF" />
          <rect x="38" y="46" width="84" height="12" rx="6" fill="#2F5BFF" />
          <rect x="38" y="68" width="60" height="8" rx="4" fill="#ECEDF1" />
          <rect x="38" y="82" width="48" height="8" rx="4" fill="#ECEDF1" />
          <polygon points="104,100 116,100 116,140 110,132 104,140" fill="#2F5BFF" />
          <polygon points="116,100 128,100 128,140 122,132 116,140" fill="#1C1C22" />
          <circle cx="116" cy="96" r="20" fill="#FFE11A" />
          <circle cx="116" cy="96" r="13" fill="#FFF4C2" />
          <path
            d="M110 96L114 100L123 91"
            stroke="#0E0E10"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      }
    />
  );
}

export function CalendarBlock({ className = "w-32 h-32" }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="20" y="28" width="100" height="92" rx="18" fill="#FFFFFF" />
      <rect x="20" y="28" width="100" height="28" rx="14" fill="#2F5BFF" />
      <rect x="42" y="18" width="10" height="20" rx="5" fill="#FFE11A" />
      <rect x="88" y="18" width="10" height="20" rx="5" fill="#FFE11A" />
      <rect x="36" y="70" width="18" height="16" rx="4" fill="#E8EEFF" />
      <rect x="61" y="70" width="18" height="16" rx="4" fill="#FFE11A" />
      <rect x="86" y="70" width="18" height="16" rx="4" fill="#E4F6E9" />
      <rect x="36" y="94" width="18" height="16" rx="4" fill="#ECEDF1" />
      <rect x="61" y="94" width="18" height="16" rx="4" fill="#ECEDF1" />
    </svg>
  );
}

export function RetroDeskScene({ className = "w-56 h-44" }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 240 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <polygon points="18,136 120,174 222,130 120,92" fill="#FFE11A" />
      <polygon points="18,136 120,174 120,180 18,142" fill="#C99A00" />
      <polygon points="120,174 222,130 222,136 120,180" fill="#0E0E10" />
      <polygon points="62,48 124,72 124,126 62,102" fill="#FFF4C2" />
      <polygon points="124,72 162,56 162,110 124,126" fill="#E8EEFF" />
      <polygon points="62,48 100,32 162,56 124,72" fill="#FFFFFF" />
      <polygon points="70,58 116,76 116,114 70,96" fill="#0E0E10" />
      <polygon points="78,70 106,81 106,86 78,75" fill="#63CFF2" />
      <polygon points="78,82 98,90 98,95 78,87" fill="#FFE11A" />
      <polygon points="66,128 114,146 146,132 98,114" fill="#FFFFFF" />
      <polygon points="74,127 110,141 134,130 98,116" fill="#1C1C22" />
      <rect x="164" y="102" width="22" height="24" rx="6" fill="#2F5BFF" />
      <ellipse cx="175" cy="102" rx="11" ry="5" fill="#63CFF2" />
      <polygon points="28,112 58,124 72,118 42,106" fill="#1F9D55" />
      <polygon points="28,112 58,124 58,134 28,122" fill="#E4F6E9" />
    </svg>
  );
}
