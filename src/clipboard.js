/**
 * Copy text to the clipboard (M10).
 *
 * The modern API (navigator.clipboard) only works on secure pages and can be refused by the browser,
 * so if it is missing or rejects we fall back to a hidden textarea and document.execCommand('copy').
 * Resolves to true if either way worked, false if both were blocked. Never throws.
 */
export async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Blocked or not allowed here. Try the fallback below.
  }
  return legacyCopy(text);
}

function legacyCopy(text) {
  const previouslyFocused = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.setAttribute('aria-hidden', 'true');
  field.style.position = 'fixed';
  field.style.top = '0';
  field.style.left = '-9999px';
  field.style.opacity = '0';

  document.body.appendChild(field);
  let copied = false;
  try {
    field.select();
    field.setSelectionRange(0, text.length);
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(field);
    // Give focus back so keyboard users are not dropped at the top of the page.
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') previouslyFocused.focus();
  }
  return copied;
}
