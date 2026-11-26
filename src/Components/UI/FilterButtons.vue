<script setup>
/**
 * A row of toggle buttons that picks one view of a list ("Pending",
 * "Approved"…). The chosen one is filled; each says whether it is pressed,
 * and an optional count follows its label. For panels that swap whole
 * content, use Tabs instead.
 *
 *   <FilterButtons v-model="status" label="Status" :options="[{ value: 'pending', label: 'Pending', count: 3 }]" />
 *
 * variant: "buttons" (default; in a Card's actions), "pills" (rounded
 * chips with a count badge, above a list on its own), or "segmented"
 * (a compact bordered switch between two or three views).
 * An option with `disabled: true` can't be picked (e.g. a count of 0),
 * unless it is the one already chosen.
 */
const props = defineProps({
    modelValue: { type: [String, Number, Boolean], default: null },
    options: { type: Array, required: true /** [{ value, label, count?, disabled? }] */ },
    // Names the group for screen readers ("Status", "Show").
    label: { type: String, required: true },
    variant: { type: String, default: 'buttons', validator: (value) => ['buttons', 'pills', 'segmented'].includes(value) },
});

defineEmits(['update:modelValue']);

const hasCount = (option) => option.count !== undefined && option.count !== null;

const groupClass = {
    buttons: 'flex flex-wrap gap-1',
    pills: 'flex flex-wrap items-center gap-2',
    segmented: 'inline-flex rounded-md border border-border-strong p-0.5',
};

const buttonClass = {
    buttons: 'rounded-md px-3 py-1.5 text-sm font-medium',
    pills: 'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm disabled:opacity-50',
    segmented: 'rounded-sm px-3 py-1.5 text-sm font-medium',
};

const stateClass = (chosen) =>
    ({
        buttons: chosen ? 'bg-primary text-white' : 'text-text hover:bg-surface-muted',
        pills: chosen ? 'border-primary bg-primary font-medium text-white' : 'border-border bg-surface text-text-muted hover:border-primary/40 hover:text-text',
        segmented: chosen ? 'bg-primary text-white' : 'text-text-muted hover:text-text',
    })[props.variant];
</script>

<template>
    <div :class="groupClass[variant]" role="group" :aria-label="label">
        <button
            v-for="option in options"
            :key="String(option.value)"
            type="button"
            class="transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            :class="[buttonClass[variant], stateClass(option.value === modelValue)]"
            :aria-pressed="option.value === modelValue"
            :disabled="option.disabled && option.value !== modelValue"
            @click="$emit('update:modelValue', option.value)"
        >
            {{ option.label }}
            <template v-if="hasCount(option)">
                <span
                    v-if="variant === 'pills'"
                    class="rounded-full px-1.5 text-xs tabular-nums"
                    :class="option.value === modelValue ? 'bg-white/20' : 'bg-surface-muted'"
                >{{ option.count }}</span>
                <span v-else class="tabular-nums">({{ option.count }})</span>
            </template>
        </button>
    </div>
</template>
