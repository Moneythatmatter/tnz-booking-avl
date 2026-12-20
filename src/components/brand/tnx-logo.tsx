import Image from "next/image";
import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";

type Size = "sm" | "md" | "lg";

const sizes: Record<Size, { mark: number; text: string }> = {
  sm: { mark: 28, text: "text-sm" },
  md: { mark: 36, text: "text-base" },
  lg: { mark: 44, text: "text-lg" },
};

type Props = {
  size?: Size;
  showWordmark?: boolean;
  href?: string;
  className?: string;
} & Omit<ComponentPropsWithoutRef<"div">, "children">;

function LogoContent({
  size = "md",
  showWordmark = true,
  className = "",
}: Pick<Props, "size" | "showWordmark" | "className">) {
  const { mark, text } = sizes[size];
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Image
        src="/logo.svg"
        alt=""
        width={mark}
        height={mark}
        className="shrink-0 rounded-xl shadow-sm shadow-indigo-500/20"
        priority
      />
      {showWordmark ? (
        <span className="flex flex-col leading-tight">
          <span className={`font-semibold tracking-tight text-slate-900 dark:text-white ${text}`}>
            TNX Hotels
          </span>
          {size !== "sm" ? (
            <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
              Admin
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}

export function TnxLogo({ size = "md", showWordmark = true, href, className, ...rest }: Props) {
  if (href) {
    return (
      <Link href={href} className="rounded-xl outline-none ring-indigo-500 focus-visible:ring-2">
        <LogoContent size={size} showWordmark={showWordmark} className={className} />
      </Link>
    );
  }
  return (
    <div {...rest}>
      <LogoContent size={size} showWordmark={showWordmark} className={className} />
    </div>
  );
}