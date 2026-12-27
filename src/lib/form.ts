/** What the student typed in a form's field, without the spaces around it; "" when it is empty. */
export function field(form: FormData, name: string): string {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
}

/** A whole number from a field, or NaN. */
export const wholeNumber = (form: FormData, name: string): number => parseInt(field(form, name), 10);
