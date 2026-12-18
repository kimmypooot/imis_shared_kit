<script setup>
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import { useDescribedBy } from '../../Utils/fieldDescriptions';

/**
 * A Select you can type into: the list narrows as you type, Up/Down/Enter/Escape work,
 * and the picked option's label shows when it is closed. Same props as the shared
 * Select (modelValue, options [{ value, label, disabled? }], placeholder, required,
 * invalid, disabled), so one replaces the other. The list is teleported to <body>, so a
 * dialog or a scrolling card cannot clip it.
 */
const props = defineProps({
    modelValue: { type: [String, Number], default: '' },
    id: { type: String, required: true },
    options: { type: Array, required: true },
    placeholder: { type: String, default: null },
    required: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    /** Typing is the value: the list only suggests (names and banks not seen before are allowed). */
    allowCustom: { type: Boolean, default: false },
    maxlength: { type: [String, Number], default: undefined },
    emptyText: { type: String, default: 'No match' },
});

const emit = defineEmits(['update:modelValue']);
defineOptions({ inheritAttrs: false });

const describedBy = useDescribedBy(() => props.id);
const listId = `cb-list-${useId()}`;
const input = ref(null);
const open = ref(false);
const query = ref('');
const active = ref(0);
const box = ref({ top: 0, left: 0, width: 0, up: false });

const selected = computed(() => props.options.find((o) => String(o.value) === String(props.modelValue)));
const shown = computed(() => {
    if (props.allowCustom) return props.modelValue ?? '';
    return open.value ? query.value : (selected.value?.label ?? '');
});
const filtered = computed(() => {
    const q = (props.allowCustom ? String(props.modelValue ?? '') : query.value).trim().toLowerCase();

    return q ? props.options.filter((o) => `${o.label} ${o.value}`.toLowerCase().includes(q)) : props.options;
});

function place() {
    const r = input.value.getBoundingClientRect();
    const up = window.innerHeight - r.bottom < 240 && r.top > 240;
    box.value = { top: up ? r.top : r.bottom, left: r.left, width: r.width, up };
}

async function show() {
    if (props.disabled || open.value) return;
    query.value = '';
    open.value = true;
    active.value = Math.max(0, filtered.value.findIndex((o) => String(o.value) === String(props.modelValue)));
    place();
    await nextTick();
    document.getElementById(`${listId}-${active.value}`)?.scrollIntoView({ block: 'nearest' });
}

const close = () => { open.value = false; };

function choose(option) {
    if (!option || option.disabled) return;
    emit('update:modelValue', option.value);
    close();
}

function type(event) {
    query.value = event.target.value;
    if (props.allowCustom) emit('update:modelValue', query.value);
    active.value = 0;
    if (!open.value) { open.value = true; place(); }
}

function move(step) {
    if (!open.value) return show();
    const n = filtered.value.length;
    if (!n) return;
    active.value = (active.value + step + n) % n;
    nextTick(() => document.getElementById(`${listId}-${active.value}`)?.scrollIntoView({ block: 'nearest' }));
}

function key(event) {
    if (event.key === 'ArrowDown') { event.preventDefault(); move(1); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); move(-1); }
    else if (event.key === 'Enter' && open.value) { event.preventDefault(); choose(filtered.value[active.value]); }
    else if (event.key === 'Escape' && open.value) { event.stopPropagation(); close(); }
}

const panelStyle = computed(() => ({
    left: `${box.value.left}px`,
    // At least as wide as the field, wider when an option is longer, never past the screen's edge.
    minWidth: `${box.value.width}px`,
    maxWidth: `${Math.max(box.value.width, window.innerWidth - box.value.left - 8)}px`,
    ...(box.value.up ? { bottom: `${window.innerHeight - box.value.top + 4}px` } : { top: `${box.value.top + 4}px` }),
}));

const reposition = () => open.value && place();
watch(open, (isOpen) => {
    const method = isOpen ? 'addEventListener' : 'removeEventListener';
    window[method]('scroll', reposition, true);
    window[method]('resize', reposition);
});
onBeforeUnmount(() => {
    window.removeEventListener('scroll', reposition, true);
    window.removeEventListener('resize', reposition);
});
</script>

<template>
    <div class="relative" :class="$attrs.class">
        <input
            :id="id"
            ref="input"
            type="text"
            role="combobox"
            autocomplete="off"
            :value="shown"
            :placeholder="selected ? undefined : placeholder"
            :maxlength="maxlength"
            :required="required && (allowCustom ? !modelValue : !selected)"
            :disabled="disabled"
            :aria-invalid="invalid"
            :aria-describedby="describedBy"
            :aria-expanded="open"
            :aria-controls="listId"
            :aria-label="$attrs['aria-label']"
            :aria-activedescendant="open && filtered.length ? `${listId}-${active}` : undefined"
            aria-autocomplete="list"
            class="block w-full form-control py-2 pl-3 pr-9"
            @focus="show"
            @click="show"
            @input="type"
            @keydown="key"
            @blur="close"
        >
        <svg class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m19.5 8.25-7.5 7.5-7.5-7.5" stroke-linecap="round" stroke-linejoin="round" /></svg>

        <Teleport to="body">
            <ul
                v-if="open"
                :id="listId"
                role="listbox"
                class="fixed z-tooltip w-max max-h-60 overflow-auto rounded-md border border-border bg-surface py-1 text-sm shadow-lg"
                :style="panelStyle"
            >
                <li
                    v-for="(option, i) in filtered"
                    :id="`${listId}-${i}`"
                    :key="option.value"
                    role="option"
                    :aria-selected="String(option.value) === String(modelValue)"
                    :aria-disabled="option.disabled || undefined"
                    class="cursor-pointer px-3 py-2"
                    :class="[i === active ? 'bg-brand text-white' : 'text-text', option.disabled ? 'cursor-not-allowed opacity-50' : '', String(option.value) === String(modelValue) && i !== active ? 'font-semibold' : '']"
                    @mousedown.prevent="choose(option)"
                    @mousemove="active = i"
                >{{ option.label }}</li>
                <li v-if="!filtered.length" class="px-3 py-2 text-text-muted">{{ emptyText }}</li>
            </ul>
        </Teleport>
    </div>
</template>
