import { onBeforeUnmount, onMounted, toValue } from 'vue';
import { router } from '@inertiajs/vue3';
import { confirm, hasDialogHost } from './useDialog';

/**
 * Don't lose someone's unsaved work. While a guarded form has changes,
 * leaving the page asks first:
 *
 *   - following a link or `router.visit` to another page shows the kit's
 *     "Leave without saving?" dialog, and carries on only if they agree;
 *   - closing the tab or reloading shows the browser's own warning.
 *
 * `source` is an Inertia form (its `isDirty` is read), a ref, or a getter:
 *
 *   const form = useForm({ … });
 *   useUnsavedChanges(form);
 *   useUnsavedChanges(() => Object.values(dirty).some(Boolean), { message: 'You have unsaved PDS changes.' });
 *
 * Several forms on one page (System Settings) share one listener, so a visit
 * asks once, with the message of the first form that has changes.
 *
 * Saving is never blocked: only GET visits are checked, and a successful
 * Inertia form submit clears `isDirty` on its own. Prefetching on hover,
 * partial reloads (`only` / `except`, e.g. a live preview) and background
 * (`async`) visits keep the page and its forms, so they pass through too.
 *
 * The browser's Back button is not intercepted: Inertia restores the earlier
 * page from history without a visit event to cancel.
 *
 * @param {object|import('vue').MaybeRefOrGetter<boolean>} source
 * @param {{ title?: string, message?: string }} [options]
 */
export function useUnsavedChanges(source, options = {}) {
    const guard = {
        title: options.title ?? 'Leave without saving?',
        message: options.message ?? 'You have unsaved changes on this page. If you leave now, they will be lost.',
        isDirty: () => {
            const value = toValue(source);
            return Boolean(value !== null && typeof value === 'object' && 'isDirty' in value ? value.isDirty : value);
        },
    };

    onMounted(() => register(guard));
    onBeforeUnmount(() => unregister(guard));
}

const guards = new Set();
let removeBeforeListener = null;
let leaving = false;
let asking = false;

const firstDirty = () => (leaving ? undefined : [...guards].find((guard) => guard.isDirty()));

const keepsThisPage = (visit) =>
    visit.method !== 'get' || visit.prefetch || visit.async || visit.only?.length > 0 || visit.except?.length > 0 || visit.reset?.length > 0;

const ask = ({ title, message }) =>
    hasDialogHost()
        ? confirm({ title, text: message, tone: 'danger', icon: 'warning', confirmText: 'Leave page', cancelText: 'Stay', focusCancel: true })
        : Promise.resolve(window.confirm(`${title}\n\n${message}`));

const onBefore = (event) => {
    const visit = event.detail.visit;
    const dirty = keepsThisPage(visit) ? undefined : firstDirty();
    if (!dirty) {
        return;
    }

    event.preventDefault();
    if (asking) {
        return;
    }

    asking = true;
    ask(dirty).then((confirmed) => {
        asking = false;
        if (!confirmed) {
            return;
        }

        leaving = true;
        router.visit(visit.url.href, {
            replace: visit.replace,
            preserveScroll: visit.preserveScroll,
            preserveState: visit.preserveState,
            onFinish: () => (leaving = false),
        });
    });
};

const onBeforeUnload = (event) => {
    if (!firstDirty()) {
        return;
    }
    event.preventDefault();
    event.returnValue = '';
};

const register = (guard) => {
    guards.add(guard);
    if (!removeBeforeListener) {
        window.addEventListener('beforeunload', onBeforeUnload);
        removeBeforeListener = router.on('before', onBefore);
    }
};

const unregister = (guard) => {
    guards.delete(guard);
    if (guards.size === 0 && removeBeforeListener) {
        window.removeEventListener('beforeunload', onBeforeUnload);
        removeBeforeListener();
        removeBeforeListener = null;
    }
};
