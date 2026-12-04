<script setup>
import { computed } from 'vue';
import Icon from '../UI/Icon.vue';
import DatePicker from './DatePicker.vue';
import HelperText from './HelperText.vue';
import InputError from './InputError.vue';
import { useDescribedBy } from '../../Utils/fieldDescriptions';

/**
 * Label + input + helper text + error in one. Pass `error` (e.g.
 * `form.errors.name`) to mark the field invalid and show the message under
 * it; `helperText` is shown while there is no error. `type="date"` and
 * `type="month"`, `"time"` and `"datetime-local"` show the DatePicker instead of
 * the browser's own, with the same `yyyy-MM-dd` / `yyyy-MM` / `HH:mm` /
 * `yyyy-MM-ddTHH:mm` value. `startDate` is where its calendar opens while empty.
 */
const props = defineProps({
    modelValue: {
        type: [String, Number],
        default: '',
    },
    id: {
        type: String,
        required: true,
    },
    label: {
        type: String,
        required: true,
    },
    type: {
        type: String,
        default: 'text',
    },
    autocomplete: {
        type: String,
        default: 'off',
    },
    required: {
        type: Boolean,
        default: false,
    },
    autofocus: {
        type: Boolean,
        default: false,
    },
    invalid: {
        type: Boolean,
        default: false,
    },
    error: {
        type: String,
        default: null,
    },
    helperText: {
        type: String,
        default: null,
    },
    disabled: {
        type: Boolean,
        default: false,
    },
    // Optional Icon name shown inside the field, before the text.
    icon: {
        type: String,
        default: null,
    },
    // Values offered as you type (a native datalist); any other value is still allowed.
    suggestions: {
        type: Array,
        default: () => [],
    },
    // Native constraints, passed to the <input>: decimals need `step` (e.g. "0.01"),
    // or the browser rejects them as invalid.
    min: {
        type: [String, Number],
        default: null,
    },
    max: {
        type: [String, Number],
        default: null,
    },
    step: {
        type: [String, Number],
        default: null,
    },
    maxlength: {
        type: [String, Number],
        default: null,
    },
    placeholder: {
        type: String,
        default: null,
    },
    startDate: {
        type: String,
        default: null,
    },
});

defineEmits(['update:modelValue']);

const usesPicker = computed(() => ['date', 'month', 'time', 'datetime-local'].includes(props.type));
const isInvalid = computed(() => props.invalid || !!props.error);
const describedBy = useDescribedBy(() => props.id);
</script>

<template>
    <div>
        <label :for="id" class="block text-sm font-medium text-text">{{ label }}</label>
        <div class="relative mt-1">
            <Icon
                v-if="icon"
                :name="icon"
                size="sm"
                class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <DatePicker
                v-if="usesPicker"
                :id="id"
                :model-value="String(modelValue ?? '')"
                :type="type"
                :min="min === null ? null : String(min)"
                :max="max === null ? null : String(max)"
                :required="required"
                :disabled="disabled"
                :invalid="isInvalid"
                :placeholder="placeholder"
                :start-date="startDate"
                :aria-label="label"
                :aria-describedby="describedBy"
                @update:model-value="$emit('update:modelValue', $event)"
            />
            <input
                v-else
                :id="id"
                :type="type"
                :value="modelValue"
                :autocomplete="autocomplete"
                :required="required"
                :autofocus="autofocus"
                :aria-invalid="isInvalid"
                :aria-describedby="describedBy"
                :disabled="disabled"
                :list="suggestions.length ? `${id}-suggestions` : undefined"
                :min="min ?? undefined"
                :max="max ?? undefined"
                :step="step ?? undefined"
                :maxlength="maxlength ?? undefined"
                :placeholder="placeholder ?? undefined"
                class="block w-full form-control px-3 py-2"
                :class="{ 'pl-9': icon }"
                @input="$emit('update:modelValue', $event.target.value)"
            />
        </div>
        <datalist v-if="suggestions.length" :id="`${id}-suggestions`">
            <option v-for="suggestion in suggestions" :key="suggestion" :value="suggestion" />
        </datalist>
        <HelperText v-if="helperText && !error" :id="`${id}-helper`" :for="id">{{ helperText }}</HelperText>
        <InputError :message="error" :for="id" />
    </div>
</template>
