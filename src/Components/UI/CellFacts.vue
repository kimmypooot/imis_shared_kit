<script setup>
import { computed } from 'vue';

/**
 * Several labelled figures stacked in one table cell, each label on its
 * own line above its value ("Government:" / "26 yrs 8 mos"), so a wide
 * table fits the page without scrolling sideways. Facts without a value
 * are left out; with none at all, `empty` shows instead.
 *
 * facts: [{ label, value, note? }]  // note: a smaller muted line under the value
 * wrap: let long values (office names) wrap; figures stay on one line.
 */
const props = defineProps({
    facts: { type: Array, required: true },
    empty: { type: String, default: '—' },
    wrap: { type: Boolean, default: false },
});

const shown = computed(() => props.facts.filter((fact) => fact.value !== null && fact.value !== undefined && fact.value !== ''));
</script>

<template>
    <dl v-if="shown.length" class="space-y-1.5 text-xs">
        <div v-for="fact in shown" :key="fact.label">
            <dt class="text-2xs text-text-muted">{{ fact.label }}:</dt>
            <dd class="text-text" :class="{ 'whitespace-nowrap': !wrap }">{{ fact.value }}</dd>
            <dd v-if="fact.note" class="text-2xs text-text-muted">{{ fact.note }}</dd>
        </div>
    </dl>
    <span v-else class="text-text-muted">{{ empty }}</span>
</template>
