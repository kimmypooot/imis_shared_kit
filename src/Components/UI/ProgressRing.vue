<script setup>
import { computed } from 'vue';

/**
 * A progress ring: ProgressBar's round sibling, for a spot too small for a
 * bar (beside a button, on a file chip) such as an upload being sent.
 * With `value` (0 to `max`, 100 by default) it is determinate and the arc
 * glides round to it; without one it is indeterminate and turns like the
 * Spinner (holding still under "reduce motion"). `showValue` prints the
 * percentage in the middle (sizes md and lg). `label` is what screen readers
 * hear. Tones follow the shared palette, like ProgressBar.
 *
 * `status` ends it: 'success' closes the ring in green and draws a check
 * inside with a small pop, 'error' closes it in red and draws a cross with a
 * shake. Under "reduce motion" the mark simply appears.
 */
const props = defineProps({
    value: { type: Number, default: null },
    /** What `value` counts up to. */
    max: { type: Number, default: 100 },
    label: { type: String, default: 'Progress' },
    showValue: { type: Boolean, default: false },
    tone: { type: String, default: 'primary', validator: (value) => ['primary', 'success', 'warning', 'danger'].includes(value) },
    size: { type: String, default: 'md', validator: (value) => ['sm', 'md', 'lg'].includes(value) },
    status: { type: String, default: null, validator: (value) => value === null || ['success', 'error'].includes(value) },
});

const RADIUS = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const strokes = { primary: 'text-primary', success: 'text-success', warning: 'text-warning', danger: 'text-danger' };
const sizes = { sm: 'h-5 w-5', md: 'h-10 w-10', lg: 'h-16 w-16' };
const valueText = { sm: 'hidden', md: 'text-2xs', lg: 'text-xs' };
const marks = { success: 'M15.5 25.5l6.5 6.5 13-13.5', error: 'M18 18l14 14M32 18L18 32' };

const finished = computed(() => props.status !== null);
const determinate = computed(() => finished.value || props.value !== null);
const percent = computed(() => {
    if (finished.value) {
        return 100;
    }

    return props.max > 0 ? Math.min(100, Math.max(0, ((props.value ?? 0) / props.max) * 100)) : 0;
});
const offset = computed(() => CIRCUMFERENCE * (1 - percent.value / 100));
const arcClass = computed(() => strokes[props.status === 'success' ? 'success' : props.status === 'error' ? 'danger' : props.tone]);
const wrapperMotion = computed(() => ({ success: 'animate-pop', error: 'animate-shake' })[props.status] ?? '');
</script>

<template>
    <span
        :key="status ?? 'progress'"
        role="progressbar"
        :aria-label="label || undefined"
        :aria-valuemin="determinate ? 0 : undefined"
        :aria-valuemax="determinate ? 100 : undefined"
        :aria-valuenow="determinate ? Math.round(percent) : undefined"
        class="relative inline-flex shrink-0 items-center justify-center motion-reduce:animate-none"
        :class="[sizes[size], wrapperMotion]"
    >
        <svg class="h-full w-full" viewBox="0 0 50 50" fill="none" aria-hidden="true">
            <g class="origin-center -rotate-90 [transform-box:fill-box]">
                <circle cx="25" cy="25" :r="RADIUS" stroke="currentColor" stroke-width="5" class="text-surface-muted" />
                <circle
                    v-if="determinate"
                    cx="25"
                    cy="25"
                    :r="RADIUS"
                    stroke="currentColor"
                    stroke-width="5"
                    stroke-linecap="round"
                    class="transition-[stroke-dashoffset,color] duration-500 ease-standard motion-reduce:transition-none"
                    :class="arcClass"
                    :stroke-dasharray="CIRCUMFERENCE"
                    :stroke-dashoffset="offset"
                />
                <circle
                    v-else
                    cx="25"
                    cy="25"
                    :r="RADIUS"
                    stroke="currentColor"
                    stroke-width="5"
                    stroke-linecap="round"
                    class="origin-center animate-spin [transform-box:fill-box] [animation-duration:1.6s] motion-reduce:animate-none"
                    :class="arcClass"
                    style="stroke-dasharray: 90 150"
                />
            </g>
            <path
                v-if="finished"
                :d="marks[status]"
                pathLength="1"
                stroke="currentColor"
                stroke-width="5"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-dasharray="1"
                class="animate-draw motion-reduce:animate-none"
                :class="arcClass"
            />
        </svg>
        <span v-if="showValue && determinate && !finished" class="absolute font-semibold text-text tabular-nums" :class="valueText[size]" aria-hidden="true">
            {{ Math.round(percent) }}%
        </span>
    </span>
</template>
