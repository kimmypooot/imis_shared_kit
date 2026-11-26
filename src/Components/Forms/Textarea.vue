<script setup>
/**
 * A multi-line field styled like TextInput. Other attributes (placeholder,
 * disabled, class…) pass to the <textarea>. With `maxlength` the browser
 * stops at the limit and a running count shows under the field.
 */
import { computed } from 'vue';
import { useDescribedBy } from '../../Utils/fieldDescriptions';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    modelValue: {
        type: String,
        default: '',
    },
    id: {
        type: String,
        required: true,
    },
    rows: {
        type: Number,
        default: 3,
    },
    invalid: {
        type: Boolean,
        default: false,
    },
    required: {
        type: Boolean,
        default: false,
    },
    maxlength: {
        type: Number,
        default: null,
    },
});

defineEmits(['update:modelValue']);

// It grows with its text (field-sizing: content) from `rows` lines up to max-h-80;
// browsers without field-sizing keep the fixed `rows` height.
const minHeight = computed(() => `calc(${props.rows} * 1.25rem + 1rem + 2px)`);

const describedBy = useDescribedBy(() => props.id, () => (props.maxlength ? `${props.id}-count` : null));
</script>

<template>
    <div v-if="maxlength">
        <textarea
            v-bind="$attrs"
            :id="id"
            :value="modelValue"
            :rows="rows"
            :maxlength="maxlength"
            :required="required"
            :aria-invalid="invalid"
            :aria-describedby="describedBy"
            class="block max-h-80 w-full field-sizing-content form-control px-3 py-2 text-text shadow-xs transition-colors hover:border-primary/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-focus-ring"
            :style="{ minHeight: minHeight }"
            @input="$emit('update:modelValue', $event.target.value)"
        ></textarea>
        <p :id="`${id}-count`" class="mt-1 text-right text-xs text-text-muted tabular-nums">{{ (modelValue ?? '').length }} / {{ maxlength }}</p>
    </div>
    <textarea
        v-else
        v-bind="$attrs"
        :id="id"
        :value="modelValue"
        :rows="rows"
        :required="required"
        :aria-invalid="invalid"
        :aria-describedby="describedBy"
        class="block max-h-80 w-full field-sizing-content form-control px-3 py-2 text-text shadow-xs transition-colors hover:border-primary/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-focus-ring"
            :style="{ minHeight: minHeight }"
        @input="$emit('update:modelValue', $event.target.value)"
    ></textarea>
</template>
