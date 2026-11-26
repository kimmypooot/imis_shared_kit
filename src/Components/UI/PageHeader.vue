<script setup>
import { computed } from 'vue';
import { Link, usePage } from '@inertiajs/vue3';
import Breadcrumbs from '../Navigation/Breadcrumbs.vue';
import Icon from './Icon.vue';

const props = defineProps({
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        default: null,
    },
    breadcrumbs: {
        type: Array,
        default: () => [],
    },
    /**
     * The "How does this work?" link to the guide article for this page:
     * `{ href, title }`. Left out, it comes from the app's shared `help`
     * page prop (IMIS works it out per page); `false` hides it.
     */
    help: {
        type: [Object, Boolean],
        default: undefined,
    },
});

const page = usePage();
const helpLink = computed(() => (props.help === undefined ? page.props.help : props.help) || null);
</script>

<template>
    <!-- Legacy IMIS ".pagetitle": bold navy title, breadcrumb underneath. No accent bar: the navy title carries the page on its own. -->
    <div class="mb-6">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <h1 class="text-xl font-semibold text-link sm:text-2xl">{{ title }}</h1>
                <Breadcrumbs v-if="breadcrumbs.length" :items="breadcrumbs" class="mt-1" />
                <p v-if="description" class="mt-2 max-w-3xl text-sm text-text-muted">{{ description }}</p>
            </div>

            <div v-if="$slots.actions || helpLink" class="flex flex-wrap items-center gap-2 sm:shrink-0">
                <Link
                    v-if="helpLink"
                    :href="helpLink.href"
                    class="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-link hover:bg-info-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring print:hidden"
                >
                    <Icon name="help" size="sm" />
                    How does this work?
                    <span v-if="helpLink.title" class="sr-only">(User guide: {{ helpLink.title }})</span>
                </Link>
                <slot name="actions" />
            </div>
        </div>

        <div v-if="$slots.default" class="mt-3">
            <slot />
        </div>
    </div>
</template>
