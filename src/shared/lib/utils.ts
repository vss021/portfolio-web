import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merges Tailwind classes, letting later ones win. */
export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));

/** "📚 My App!" → "my-app" (mirrors the backend's slugify). */
export const slugify = (text: string): string =>
  text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 63);

/**
 * Builds multipart form data: skips undefined, stringifies booleans/numbers,
 * appends files only when present.
 */
export const toFormData = (
  values: Record<string, string | number | boolean | null | undefined>,
  files: Record<string, File | null | undefined> = {},
): FormData => {
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null) continue;
    form.append(key, typeof value === "string" ? value : String(value));
  }
  for (const [key, file] of Object.entries(files)) {
    if (file) form.append(key, file);
  }
  return form;
};

export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};
