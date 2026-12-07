import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// Merge Tailwind class names, letting later classes win over conflicting
// earlier ones (used by the shadcn/ui components in src/Components/ui/).
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
