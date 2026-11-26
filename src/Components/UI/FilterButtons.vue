<script setup>
/**
 * A row of toggle buttons that picks one view of a list ("Pending",
 * "Approved"…), usually in a Card's actions. The chosen one is filled;
 * each says whether it is pressed, and an optional count follows its label.
 * For panels that swap whole content, use Tabs instead.
 *
 *   <FilterButtons v-model="status" label="Status" :options="[{ value: 'pending', label: 'Pending', count: 3 }]" />
 */
defineProps({
    modelValue: { type: [String, Number, Boolean], default: null },
    options: { type: Array, required: true /** [{ value, label, count? }] */ },
    // Names the group for screen readers ("Status", "Show").
    label: { type: String, required: true },
});

defineEmits(['update:modelValue']);
</script>

<template>
    <div class="flex flex-wrap gap-1" role="group" :aria-label="label">
        <button
            v-for="option in options"
            :key="String(option.value)"
            type="button"
            class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            :class="option.value === modelValue ? 'bg-primary text-white' : 'text-text hover:bg-surface-muted'"
            :aria-pressed="option.value === modelValue"
            @click="$emit('update:modelValue', option.value)"
        >
            {{ option.label }}<span v-if="option.count !== undefined && option.count !== null" class="tabular-nums"> ({{ option.count }})</span>
        </button>
    </div>
</template>
