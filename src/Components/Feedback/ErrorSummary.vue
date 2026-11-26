<script setup>
import { computed } from 'vue';
import Icon from '../UI/Icon.vue';

/**
 * For long forms: after a rejected submit, one box at the top lists what
 * needs fixing, so nobody scrolls around hunting for red text. Pass the
 * form's `errors`; each distinct message shows once. The fields keep their
 * own messages too, and the shell moves the cursor to the first of them.
 */
const props = defineProps({
    errors: { type: Object, default: () => ({}) },
    title: { type: String, default: null },
});

const messages = computed(() => [...new Set(Object.values(props.errors ?? {}).flat().filter(Boolean))]);
const heading = computed(
    () => props.title ?? (messages.value.length === 1 ? 'Fix 1 thing before submitting' : `Fix these ${messages.value.length} things before submitting`),
);
</script>

<template>
    <div v-if="messages.length" class="rounded-lg border border-danger-border bg-danger-bg p-4" role="alert" aria-live="assertive">
        <p class="flex items-center gap-2 text-sm font-semibold text-danger-fg">
            <Icon name="exclamation" size="sm" aria-hidden="true" />
            {{ heading }}
        </p>
        <ul class="mt-2 list-disc space-y-1 pl-6 text-sm text-text marker:text-danger-fg">
            <li v-for="message in messages" :key="message">{{ message }}</li>
        </ul>
    </div>
</template>
