<script setup>
import Icon from './Icon.vue';

/**
 * Summary tiles that double as filters: each shows a count with its icon,
 * and clicking one shows only those rows ("Filed", "For review"…). The
 * chosen tile is outlined and says it is pressed. For tiles that only
 * report a figure, use StatTile.
 *
 *   <FilterTiles v-model="filter" label="Filter applications"
 *       :options="[{ value: 'pending', label: 'For review', count: 2, icon: 'clock', tone: 'warning' }]" />
 */
defineProps({
    modelValue: { type: [String, Number, Boolean], default: null },
    options: { type: Array, required: true /** [{ value, label, count, icon, tone? }] */ },
    // Names the group for screen readers ("Filter applications").
    label: { type: String, required: true },
});

defineEmits(['update:modelValue']);

const chips = {
    primary: 'bg-info-bg text-link',
    success: 'bg-success-bg text-success-fg',
    warning: 'bg-warning-bg text-warning-fg',
    danger: 'bg-danger-bg text-danger-fg',
    neutral: 'bg-surface-muted text-text-muted',
};
</script>

<template>
    <div class="grid grid-cols-2 gap-4 lg:grid-cols-4" role="group" :aria-label="label">
        <button
            v-for="option in options"
            :key="String(option.value)"
            type="button"
            class="group flex items-center gap-3.5 rounded-lg border bg-surface p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            :class="option.value === modelValue ? 'border-primary ring-1 ring-primary' : 'border-border'"
            :aria-pressed="option.value === modelValue"
            @click="$emit('update:modelValue', option.value)"
        >
            <span
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-md transition-transform duration-200 group-hover:scale-105"
                :class="chips[option.tone ?? 'primary'] ?? chips.primary"
                aria-hidden="true"
            >
                <Icon :name="option.icon" />
            </span>
            <span class="min-w-0">
                <span class="block text-xl leading-none font-semibold text-text tabular-nums">{{ option.count }}</span>
                <span class="mt-1 block text-xs text-text-muted">{{ option.label }}</span>
            </span>
        </button>
    </div>
</template>
