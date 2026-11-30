<script setup>
import { computed } from 'vue';
import Icon from '../UI/Icon.vue';

/**
 * The password rules in force (System Settings → Security), as the server
 * describes them. Shown under a "new password" field.
 *
 * Each requirement is a string, or `{ rule, label, value }`. Pass the
 * `password` being typed (and the `currentPassword`, where there is one)
 * and the rules it can check here tick off as they are met: `min` (value =
 * length), `letters_numbers`, `mixed_case`, `symbols` and `not_current`.
 * Others (a string, `history`, `breach`) are checked when saving and keep
 * a plain dot. The server remains the authority.
 */
const props = defineProps({
    id: { type: String, default: undefined },
    requirements: { type: Array, default: () => [] },
    /** The new password as typed; null leaves the list unchecked. */
    password: { type: String, default: null },
    currentPassword: { type: String, default: null },
});

// The same tests as Laravel's Password rule. `not_current` can only be
// checked where the current password is asked for.
const checks = {
    min: (password, requirement) => [...password].length >= (requirement.value ?? 0),
    letters_numbers: (password) => /\p{L}/u.test(password) && /\p{N}/u.test(password),
    mixed_case: (password) => /\p{Ll}/u.test(password) && /\p{Lu}/u.test(password),
    symbols: (password) => /[\p{Z}\p{S}\p{P}]/u.test(password),
    not_current: (password, requirement, current) => current !== '' && password !== current,
};

const checkable = (rule) => props.password !== null && !!checks[rule] && (rule !== 'not_current' || props.currentPassword !== null);

const items = computed(() =>
    props.requirements.map((requirement) => {
        const item = typeof requirement === 'string' ? { label: requirement } : requirement;
        const canCheck = checkable(item.rule);
        const met = canCheck && props.password !== '' && checks[item.rule](props.password, item, props.currentPassword);

        return { label: item.label, checkable: canCheck, met };
    }),
);
</script>

<template>
    <div v-if="requirements.length" :id="id" class="mt-2 text-xs text-text-muted">
        <p>Your password needs:</p>
        <ul class="mt-1 space-y-1">
            <li v-for="item in items" :key="item.label" class="flex items-center gap-2 transition-colors duration-200" :class="item.met ? 'font-medium text-success-fg' : ''">
                <Icon v-if="item.met" name="checkCircle" size="xs" class="shrink-0 animate-pop motion-reduce:animate-none" />
                <span
                    v-else-if="item.checkable"
                    class="inline-block h-3 w-3 shrink-0 rounded-full border-[1.5px] border-current opacity-60"
                    aria-hidden="true"
                />
                <span v-else class="mx-1 inline-block h-1 w-1 shrink-0 rounded-full bg-current" aria-hidden="true" />
                <span>{{ item.label }}</span>
                <span v-if="item.checkable" class="sr-only">{{ item.met ? '(met)' : '(not yet)' }}</span>
            </li>
        </ul>
    </div>
</template>
