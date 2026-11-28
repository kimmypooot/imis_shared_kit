<script setup>
import Icon from './Icon.vue';

/**
 * The "nothing here yet" state. By default it draws a blank record card
 * (a tilted sheet with empty lines, a second sheet behind it) with the
 * icon in a badge at its corner, so an empty screen reads as "a page
 * waiting to be filled" rather than a bare line of text. `compact` keeps
 * the small icon-in-a-circle for tight spots (menus, side panels, small
 * cards). The default slot sits under the description for extras such as
 * chips or a short list; the `action` slot holds a button.
 */
defineProps({
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        default: null,
    },
    icon: {
        type: String,
        default: null,
    },
    compact: {
        type: Boolean,
        default: false,
    },
});
</script>

<template>
    <div v-if="compact" class="flex flex-col items-center gap-2 px-4 py-8 text-center">
        <span v-if="icon" class="mb-1 flex h-12 w-12 animate-pop items-center justify-center rounded-full bg-info-bg text-link ring-8 ring-info-bg/50 motion-reduce:animate-none" aria-hidden="true">
            <Icon :name="icon" size="md" />
        </span>
        <p class="text-sm font-medium text-text">{{ title }}</p>
        <p v-if="description" class="max-w-sm text-sm text-text-muted">{{ description }}</p>
        <slot />
        <div v-if="$slots.action" class="mt-2">
            <slot name="action" />
        </div>
    </div>

    <div v-else class="flex flex-col items-center px-4 py-10 text-center">
        <div class="relative mb-6 h-28 w-40 motion-safe:animate-rise" aria-hidden="true">
            <div class="absolute inset-0 translate-x-3 translate-y-2 rotate-6 rounded-xl border border-border bg-surface-muted" />
            <div class="absolute inset-0 -rotate-3 overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
                <div class="flex items-center gap-1.5 bg-primary/10 px-3 py-2">
                    <span class="h-1.5 w-10 rounded-full bg-primary/50" />
                    <span class="ml-auto h-1.5 w-6 rounded-full bg-primary/30" />
                </div>
                <div class="space-y-2.5 px-3 py-3">
                    <div v-for="row in 3" :key="row" class="flex items-center gap-2">
                        <span class="h-1.5 w-6 rounded-full bg-border-strong/60" />
                        <span class="h-1.5 flex-1 rounded-full border-t border-dashed border-border-strong" />
                        <span class="h-1.5 w-4 rounded-full bg-border" />
                    </div>
                </div>
            </div>
            <span class="absolute -bottom-3 -right-3 flex h-11 w-11 items-center justify-center rounded-full bg-info-bg text-link shadow-sm ring-4 ring-surface motion-safe:animate-pop">
                <Icon :name="icon || 'documentText'" size="md" />
            </span>
        </div>

        <p class="text-base font-semibold text-text">{{ title }}</p>
        <p v-if="description" class="mt-1 max-w-md text-sm text-text-muted">{{ description }}</p>
        <div v-if="$slots.default" class="mt-5">
            <slot />
        </div>
        <div v-if="$slots.action" class="mt-4">
            <slot name="action" />
        </div>
    </div>
</template>
