<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { Link, usePage } from '@inertiajs/vue3';
import Icon from '../UI/Icon.vue';
import Collapse from '../UI/Collapse.vue';

/**
 * The navy sidebar navigation shared by IMIS and the systems around it. What
 * differs per app comes in as props: `isPermitted` (who may see an entry —
 * IMIS checks permissions and flags), `badges` (counts keyed by an entry's
 * `badge`), `roots` (area roots matched exactly), `storageKey` (where open
 * groups are remembered) and `local` (shows `localOnly` groups).
 *
 * `items`: a mix of leaf entries ({ label, href, icon, permission? }), group
 * entries ({ group: label, icon?, items: [leaf, ...] }) and plain captions
 * ({ heading: label }, a label with nothing to show/hide, dropped between
 * top-level entries regardless of `variant`) — see Utils/navigation.js. A
 * group's own `items` may likewise hold a caption ({ caption: label }) to
 * break its children into named runs (Reports → Daily / For a period /
 * Analysis); it renders as a plain sub-label, never collapsed or linked.
 * `permission` may be a single string (must have it)
 * or an array (must have at least one). Leaf entries whose `permission`
 * the user lacks are hidden; a group with no visible children is hidden
 * entirely. This is UX only — every route is independently authorized
 * server-side regardless of what this component renders.
 *
 * `variant`:
 * - `portal`: navy sidebar, groups as plain headings.
 * - `admin`: the legacy NiceAdmin sidebar — white, with collapsible groups
 *   ("User Management", "System Administration") whose children are
 *   marked with a dot, expanded automatically when they hold the current
 *   page. A group may also hold sections ({ section: label, icon?, items })
 *   — collapsible categories one level down (Human Resources → Leave),
 *   opened the same way. The portal variant keeps its groups open under
 *   plain headings and collapses only the sections.
 *
 * `accordion` (admin variant only): opening a top-level group closes the
 * others, as the previous system did. `collapsed` (admin variant only)
 * shrinks it to an icon strip — labels drop, a group's icon opens a flyout
 * with its items beside the rail, closing on an outside click, Escape, a
 * pick, or `collapsed` turning false.
 */
const props = defineProps({
    items: {
        type: Array,
        required: true,
    },
    variant: {
        type: String,
        default: 'portal',
        validator: (value) => ['portal', 'admin'].includes(value),
    },
    /** (item) => boolean — whether this person may see the entry. UX only; routes authorize on their own. */
    isPermitted: { type: Function, default: () => true },
    /** Counts keyed by an entry's `badge` field. */
    badges: { type: Object, default: () => ({}) },
    /** Area roots: active only on an exact match, never as a prefix. */
    roots: { type: Array, default: () => ['/dashboard'] },
    /** localStorage key for the groups the person left open. */
    storageKey: { type: String, default: 'nav-open' },
    /** Running locally: `localOnly` groups (Developer) are shown. */
    local: { type: Boolean, default: false },
    /** Admin variant: one top-level group open at a time. */
    accordion: { type: Boolean, default: false },
    /** Admin variant: icon-only rail, groups open as a flyout instead of inline. */
    collapsed: { type: Boolean, default: false },
});

defineEmits(['navigate']);

const page = usePage();
const isPermitted = (item) => props.isPermitted(item);

/**
 * Normalizes `items` into a flat list of render entries — either
 * `{ type: 'link', ...leaf }` or `{ type: 'group', label, items }` — so
 * the template doesn't need to branch on shape, and groups with nothing
 * visible inside them are dropped rather than rendered as an empty header.
 * A `localOnly` group (Developer) shows only when the app runs locally.
 */
const groupChildren = (group) =>
    group.items.reduce((list, child) => {
        if (child.caption) {
            list.push({ type: 'caption', label: child.caption, key: `${group.group}/caption/${child.caption}` });

            return list;
        }

        if (!child.section) {
            if (isPermitted(child)) list.push({ type: 'link', ...child });

            return list;
        }

        const visible = child.items.filter(isPermitted).map((link) => ({ type: 'link', ...link }));
        if (!visible.length) return list;

        list.push({ type: 'section', label: child.section, icon: child.icon, key: `${group.group}/${child.section}`, items: visible });

        return list;
    }, []);

const entries = computed(() =>
    props.items.reduce((acc, item) => {
        if (item.heading) {
            acc.push({ type: 'heading', label: item.heading });

            return acc;
        }

        if (item.group) {
            const visible = item.localOnly && !props.local ? [] : groupChildren(item);

            if (visible.length) {
                acc.push({ type: 'group', label: item.group, icon: item.icon, items: visible });
            }

            return acc;
        }

        if (isPermitted(item)) {
            acc.push({ type: 'link', ...item });
        }

        return acc;
    }, []),
);

// A count on an entry (`badge` names a key of the shared `badges` prop);
// a group or section adds up its children, so it shows while collapsed.
const badgeCount = (entry) =>
    entry.items ? entry.items.reduce((sum, item) => sum + badgeCount(item), 0) : Number(props.badges?.[entry.badge] ?? 0);
const badgeText = (count) => (count > 99 ? '99+' : String(count));
const badgeClass = 'ml-auto min-w-[1.25rem] shrink-0 rounded-full bg-danger px-1.5 ring-2 ring-white/40 text-center text-2xs font-bold leading-5 text-white';

// Stable id for a portal group heading, so the group is labelled by it.
const groupId = (group) => `nav-group-${group.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

const currentPath = computed(() => page.url.split('?')[0]);

// Exact match for area roots (dashboards), prefix match otherwise — and
// only the most specific match is active, so /admin/hr/leave/types
// lights up Leave Types, not Leave Credits (/admin/hr/leave) as well.
const matches = (href) => currentPath.value === href || (!props.roots.includes(href) && currentPath.value.startsWith(`${href}/`));
const hrefsIn = (items) => items.flatMap((item) => (item.items ? hrefsIn(item.items) : item.href ? [item.href] : []));
const activeHref = computed(() =>
    hrefsIn(props.items)
        .filter(matches)
        .reduce((best, href) => (href.length > (best?.length ?? 0) ? href : best), null),
);
const isActive = (href) => href === activeHref.value;

// A group or section opens by itself when it holds the current page; a
// click overrides that until the next full page load.
const holdsActive = (entry) => entry.items.some((item) => (item.type === 'section' ? holdsActive(item) : isActive(item.href)));
// Groups the person left open are remembered per browser (only "open" is
// stored, so the group holding the current page still opens by itself).
const OPEN_KEY = props.storageKey;
const readOpen = () => {
    try {
        const saved = JSON.parse(window.localStorage.getItem(OPEN_KEY) ?? '[]');

        return Array.isArray(saved) ? Object.fromEntries(saved.map((key) => [key, true])) : {};
    } catch {
        return {};
    }
};
const expanded = reactive(readOpen());
const keyOf = (entry) => entry.key ?? entry.label;
const isExpanded = (entry) => expanded[keyOf(entry)] ?? holdsActive(entry);
// `topLevel`: this is one of the sidebar's own top-level groups, so `accordion`
// applies to it — not a section nested a level down inside a group.
const toggle = (entry, topLevel = false) => {
    const opening = !isExpanded(entry);

    if (topLevel && props.accordion && opening) {
        entries.value.filter((other) => other.type === 'group' && other !== entry).forEach((other) => {
            expanded[keyOf(other)] = false;
        });
    }

    expanded[keyOf(entry)] = opening;

    try {
        window.localStorage.setItem(OPEN_KEY, JSON.stringify(Object.keys(expanded).filter((key) => expanded[key])));
    } catch {
        // Storage unavailable — the toggle still works for this page.
    }
};
const sectionId = (section) => `nav-section-${section.key.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

// Collapsed rail: a group's icon opens one flyout beside it (fixed-positioned,
// teleported to <body> so the sidebar's own scroll clipping can't cut it off).
const railFlyout = ref(null);
const isRailOpen = (entry) => railFlyout.value?.key === keyOf(entry);
const toggleRailFlyout = (entry, event) => {
    if (isRailOpen(entry)) {
        railFlyout.value = null;

        return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    railFlyout.value = { key: keyOf(entry), top: rect.top, entry };
};
const closeRailFlyout = () => (railFlyout.value = null);

watch(() => props.collapsed, (collapsed) => {
    if (!collapsed) closeRailFlyout();
});

const onDocumentClick = (event) => {
    if (railFlyout.value && !event.target.closest('[data-rail-group], [data-rail-flyout]')) closeRailFlyout();
};
const onDocumentKeydown = (event) => {
    if (event.key === 'Escape') closeRailFlyout();
};

onMounted(() => {
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown);
    window.addEventListener('scroll', closeRailFlyout, true);
});
onBeforeUnmount(() => {
    document.removeEventListener('click', onDocumentClick);
    document.removeEventListener('keydown', onDocumentKeydown);
    window.removeEventListener('scroll', closeRailFlyout, true);
});

// A navy focus ring would vanish on the navy portal sidebar, so it gets a white one.
const linkClass = (href) => {
    return [
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring-on-dark',
        isActive(href) ? 'bg-white/15 text-white ring-1 ring-inset ring-white/15' : 'text-white/80 hover:bg-white/10 hover:text-white hover:ring-1 hover:ring-inset hover:ring-white/5',
    ];
};
</script>

<template>
    <nav class="flex flex-col gap-1 px-3" aria-label="Primary">
        <!-- Icon-only rail (admin only): captions drop, a group's icon opens a flyout with its items -->
        <template v-if="collapsed && variant === 'admin'">
            <template v-for="entry in entries" :key="entry.type === 'link' ? entry.href : entry.label">
                <Link
                    v-if="entry.type === 'link'"
                    :href="entry.href"
                    :title="entry.label"
                    :aria-label="entry.label"
                    class="relative mx-auto flex items-center justify-center rounded-md p-2.5 transition-colors duration-150 ease-standard motion-reduce:transition-none"
                    :class="linkClass(entry.href)"
                    :aria-current="isActive(entry.href) ? 'page' : undefined"
                    @click="$emit('navigate')"
                >
                    <Icon :name="entry.icon" size="md" />
                    <span v-if="badgeCount(entry)" class="absolute top-1 right-1 h-2 w-2 rounded-full bg-danger ring-2 ring-csc-blue" aria-hidden="true" />
                    <span v-if="badgeCount(entry)" class="sr-only"> {{ badgeText(badgeCount(entry)) }} {{ entry.badgeLabel ?? 'new' }}</span>
                </Link>

                <div v-else-if="entry.type === 'group'" data-rail-group class="relative">
                    <button
                        type="button"
                        :title="entry.label"
                        :aria-label="entry.label"
                        class="relative mx-auto flex items-center justify-center rounded-md p-2.5 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring-on-dark"
                        :class="{ 'bg-white/15 text-white': isRailOpen(entry) || holdsActive(entry) }"
                        :aria-expanded="isRailOpen(entry)"
                        @click="toggleRailFlyout(entry, $event)"
                    >
                        <Icon :name="entry.icon || 'grid'" size="md" />
                        <span v-if="badgeCount(entry)" class="absolute top-1 right-1 h-2 w-2 rounded-full bg-danger ring-2 ring-csc-blue" aria-hidden="true" />
                        <span v-if="badgeCount(entry)" class="sr-only"> {{ badgeText(badgeCount(entry)) }} new inside</span>
                    </button>
                </div>
            </template>

            <Teleport to="body">
                <div
                    v-if="railFlyout"
                    data-rail-flyout
                    class="fixed z-50 w-56 rounded-md bg-csc-blue p-2 shadow-menu ring-1 ring-white/10"
                    :style="{ top: `${railFlyout.top}px`, left: '5rem' }"
                >
                    <p class="px-2 pb-1 text-xs font-semibold tracking-wide text-white/70 uppercase">{{ railFlyout.entry.label }}</p>
                    <template v-for="item in railFlyout.entry.items" :key="item.key ?? item.href">
                        <Link
                            v-if="item.type === 'link'"
                            :href="item.href"
                            class="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors"
                            :class="linkClass(item.href)"
                            :aria-current="isActive(item.href) ? 'page' : undefined"
                            @click="closeRailFlyout(); $emit('navigate')"
                        >
                            {{ item.label }}
                        </Link>

                        <p v-else-if="item.type === 'caption'" class="px-2 pt-2 pb-0.5 text-2xs font-semibold tracking-wide text-white/50 uppercase">{{ item.label }}</p>

                        <!-- A category inside the group (e.g. Human Resources → Leave): flat in the flyout, not nested-collapsible -->
                        <template v-else>
                            <p class="px-2 pt-2 pb-0.5 text-2xs font-semibold tracking-wide text-white/50 uppercase">{{ item.label }}</p>
                            <Link
                                v-for="link in item.items"
                                :key="link.href"
                                :href="link.href"
                                class="flex items-center gap-2 rounded-md py-1.5 pr-2 pl-4 text-sm transition-colors"
                                :class="linkClass(link.href)"
                                :aria-current="isActive(link.href) ? 'page' : undefined"
                                @click="closeRailFlyout(); $emit('navigate')"
                            >
                                {{ link.label }}
                            </Link>
                        </template>
                    </template>
                </div>
            </Teleport>
        </template>

        <!-- Docked open: full labels -->
        <template v-else>
        <template v-for="entry in entries" :key="entry.type === 'link' ? entry.href : entry.label">
            <p v-if="entry.type === 'heading'" class="mt-4 px-3 pb-1 text-xs font-semibold tracking-wide text-white/70 uppercase first:mt-0">
                {{ entry.label }}
            </p>

            <Link
                v-else-if="entry.type === 'link'"
                :href="entry.href"
                class="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 ease-standard motion-reduce:transition-none"
                :class="linkClass(entry.href)"
                :aria-current="isActive(entry.href) ? 'page' : undefined"
                @click="$emit('navigate')"
            >
                <Icon :name="entry.icon" size="sm" />
                {{ entry.label }}
                <span v-if="badgeCount(entry)" :class="badgeClass">{{ badgeText(badgeCount(entry)) }}<span class="sr-only"> {{ entry.badgeLabel ?? 'new' }}</span></span>
            </Link>

            <!-- Admin: collapsible group -->
            <div v-else-if="variant === 'admin'">
                <button
                    type="button"
                    class="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring-on-dark"
                    :aria-expanded="isExpanded(entry)"
                    @click="toggle(entry, true)"
                >
                    <Icon :name="entry.icon || 'grid'" size="sm" />
                    <span class="flex-1">{{ entry.label }}</span>
                    <span v-if="!isExpanded(entry) && badgeCount(entry)" :class="badgeClass">{{ badgeText(badgeCount(entry)) }}<span class="sr-only"> new inside</span></span>
                    <Icon name="chevronDown" size="sm" class="transition-transform duration-150 ease-standard motion-reduce:transition-none" :class="{ 'rotate-180': isExpanded(entry) }" />
                </button>
                <Collapse :open="isExpanded(entry)" class="mt-0.5 space-y-0.5">
                    <li v-for="item in entry.items" :key="item.key ?? item.href">
                        <Link
                            v-if="item.type === 'link'"
                            :href="item.href"
                            class="flex items-center gap-3 rounded-md py-1.5 pr-3 pl-9 text-sm transition-colors"
                            :class="linkClass(item.href)"
                            :aria-current="isActive(item.href) ? 'page' : undefined"
                            @click="$emit('navigate')"
                        >
                            <span
                                class="h-1.5 w-1.5 shrink-0 rounded-full border"
                                :class="isActive(item.href) ? 'border-white bg-white' : 'border-current'"
                                aria-hidden="true"
                            />
                            {{ item.label }}
                            <span v-if="badgeCount(item)" :class="badgeClass">{{ badgeText(badgeCount(item)) }}<span class="sr-only"> {{ item.badgeLabel ?? 'new' }}</span></span>
                        </Link>

                        <!-- A caption breaking the group's children into named runs (e.g. Reports → Daily) -->
                        <p v-else-if="item.type === 'caption'" class="px-3 pt-3 pb-1 pl-9 text-2xs font-semibold tracking-wide text-white/50 uppercase">{{ item.label }}</p>

                        <!-- A category inside the group (e.g. Human Resources → Leave) -->
                        <template v-else>
                            <button
                                type="button"
                                class="flex w-full items-center gap-2 rounded-md py-1.5 pr-3 pl-9 text-left text-xs font-semibold tracking-wide uppercase transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring-on-dark"
                                :class="holdsActive(item) ? 'text-white' : 'text-white/70'"
                                :aria-expanded="isExpanded(item)"
                                :aria-controls="sectionId(item)"
                                @click="toggle(item)"
                            >
                                <Icon :name="item.icon || 'grid'" size="sm" />
                                <span class="flex-1">{{ item.label }}</span>
                                <Icon name="chevronDown" size="sm" class="transition-transform duration-150 ease-standard motion-reduce:transition-none" :class="{ 'rotate-180': isExpanded(item) }" />
                            </button>
                            <Collapse :open="isExpanded(item)" :id="sectionId(item)" class="mt-0.5 mb-1 space-y-0.5">
                                <li v-for="link in item.items" :key="link.href">
                                    <Link
                                        :href="link.href"
                                        class="flex items-center gap-2.5 rounded-md py-1.5 pr-3 pl-12 text-sm transition-colors"
                                        :class="linkClass(link.href)"
                                        :aria-current="isActive(link.href) ? 'page' : undefined"
                                        @click="$emit('navigate')"
                                    >
                                        <span
                                            class="h-1.5 w-1.5 shrink-0 rounded-full border"
                                            :class="isActive(link.href) ? 'border-white bg-white' : 'border-current'"
                                            aria-hidden="true"
                                        />
                                        {{ link.label }}
                                    </Link>
                                </li>
                            </Collapse>
                        </template>
                    </li>
                </Collapse>
            </div>

            <!-- Portal: group as a heading; only its sections collapse -->
            <div v-else role="group" :aria-labelledby="groupId(entry)" class="mt-4 first:mt-0">
                <p :id="groupId(entry)" class="px-3 pb-1 text-xs font-semibold tracking-wide text-white/70 uppercase">
                    {{ entry.label }}
                </p>
                <template v-for="item in entry.items" :key="item.key ?? item.href">
                    <Link
                        v-if="item.type === 'link'"
                        :href="item.href"
                        class="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 ease-standard motion-reduce:transition-none"
                        :class="linkClass(item.href)"
                        :aria-current="isActive(item.href) ? 'page' : undefined"
                        @click="$emit('navigate')"
                    >
                        <Icon :name="item.icon" size="sm" />
                        {{ item.label }}
                        <span v-if="badgeCount(item)" :class="badgeClass">{{ badgeText(badgeCount(item)) }}<span class="sr-only"> {{ item.badgeLabel ?? 'new' }}</span></span>
                    </Link>

                    <p v-else-if="item.type === 'caption'" class="px-3 pt-3 pb-1 text-2xs font-semibold tracking-wide text-white/50 uppercase">{{ item.label }}</p>

                    <div v-else-if="item.type === 'section'">
                        <button
                            type="button"
                            class="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring-on-dark"
                            :class="holdsActive(item) ? 'text-white' : 'text-white/80'"
                            :aria-expanded="isExpanded(item)"
                            :aria-controls="sectionId(item)"
                            @click="toggle(item)"
                        >
                            <Icon :name="item.icon || 'grid'" size="sm" />
                            <span class="flex-1">{{ item.label }}</span>
                            <span v-if="!isExpanded(item) && badgeCount(item)" :class="badgeClass">{{ badgeText(badgeCount(item)) }}<span class="sr-only"> new inside</span></span>
                            <Icon name="chevronDown" size="sm" class="transition-transform duration-150 ease-standard motion-reduce:transition-none" :class="{ 'rotate-180': isExpanded(item) }" />
                        </button>
                        <Collapse :open="isExpanded(item)" :id="sectionId(item)" class="mt-0.5 mb-1 space-y-0.5">
                            <li v-for="link in item.items" :key="link.href">
                                <Link
                                    :href="link.href"
                                    class="flex items-center gap-3 rounded-md py-1.5 pr-3 pl-9 text-sm transition-colors"
                                    :class="linkClass(link.href)"
                                    :aria-current="isActive(link.href) ? 'page' : undefined"
                                    @click="$emit('navigate')"
                                >
                                    <Icon :name="link.icon" size="sm" />
                                    {{ link.label }}
                                    <span v-if="badgeCount(link)" :class="badgeClass">{{ badgeText(badgeCount(link)) }}<span class="sr-only"> {{ link.badgeLabel ?? 'new' }}</span></span>
                                </Link>
                            </li>
                        </Collapse>
                    </div>
                </template>
            </div>
        </template>
        </template>
    </nav>
</template>
