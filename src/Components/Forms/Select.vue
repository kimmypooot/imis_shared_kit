<script setup>
import { useDescribedBy } from '../../Utils/fieldDescriptions';

const props = defineProps({
    modelValue: {
        type: [String, Number],
        default: '',
    },
    id: {
        type: String,
        required: true,
    },
    options: {
        type: Array,
        default: () => [],
        /**
         * [{ value, label, disabled? }] or groups [{ label, options: [...], disabled? }].
         * A disabled option shows but can't be picked (say why in its label);
         * the browser greys it out, which reads the same everywhere, unlike colour.
         */
    },
    invalid: {
        type: Boolean,
        default: false,
    },
    required: {
        type: Boolean,
        default: false,
    },
    placeholder: {
        type: String,
        default: null,
    },
    disabled: {
        type: Boolean,
        default: false,
    },
});

defineEmits(['update:modelValue']);

const describedBy = useDescribedBy(() => props.id);
</script>

<template>
    <select
        :id="id"
        :value="modelValue"
        :required="required"
        :aria-invalid="invalid"
        :aria-describedby="describedBy"
        :disabled="disabled"
        class="block w-full form-control px-3 py-2"
        @change="$emit('update:modelValue', $event.target.value)"
    >
        <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
        <template v-for="option in options" :key="option.value ?? option.label">
            <!-- { label, options: [...] } renders as an optgroup. -->
            <optgroup v-if="option.options" :label="option.label" :disabled="option.disabled">
                <option v-for="child in option.options" :key="child.value" :value="child.value" :disabled="child.disabled">{{ child.label }}</option>
            </optgroup>
            <option v-else :value="option.value" :disabled="option.disabled">{{ option.label }}</option>
        </template>
        <!-- Or write <option> / <optgroup> children yourself; they follow any `options`. -->
        <slot />
    </select>
</template>
