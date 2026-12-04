<script setup>
import { computed, ref, watch } from 'vue';
import { VueDatePicker } from '@vuepic/vue-datepicker';
import Icon from '../UI/Icon.vue';
import '@vuepic/vue-datepicker/dist/main.css';
import { parseDateText, parseMonthText, parseTimeText, parseDateTimeText, formatModelValue } from '../../Utils/dateText';

/**
 * A calendar picker for a date (`yyyy-MM-dd`), a month (`yyyy-MM`), a time
 * (`HH:mm`) or a date and time (`yyyy-MM-ddTHH:mm`): the same strings a native
 * <input type="date|month|time|datetime-local"> holds, so it drops in where
 * one was. You can also type the value ("Dec 4, 2026", "2026-12-04",
 * "12/04/2026", "8:30 AM"); what can't be read as one is flagged, never
 * guessed. Themed from the design tokens, so it follows the dark theme. Use
 * it through TextInput (`type="date"`, `"month"`, `"time"`, `"datetime-local"`)
 * for a labelled field, or on its own where the page draws the label.
 */
const props = defineProps({
    modelValue: { type: String, default: '' },
    id: { type: String, default: undefined },
    // 'date', 'month', 'time' or 'datetime-local'.
    type: { type: String, default: 'date' },
    min: { type: String, default: null },
    max: { type: String, default: null },
    // Where the calendar opens while there is no value (a date, or a month for a month picker),
    // e.g. the person's current birthday when correcting it.
    startDate: { type: String, default: null },
    required: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    invalid: { type: Boolean, default: false },
    clearable: { type: Boolean, default: false },
    placeholder: { type: String, default: null },
    ariaLabel: { type: String, default: null },
    ariaDescribedby: { type: String, default: null },
});

const emit = defineEmits(['update:modelValue']);

const KINDS = {
    date: { model: 'yyyy-MM-dd', display: 'MMM d, yyyy', parse: parseDateText, hint: 'a date such as Dec 4, 2026 or 2026-12-04', placeholder: 'Select a date' },
    month: { model: 'yyyy-MM', display: 'MMMM yyyy', parse: parseMonthText, hint: 'a month such as December 2026 or 2026-12', placeholder: 'Select a month' },
    time: { model: 'HH:mm', display: 'h:mm a', parse: parseTimeText, hint: 'a time such as 8:30 AM or 14:05', placeholder: 'Select a time' },
    'datetime-local': { model: "yyyy-MM-dd'T'HH:mm", display: 'MMM d, yyyy h:mm a', parse: parseDateTimeText, hint: 'a date and time such as Dec 4, 2026 8:30 AM', placeholder: 'Select a date and time' },
};
const kind = computed(() => KINDS[props.type] ?? KINDS.date);
const isTime = computed(() => props.type === 'time');
const isDateTime = computed(() => props.type === 'datetime-local');

const value = computed({
    get: () => props.modelValue || null,
    set: (next) => {
        badText.value = false;
        emit('update:modelValue', next ?? '');
    },
});

// A month min/max ("2026-03") is read as its first day.
const asDate = (bound) => (bound ? (bound.length === 7 ? `${bound}-01` : bound) : undefined);
const start = computed(() => (props.startDate ? asDate(props.startDate) : undefined));

// What was typed, flagged when it can't be read as the kind of value this field takes.
const badText = ref(false);
let typed = '';
let typedParsed = null;
// The value when the field was entered: typing "2026-02-30" passes through "2026-02-3", so a
// final text that can't be read puts this back rather than leaving the partial one.
let before = '';
const onFocus = () => {
    before = props.modelValue;
    typed = '';
    typedParsed = null;
};
const onText = (event, parsed) => {
    typed = typeof event === 'string' ? event : (event?.target?.value ?? '');
    typedParsed = parsed;
    if (!typed.trim()) {
        badText.value = false;
    }
};
// A typed value that reads as one is kept when you press Enter or leave the field: a time or
// date-and-time otherwise waits for the Select button.
const commitTyped = () => {
    if (typedParsed instanceof Date) {
        const next = formatModelValue(typedParsed, props.type);
        if (next !== props.modelValue) {
            value.value = next;
        }
    }
};
const onBlur = () => {
    commitTyped();
    if (typed.trim() !== '' && typedParsed === null) {
        badText.value = true;
        if (props.modelValue !== before) {
            emit('update:modelValue', before);
        }
    }
};
watch(() => props.modelValue, () => {
    typed = '';
});

const isInvalid = computed(() => props.invalid || badText.value);
</script>

<template>
    <div class="csc-dp">
        <VueDatePicker
            v-model="value"
            :input-attrs="{ id, required, clearable, state: isInvalid ? false : undefined, autocomplete: 'off' }"
            :model-type="kind.model"
            :formats="{ input: kind.display }"
            :text-input="{ format: kind.parse, enterSubmit: true, tabSubmit: true, applyOnBlur: true }"
            :month-picker="type === 'month'"
            :time-picker="isTime"
            :time-config="{ enableTimePicker: isTime || isDateTime, is24: false }"
            :min-date="asDate(min)"
            :max-date="asDate(max)"
            :start-date="start"
            :disabled="disabled"
            :placeholder="placeholder ?? kind.placeholder"
            :aria-labels="{ input: ariaLabel ?? undefined }"
            :config="{ closeOnAutoApply: true }"
            :auto-apply="!isTime && !isDateTime"
            teleport="body"
            :dark="false"
            :aria-describedby="ariaDescribedby"
            @text-input="onText"
            @text-submit="commitTyped"
            @focus="onFocus"
            @blur="onBlur"
        >
            <template #input-icon>
                <span class="dp--input-icons" style="display: flex; width: auto; height: auto"><Icon :name="isTime ? 'clock' : 'calendar'" size="sm" class="text-text-muted" aria-hidden="true" /></span>
            </template>
        </VueDatePicker>
        <p v-if="badText" class="mt-1 text-xs text-danger-fg" role="alert">Enter {{ kind.hint }}.</p>
    </div>
</template>
