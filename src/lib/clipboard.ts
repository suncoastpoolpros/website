/**
 * Copy text to the clipboard. When the browser refuses (permissions, an
 * insecure origin, an older Safari), the text is offered in a prompt to copy
 * by hand, unless `prompt: false` (when it is already on screen to select).
 * Resolves true when it went to the clipboard.
 */
export const copyText = async (text: string, { prompt = true }: { prompt?: boolean } = {}): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (prompt) window.prompt('Copy the link:', text);
    return false;
  }
};
