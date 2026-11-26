<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue';
import { router } from '@inertiajs/vue3';
import Icon from '../UI/Icon.vue';
import { trapTabKey } from '../../Utils/focusTrap';

/**
 * "Go to…": type a few letters of a page's name and press Enter to open it,
 * instead of hunting through the sidebar. The app passes the pages the
 * person may open (`items`), each with where it lives (`context`, shown
 * under it and searched too). Every word typed must appear in the name,
 * the context or the item's `keywords`. With `searchHref`, the last option
 * hands the words to the app's full search.
 *
 *   items: [{ label: 'My Payslips', href: '/my/payslips', icon: 'documentText', context: 'Payroll', keywords: 'pay' }]
 */
const props = defineProps({
    open: { type: Boolean, default: false },
    items: { type: Array, required: true },
    placeholder: { type: String, default: 'Go to a page…' },
    // (query) => URL of the full search for those words; null for none.
    searchHref: { type: Function, default: null },
    searchLabel: { type: String, default: 'Search for' },
});

const emit = defineEmits(['close']);

const query = ref('');
const active = ref(0);
const panel = ref(null);
const input = ref(null);
const listId = useId();
const LIMIT = 50;

const words = computed(() => query.value.toLowerCase().split(/\s+/).filter(Boolean));

const matches = computed(() => {
    if (!words.value.length) {
        return props.items.slice(0, LIMIT);
    }

    const scored = props.items
        .map((item) => {
            const label = item.label.toLowerCase();
            const haystack = `${label} ${(item.context ?? '').toLowerCase()} ${(item.keywords ?? '').toLowerCase()}`;
            if (!words.value.every((word) => haystack.includes(word))) return null;

            // A name with a word starting with what was typed comes first, then one
            // containing it; ties keep the app's order (its own pages first).
            const first = words.value[0];
            const score = label.split(/[\s&·-]+/).some((word) => word.startsWith(first)) ? 0 : label.includes(first) ? 1 : 2;
            return { item, score };
        })
        .filter(Boolean)
        .sort((a, b) => a.score - b.score);

    return scored.slice(0, LIMIT).map(({ item }) => item);
});

const options = computed(() => {
    const list = matches.value.map((item) => ({ ...item, kind: 'page' }));

    if (props.searchHref && words.value.length) {
        list.push({ kind: 'search', label: `${props.searchLabel} “${query.value.trim()}”`, href: props.searchHref(query.value.trim()), icon: 'search' });
    }

    return list;
});

const optionId = (index) => `${listId}-option-${index}`;

watch(query, () => (active.value = 0));

let returnFocus = null;

watch(
    () => props.open,
    async (open) => {
        if (!open) {
            returnFocus?.focus?.();
            return;
        }
        returnFocus = document.activeElement;
        query.value = '';
        active.value = 0;
        await nextTick();
        input.value?.focus();
    },
);

const scrollActiveIntoView = async () => {
    await nextTick();
    document.getElementById(optionId(active.value))?.scrollIntoView({ block: 'nearest' });
};

const go = (option) => {
    if (!option) return;
    emit('close');
    router.visit(option.href);
};

const onKeydown = (event) => {
    trapTabKey(event, panel.value);

    if (event.key === 'Escape') {
        event.preventDefault();
        emit('close');
    } else if (event.key === 'ArrowDown' && options.value.length) {
        event.preventDefault();
        active.value = (active.value + 1) % options.value.length;
        scrollActiveIntoView();
    } else if (event.key === 'ArrowUp' && options.value.length) {
        event.preventDefault();
        active.value = (active.value - 1 + options.value.length) % options.value.length;
        scrollActiveIntoView();
    } else if (event.key === 'Enter') {
        event.preventDefault();
        go(options.value[active.value]);
    }
};
</script>

<template>
    <Teleport to="body">
        <Transition enter-active-class="transition duration-150" enter-from-class="opacity-0" leave-active-class="transition duration-100" leave-to-class="opacity-0">
            <div v-if="open" class="fixed inset-0 z-dialog flex items-start justify-center p-4 pt-[12vh]" @keydown="onKeydown">
                <div class="fixed inset-0 bg-black/50 backdrop-blur-[2px]" aria-hidden="true" @click="emit('close')" />

                <div
                    ref="panel"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Go to a page"
                    class="relative flex max-h-[70vh] w-full max-w-xl animate-pop flex-col overflow-hidden rounded-lg bg-surface shadow-modal motion-reduce:animate-none"
                >
                    <div class="flex items-center gap-3 border-b border-border px-4">
                        <Icon name="search" class="shrink-0 text-text-muted" />
                        <input
                            ref="input"
                            v-model="query"
                            type="text"
                            role="combobox"
                            aria-autocomplete="list"
                            :aria-expanded="options.length > 0"
                            :aria-controls="listId"
                            :aria-activedescendant="options.length ? optionId(active) : undefined"
                            :placeholder="placeholder"
                            autocomplete="off"
                            spellcheck="false"
                            class="h-14 min-w-0 flex-1 border-0 bg-transparent text-base text-text placeholder:text-text-muted focus:ring-0 focus:outline-none"
                        />
                        <kbd class="hidden rounded border border-border px-1.5 py-0.5 text-2xs text-text-muted sm:inline">Esc</kbd>
                    </div>

                    <ul v-if="options.length" :id="listId" role="listbox" aria-label="Pages" class="overflow-y-auto p-2">
                        <li
                            v-for="(option, index) in options"
                            :id="optionId(index)"
                            :key="`${option.kind}-${option.href}`"
                            role="option"
                            :aria-selected="index === active"
                            class="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2"
                            :class="[index === active ? 'bg-info-bg' : '', option.kind === 'search' ? 'mt-1 border-t border-border pt-3' : '']"
                            @mousemove="active = index"
                            @click="go(option)"
                        >
                            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface-muted text-link" aria-hidden="true">
                                <Icon :name="option.icon || 'arrowRight'" size="sm" />
                            </span>
                            <span class="min-w-0 flex-1">
                                <span class="block truncate text-sm font-medium text-text">{{ option.label }}</span>
                                <span v-if="option.context" class="block truncate text-xs text-text-muted">{{ option.context }}</span>
                            </span>
                            <Icon v-if="index === active" name="arrowRight" size="sm" class="shrink-0 text-link" aria-hidden="true" />
                        </li>
                    </ul>

                    <p v-else class="px-4 py-8 text-center text-sm text-text-muted" role="status">No page matches “{{ query.trim() }}”.</p>

                    <p class="hidden border-t border-border bg-surface-muted px-4 py-2 text-2xs text-text-muted sm:block">
                        <kbd class="font-sans font-semibold">↑</kbd> <kbd class="font-sans font-semibold">↓</kbd> to move ·
                        <kbd class="font-sans font-semibold">Enter</kbd> to open ·
                        <kbd class="font-sans font-semibold">Esc</kbd> to close
                    </p>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>
