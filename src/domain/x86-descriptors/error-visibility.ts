/**
 * Which validation message to show. A "must be hex" style error is shown only
 * after the user has typed in the form (dirty). Submitting a pristine form
 * still fails loudly, with the `required` message instead of a hex error.
 */
export function visibleError(dirty: boolean, error: string, required: string): string {
  if (error === "") return "";
  return dirty ? error : required;
}
