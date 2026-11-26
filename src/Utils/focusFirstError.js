import { router } from '@inertiajs/vue3';

const CONTROL = 'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])';
const visible = (element) => element.offsetParent !== null || element.getClientRects().length > 0;

/** The open dialog on top, if any: its errors are the ones to show. */
const topDialog = () => [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].filter(visible).at(-1) ?? null;

/** The field an error message belongs to: the first control in its wrapper, a few levels up at most. */
const controlFor = (message) => {
    let wrapper = message.parentElement;

    for (let level = 0; wrapper && level < 3; level++, wrapper = wrapper.parentElement) {
        const control = [...wrapper.querySelectorAll(CONTROL)].find(visible);
        if (control) return control;
    }

    return null;
};

/**
 * After a submit the server rejected, take the person to the first problem:
 * the first field marked invalid (`aria-invalid="true"`) or the first error
 * message (InputError), whichever comes first on the page, inside the open
 * dialog if there is one. The field is focused and scrolled to the middle
 * of the screen, so its message is in view. Returns whether it found one.
 *
 * @param {ParentNode} [root]
 */
export function focusFirstError(root) {
    if (document.querySelector('[role="alertdialog"]')) {
        return false;
    }

    const scope = root ?? topDialog() ?? document;
    const first = [...scope.querySelectorAll('[aria-invalid="true"], [data-input-error]')].find(visible);
    if (!first) {
        return false;
    }

    const control = first.matches('[data-input-error]') ? controlFor(first) : first;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    (control ?? first).scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    control?.focus({ preventScroll: true });

    return true;
}

/**
 * Calls focusFirstError after every Inertia visit that comes back with
 * validation errors, once the form has drawn them. Install it once, in the
 * app's shell; returns the function that removes it.
 */
export function focusFirstErrorAfterInvalidSubmits() {
    return router.on('error', () => {
        requestAnimationFrame(() => requestAnimationFrame(() => focusFirstError()));
    });
}
