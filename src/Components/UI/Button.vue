<script setup>
import { computed, nextTick, ref, watch } from 'vue';
import { Link } from '@inertiajs/vue3';
import Icon from './Icon.vue';
import Spinner from './Spinner.vue';

/**
 * The one button component for the app. Presentation/behavior only — it
 * must never know about users, roles, services, or any other future
 * business module. Pass `href` for navigation that should look like a
 * button: it renders an Inertia <Link>, or with `external` a plain <a>
 * opening in a new tab (system launches, printable forms). A disabled one
 * falls back to a disabled <button>, since links can't be disabled.
 *
 * It morphs with what it is doing: `loading` swaps the icon for a spinner
 * (and the label for `loadingText`, if given), `success` shows a check (and
 * `successText`) — pass a form's `recentlySuccessful` — and the button
 * eases to its new width instead of jumping. `expanded` makes it a toggle:
 * it sets aria-expanded and turns a chevron icon over. A changed `icon`
 * pops in. All of it stays still under "reduce motion".
 */
const props = defineProps({
    variant: {
        type: String,
        default: 'primary',
        validator: (value) => ['primary', 'secondary', 'outline', 'danger', 'success', 'ghost', 'link'].includes(value),
    },
    size: {
        type: String,
        default: 'md',
        validator: (value) => ['sm', 'md', 'lg'].includes(value),
    },
    type: {
        type: String,
        default: 'button',
    },
    href: {
        type: String,
        default: null,
    },
    /** With `href`: a full-page link in a new tab instead of an Inertia visit. */
    external: {
        type: Boolean,
        default: false,
    },
    disabled: {
        type: Boolean,
        default: false,
    },
    loading: {
        type: Boolean,
        default: false,
    },
    /** The label while `loading` ("Saving…"); the usual label stays when omitted. */
    loadingText: {
        type: String,
        default: null,
    },
    /** Just finished: a check takes the icon's place. Pass a form's `recentlySuccessful`. */
    success: {
        type: Boolean,
        default: false,
    },
    /** The label while `success` ("Saved"); the usual label stays when omitted. */
    successText: {
        type: String,
        default: null,
    },
    /** A show/hide toggle: sets aria-expanded and turns a chevron icon over. Null for an ordinary button. */
    expanded: {
        type: Boolean,
        default: null,
    },
    /** An icon name (see Icon) shown before the label. Hidden while loading, where the spinner takes its place. */
    icon: {
        type: String,
        default: null,
    },
    /** An icon name shown after the label (a menu chevron, a forward arrow). */
    iconRight: {
        type: String,
        default: null,
    },
    /** Icon-only button: pass an accessible label since there is no visible text. */
    iconOnly: {
        type: Boolean,
        default: false,
    },
});

const isDisabled = computed(() => props.disabled || props.loading);
const asLink = computed(() => props.href && !isDisabled.value);

const variantClasses = {
    primary: 'ripple bg-primary text-white shadow-sheen hover:bg-primary-hover',
    secondary: 'border border-border bg-surface text-text shadow-xs hover:border-border-strong/60 hover:bg-surface-muted',
    // Toolbar actions (Refresh, Export): quieter than primary, still branded.
    outline: 'border border-primary/40 bg-surface text-link hover:bg-primary hover:text-white',
    danger: 'ripple bg-danger text-white shadow-sheen hover:bg-danger-hover',
    // Legacy "Add …" / "Save" actions were green.
    success: 'ripple bg-success text-white shadow-sheen hover:bg-success-hover',
    ghost: 'text-text hover:bg-surface-muted',
    link: 'text-link hover:text-primary-hover underline-offset-2 hover:underline',
};

const sizeClasses = computed(() => {
    const touch = 'max-sm:min-h-11';

    if (props.variant === 'link') return { sm: 'gap-1.5 text-xs', md: 'gap-2 text-sm', lg: 'gap-2 text-base' }[props.size];
    if (props.iconOnly) return { sm: `p-1.5 text-xs ${touch} max-sm:min-w-11`, md: `p-2 text-sm ${touch} max-sm:min-w-11`, lg: `p-2.5 text-base ${touch} max-sm:min-w-11` }[props.size];

    return { sm: `gap-1.5 px-3 py-1.5 text-xs ${touch}`, md: `gap-2 px-4 py-2 text-sm ${touch}`, lg: `gap-2 px-5 py-2.5 text-base ${touch}` }[props.size];
});

/** Starts the press ripple at the pointer (filled variants only; a CSS animation, so it needs no cleanup). */
const startRipple = (event) => {
    const el = event.currentTarget;

    if (!el.classList.contains('ripple') || isDisabled.value) return;

    const box = el.getBoundingClientRect();
    el.style.setProperty('--ripple-x', `${event.clientX - box.left}px`);
    el.style.setProperty('--ripple-y', `${event.clientY - box.top}px`);
    el.removeAttribute('data-rippling');
    void el.offsetWidth;
    el.setAttribute('data-rippling', '');
};

const iconSize = computed(() => (props.size === 'lg' ? 'md' : 'sm'));

/** A trailing forward arrow ("Continue →") slides a step ahead on hover, pointing the way. */
const nudgeClass = computed(() =>
    /(arrow|chevron)-right/.test(props.iconRight ?? '') ? 'transition-transform duration-200 ease-standard group-hover/btn:translate-x-0.5 motion-reduce:transition-none' : null,
);

/** What the button is doing: its content is swapped (and faded in) when this changes. */
const phase = computed(() => (props.loading ? 'loading' : props.success ? 'success' : 'idle'));

/** A chevron turns over while the toggle is open. */
const turnClass = (name) =>
    props.expanded !== null && /^chevron-?(down|up)$/i.test(name ?? '')
        ? ['transition-transform duration-200 ease-standard motion-reduce:transition-none', props.expanded ? 'rotate-180' : null]
        : null;

/**
 * The button eases from its old width to the new one when its content
 * changes (a longer "Saving…", a shorter "Saved"), instead of jumping.
 * The Web Animations API leaves nothing behind once it ends.
 */
const button = ref(null);
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
watch(
    phase,
    async () => {
        const el = button.value;
        if (!el?.animate || reducedMotion()) return;

        const from = el.getBoundingClientRect().width;
        await nextTick();
        const to = el.getBoundingClientRect().width;
        if (Math.abs(from - to) >= 1) {
            // Clipped only while it eases, so a wider label never spills out mid-way.
            el.style.overflow = 'hidden';
            const easing = el.animate([{ width: `${from}px` }, { width: `${to}px` }], { duration: 200, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
            const unclip = () => el.style.removeProperty('overflow');
            easing.onfinish = unclip;
            easing.oncancel = unclip;
        }
    },
    { flush: 'pre' },
);

const classes = computed(() => [
    'group/btn inline-flex items-center justify-center rounded-md font-medium transition duration-150 ease-standard active:scale-[0.97] motion-reduce:active:scale-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:active:scale-100',
    variantClasses[props.variant],
    sizeClasses.value,
]);
</script>

<template>
    <!-- A Transition plays only when its child's key changes, never on first paint: a changed icon pops, new content fades in. What leaves is hidden at once. -->
    <a v-if="asLink && external" :href="href" target="_blank" rel="noopener noreferrer" :class="classes" @pointerdown="startRipple">
        <Transition enter-active-class="motion-safe:animate-pop" leave-active-class="hidden">
            <Icon v-if="icon" :key="icon" :name="icon" :size="iconSize" />
        </Transition>
        <slot />
        <Icon v-if="iconRight" :name="iconRight" :size="iconSize" :class="nudgeClass" />
    </a>
    <Link v-else-if="asLink" :href="href" :class="classes" @pointerdown="startRipple">
        <Transition enter-active-class="motion-safe:animate-pop" leave-active-class="hidden">
            <Icon v-if="icon" :key="icon" :name="icon" :size="iconSize" />
        </Transition>
        <slot />
        <Icon v-if="iconRight" :name="iconRight" :size="iconSize" :class="nudgeClass" />
    </Link>
    <button
        v-else
        ref="button"
        :type="type"
        :disabled="isDisabled"
        :aria-busy="loading"
        :aria-expanded="expanded === null ? undefined : expanded"
        :class="classes"
        @pointerdown="startRipple"
    >
        <!-- gap-[inherit]: the size's gap carries through to the content. -->
        <Transition enter-active-class="motion-safe:animate-fade-in" leave-active-class="hidden">
            <span :key="phase" class="inline-flex items-center gap-[inherit]">
                <template v-if="phase === 'loading'">
                    <Spinner size="sm" label="" />
                    <template v-if="loadingText">{{ loadingText }}</template>
                    <slot v-else />
                </template>
                <template v-else-if="phase === 'success'">
                    <Icon name="check" :size="iconSize" class="motion-safe:animate-pop" />
                    <template v-if="successText">{{ successText }}</template>
                    <slot v-else />
                </template>
                <template v-else>
                    <Transition enter-active-class="motion-safe:animate-pop" leave-active-class="hidden">
                        <Icon v-if="icon" :key="icon" :name="icon" :size="iconSize" :class="turnClass(icon)" />
                    </Transition>
                    <slot />
                    <Icon v-if="iconRight" :name="iconRight" :size="iconSize" :class="[nudgeClass, turnClass(iconRight)]" />
                </template>
            </span>
        </Transition>
    </button>
</template>
