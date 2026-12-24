import Link from "next/link";
import { primaryButton, secondaryButton } from "./admin-classes";

type Variant = "primary" | "secondary";
const look: Record<Variant, string> = { primary: primaryButton, secondary: secondaryButton };

type ButtonProps = { variant?: Variant } & Omit<React.ComponentProps<"button">, "className">;

export function Button({ variant = "primary", type = "button", ...button }: ButtonProps) {
  return <button {...button} type={type} className={look[variant]} />;
}

type LinkProps = { variant?: Variant } & Omit<React.ComponentProps<typeof Link>, "className">;

// A link that looks like a button.
export function ButtonLink({ variant = "primary", ...link }: LinkProps) {
  return <Link {...link} className={look[variant]} />;
}
