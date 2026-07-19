import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "mint" | "coral" | "sun" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-grape text-white",
  mint: "bg-mint text-white",
  coral: "bg-coral text-white",
  sun: "bg-sun text-ink",
  ghost: "bg-white text-ink",
};

export function Button({
  variant = "primary",
  full = false,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; full?: boolean }) {
  return (
    <button
      className={`btn px-5 py-3.5 text-lg ${VARIANTS[variant]} ${full ? "w-full" : ""} ${className}`}
      {...props}
    />
  );
}
