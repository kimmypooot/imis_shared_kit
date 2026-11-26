<script setup>
import Icon from './Icon.vue';

/**
 * Where a request is on its way: each step done, the one it's at now (and
 * with whom), any it was returned or stopped at, and those still to come.
 * The app works the steps out on the server; this only draws them. Across
 * on wider screens, down on phones.
 *
 *   trail: {
 *     summary: 'Waiting for the Head of Agency since Nov 20.' | null,
 *     steps: [{ label: 'Supervisor', state: 'done' | 'current' | 'returned' | 'declined' | 'upcoming', detail: 'J. Cruz · Nov 18' | null }],
 *   }
 */
defineProps({
    trail: { type: Object, required: true },
    label: { type: String, default: 'Progress' },
});

const marks = {
    done: { icon: 'check', circle: 'bg-success text-white', line: 'bg-success', text: 'text-text', state: 'done' },
    current: { icon: null, circle: 'bg-primary text-white ring-4 ring-info-bg', line: 'bg-border', text: 'text-link font-semibold', state: 'in progress' },
    returned: { icon: 'exclamation', circle: 'bg-warning text-white', line: 'bg-border', text: 'text-warning-fg font-semibold', state: 'returned' },
    declined: { icon: 'close', circle: 'bg-danger text-white', line: 'bg-border', text: 'text-danger-fg font-semibold', state: 'stopped here' },
    upcoming: { icon: null, circle: 'border-2 border-dashed border-border-strong bg-surface text-text-muted', line: 'bg-border', text: 'text-text-muted', state: 'not yet' },
};
const mark = (state) => marks[state] ?? marks.upcoming;
</script>

<template>
    <div>
        <p v-if="trail.summary" class="mb-4 text-sm text-text">{{ trail.summary }}</p>

        <ol :aria-label="label" class="flex flex-col gap-0 sm:flex-row sm:gap-0">
            <li
                v-for="(step, index) in trail.steps"
                :key="`${index}-${step.label}`"
                class="relative flex gap-3 pb-5 last:pb-0 sm:flex-1 sm:flex-col sm:items-center sm:gap-2 sm:pb-0 sm:text-center"
                :aria-current="step.state === 'current' ? 'step' : undefined"
            >
                <!-- The line to the next step: down on phones, across on wider screens. -->
                <span
                    v-if="index < trail.steps.length - 1"
                    class="absolute top-8 bottom-0 left-[0.9375rem] w-0.5 sm:top-[0.9375rem] sm:right-[-50%] sm:bottom-auto sm:left-1/2 sm:h-0.5 sm:w-auto"
                    :class="mark(step.state).line"
                    aria-hidden="true"
                />

                <span
                    class="relative z-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums"
                    :class="mark(step.state).circle"
                    aria-hidden="true"
                >
                    <Icon v-if="mark(step.state).icon" :name="mark(step.state).icon" size="sm" />
                    <span v-else-if="step.state === 'current'" class="h-2.5 w-2.5 rounded-full bg-white" />
                    <template v-else>{{ index + 1 }}</template>
                </span>

                <span class="min-w-0 pt-1 sm:px-2 sm:pt-0">
                    <span class="block text-sm" :class="mark(step.state).text">
                        {{ step.label }}<span class="sr-only"> ({{ mark(step.state).state }})</span>
                    </span>
                    <span v-if="step.detail" class="mt-0.5 block text-xs text-text-muted">{{ step.detail }}</span>
                </span>
            </li>
        </ol>
    </div>
</template>
