<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { router } from '@inertiajs/vue3';
import Icon from '../UI/Icon.vue';
import { trapTabKey } from '../../Utils/focusTrap';
import { registerDialogHost, toast, useDialog } from '../../Composables/useDialog';

/**
 * Renders useDialog()'s alert/confirm dialog and toast stack (the legacy
 * SweetAlert look: centered card, big status icon, navy confirm / red
 * cancel). Also turns the server's one-off flash messages into toasts, so
 * every "Saved." from a controller surfaces the same way.
 */
const { state, settle, dismissToast, holdToast, releaseToast } = useDialog();

const confirmRef = ref(null);
const cancelRef = ref(null);
const alertRef = ref(null);
let returnFocus = null;

const icons = {
    warning: { name: 'exclamation', ring: 'border-warning-border text-warning-fg bg-warning-bg' },
    success: { name: 'checkCircle', ring: 'border-success-border text-success-fg bg-success-bg' },
    error: { name: 'xCircle', ring: 'border-danger-border text-danger-fg bg-danger-bg' },
    info: { name: 'info', ring: 'border-info-border text-info-fg bg-info-bg' },
    question: { name: 'info', ring: 'border-info-border text-info-fg bg-info-bg' },
};

const confirmTone = { primary: 'bg-primary hover:bg-primary-hover', danger: 'bg-danger hover:bg-accent-hover', success: 'bg-success hover:opacity-90' };

watch(
    () => state.dialog,
    async (dialog) => {
        if (dialog) {
            returnFocus = document.activeElement;
            await nextTick();
            (dialog.focusCancel ? cancelRef.value : confirmRef.value)?.focus();
        } else {
            returnFocus?.focus?.();
        }
    },
);

const onKeydown = (event) => {
    if (state.dialog) trapTabKey(event, alertRef.value);

    if (event.key === 'Escape' && state.dialog) {
        event.stopPropagation();
        settle(false);
    }
};

// Server flash messages → toasts. A partial reload (a poll, a filter, a refresh
// button) keeps the previous flash in the page props, so each message carries an
// id and is shown once.
let removeListener;
let unregisterHost;
let lastFlashId = null;
onMounted(() => {
    unregisterHost = registerDialogHost();
    document.addEventListener('keydown', onKeydown, true);
    removeListener = router.on('success', (event) => {
        // Sign-in pages show their own status message inline.
        if (event.detail.page.component.startsWith('Auth/')) return;

        const flash = event.detail.page.props.flash ?? {};
        if (!flash.id || flash.id === lastFlashId) return;

        lastFlashId = flash.id;
        if (flash.status) toast.success(flash.status);
        if (flash.error) toast.error(flash.error);
    });
});

onBeforeUnmount(() => {
    unregisterHost?.();
    document.removeEventListener('keydown', onKeydown, true);
    removeListener?.();
});

// Each kind: a tinted icon badge and a short heading, so a toast reads at a glance.
const toastStyles = {
    success: { icon: 'checkCircle', title: 'Done', chip: 'bg-success-bg text-success-fg', bar: 'bg-success' },
    info: { icon: 'info', title: 'Notice', chip: 'bg-info-bg text-info-fg', bar: 'bg-info' },
    warning: { icon: 'exclamation', title: 'Heads up', chip: 'bg-warning-bg text-warning-fg', bar: 'bg-warning' },
    error: { icon: 'xCircle', title: 'Something went wrong', chip: 'bg-danger-bg text-danger-fg', bar: 'bg-danger' },
};
</script>

<template>
    <Teleport to="body">
        <!-- Alert / confirm -->
        <Transition enter-active-class="transition duration-150" enter-from-class="opacity-0 scale-95" leave-active-class="transition duration-100" leave-to-class="opacity-0">
            <div v-if="state.dialog" class="fixed inset-0 z-dialog flex items-center justify-center p-4">
                <div class="fixed inset-0 bg-black/50 backdrop-blur-xs" aria-hidden="true" @click="settle(false)" />
                <div
                    ref="alertRef"
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="dialog-title"
                    :aria-describedby="state.dialog.text ? 'dialog-text' : undefined"
                    class="relative w-full max-w-sm animate-pop rounded-lg bg-surface p-6 text-center shadow-modal motion-reduce:animate-none"
                >
                    <span
                        class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-4"
                        :class="icons[state.dialog.icon]?.ring ?? icons.info.ring"
                        aria-hidden="true"
                    >
                        <Icon :name="icons[state.dialog.icon]?.name ?? 'info'" size="lg" />
                    </span>
                    <h2 id="dialog-title" class="text-lg font-semibold text-text">{{ state.dialog.title }}</h2>
                    <p v-if="state.dialog.text" id="dialog-text" class="mt-2 text-sm whitespace-pre-line text-text-muted">{{ state.dialog.text }}</p>

                    <div class="mt-6 flex justify-center gap-3">
                        <button
                            ref="confirmRef"
                            type="button"
                            class="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
                            :class="confirmTone[state.dialog.tone] ?? confirmTone.primary"
                            @click="settle(true)"
                        >
                            <Icon name="check" size="sm" />
                            {{ state.dialog.confirmText }}
                        </button>
                        <button
                            v-if="state.dialog.showCancel"
                            ref="cancelRef"
                            type="button"
                            class="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2"
                            :class="state.dialog.focusCancel ? 'border border-border-strong bg-surface text-text hover:bg-surface-muted' : 'bg-danger text-white hover:bg-danger-hover'"
                            @click="settle(false)"
                        >
                            <Icon :name="state.dialog.focusCancel ? 'arrowLeft' : 'close'" size="sm" />
                            {{ state.dialog.cancelText }}
                        </button>
                    </div>
                </div>
            </div>
        </Transition>

        <!-- Toasts -->
        <div class="pointer-events-none fixed top-20 right-4 z-toast flex w-96 max-w-[calc(100vw-2rem)] flex-col gap-2" role="status" aria-live="polite">
            <TransitionGroup
                enter-active-class="transition duration-200 ease-out motion-reduce:transition-none"
                enter-from-class="translate-y-2 opacity-0"
                leave-active-class="transition duration-150 motion-reduce:transition-none"
                leave-to-class="opacity-0"
                move-class="transition duration-200 motion-reduce:transition-none"
            >
                <div
                    v-for="item in state.toasts"
                    :key="item.id"
                    class="pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-xl border border-border bg-surface p-3.5 pr-3 text-sm shadow-menu"
                    @mouseenter="holdToast(item.id)"
                    @mouseleave="releaseToast(item.id)"
                    @focusin="holdToast(item.id)"
                    @focusout="releaseToast(item.id)"
                >
                    <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" :class="toastStyles[item.type].chip" aria-hidden="true">
                        <Icon :name="toastStyles[item.type].icon" size="sm" />
                    </span>
                    <div class="min-w-0 flex-1 pt-0.5">
                        <p class="font-semibold text-text">{{ toastStyles[item.type].title }}</p>
                        <!-- **…** in a message marks its dynamic parts (names, numbers), shown bold; never as HTML. -->
                        <p class="mt-0.5 text-text-muted"><template v-for="(part, index) in String(item.message).split(/\*\*(.+?)\*\*/)" :key="index"><strong v-if="index % 2" class="font-semibold text-text">{{ part }}</strong><template v-else>{{ part }}</template></template></p>
                    </div>
                    <button
                        type="button"
                        class="shrink-0 rounded-md p-1 text-text-muted hover:bg-surface-muted hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        aria-label="Dismiss notification"
                        @click="dismissToast(item.id)"
                    >
                        <Icon name="close" size="sm" />
                    </button>
                    <!-- Time left before it closes: empties over the timeout, pauses while held. Errors stay, so have none. -->
                    <span
                        v-if="item.timeout"
                        :key="item.run"
                        class="absolute inset-x-0 bottom-0 h-1 origin-left animate-countdown motion-reduce:hidden"
                        :class="toastStyles[item.type].bar"
                        :style="{ animationDuration: `${item.timeout}ms`, animationPlayState: item.held ? 'paused' : 'running' }"
                        aria-hidden="true"
                    />
                </div>
            </TransitionGroup>
        </div>
    </Teleport>
</template>
