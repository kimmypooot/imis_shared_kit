<script setup>
import { computed, useId } from 'vue';
import Icon from '../UI/Icon.vue';
import { useDescribes } from '../../Utils/fieldDescriptions';

/**
 * A field's error. With `for` (the field's id) it also describes the field,
 * so the message is read again when someone returns to it.
 */
const props = defineProps({
    message: {
        type: String,
        default: '',
    },
    for: {
        type: String,
        default: null,
    },
});

const ownId = useId();

useDescribes(computed(() => (props.message ? props.for : null)), ownId);
</script>

<template>
    <p v-if="message" :id="ownId" data-input-error class="mt-1 flex items-center gap-1 text-sm text-danger-fg" role="alert">
        <Icon name="exclamation" size="sm" class="shrink-0" aria-hidden="true" />
        <span>{{ message }}</span>
    </p>
</template>
