<script setup>
import { Link } from '@inertiajs/vue3';
import UserAvatar from './UserAvatar.vue';

/**
 * The person column of a table: their photo (or initials), their name
 * (a link when `href` is given) and one muted line under it, such as
 * "Position · Office". Every list of people uses it, so they all read
 * the same way. The default slot adds anything else under the name.
 */
defineProps({
    name: { type: String, required: true },
    photoUrl: { type: String, default: null },
    href: { type: String, default: null },
    subtitle: { type: String, default: null },
});
</script>

<template>
    <div class="flex items-center gap-3">
        <UserAvatar :name="name" :photo-url="photoUrl" size="sm" />
        <div class="min-w-0">
            <Link v-if="href" :href="href" class="font-medium text-link hover:underline">{{ name }}</Link>
            <span v-else class="font-medium text-text">{{ name }}</span>
            <div v-if="subtitle" class="text-xs text-text-muted">{{ subtitle }}</div>
            <slot />
        </div>
    </div>
</template>
