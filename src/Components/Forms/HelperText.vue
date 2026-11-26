<script setup>
import { computed, useId } from 'vue';
import { useDescribes } from '../../Utils/fieldDescriptions';

/**
 * A short hint under a field ("Attach: medical certificate"). With `for`
 * (the field's id) screen readers read it when the field is focused; the
 * kit's TextInput, Select and Textarea pick it up on their own.
 */
const props = defineProps({
    id: {
        type: String,
        default: null,
    },
    for: {
        type: String,
        default: null,
    },
});

const generatedId = useId();
const ownId = computed(() => props.id ?? generatedId);

useDescribes(() => props.for, ownId);
</script>

<template>
    <p :id="ownId" class="mt-1 text-xs text-text-muted">
        <slot />
    </p>
</template>
