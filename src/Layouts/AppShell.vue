<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue';
import { Link, router, usePage } from '@inertiajs/vue3';
import Icon from '../Components/UI/Icon.vue';
import SidebarNav from '../Components/Navigation/SidebarNav.vue';

/**
 * The authenticated frame shared by IMIS and the systems around it: a fixed
 * top bar (menu button, brand, search, actions) and a navy sidebar. On desktop
 * the sidebar docks beside the content and each app remembers its choice per
 * browser; on smaller screens it overlays the page like a dialog and closes on
 * navigation. Everything app-specific arrives through slots and props:
 *
 *   #brand           the logo and system name in the top bar
 *   #search          the top bar's search (desktop); #search-mobile under it
 *   #actions         help / notifications / user menus, on the right
 *   #sidebar-header  above the links (an area switcher)
 *   #sidebar-footer  pinned under the links (a workspace switch, sign out)
 *   #notice          banners above the page (offline, maintenance, notices)
 *   #overlays        dialogs, toasts, splashes
 *   #command-palette a "Go to…" palette, given { open, close }; Ctrl/Cmd+K opens it
 *   #footer          the page footer
 *   default          the page
 *
 * `nav` passes straight to SidebarNav (isPermitted, badges, roots, storageKey,
 * local, accordion). "/" focuses the last visible element matching
 * `searchSelector`; Ctrl/Cmd+K opens #command-palette when the app has one,
 * else focuses it too.
 *
 * `rail`: on desktop, "closed" shrinks the docked sidebar to an icon strip
 * instead of hiding it — a group's icon opens a flyout with its items
 * (SidebarNav's `collapsed`). Mobile/overlay is unaffected: it still opens
 * full-width and closes away entirely. `lockScroll` locks page scroll while
 * the mobile overlay is open, as a dialog would.
 */
const props = defineProps({
    navItems: { type: Array, required: true },
    variant: { type: String, default: 'portal', validator: (value) => ['portal', 'admin'].includes(value) },
    /** Where the top-bar brand links to. */
    homeHref: { type: String, default: '/dashboard' },
    /** localStorage key for the docked sidebar's open/closed choice. */
    storageKey: { type: String, default: 'sidebar-open' },
    /** Whether the docked sidebar starts open before the person has chosen. */
    defaultOpen: { type: Boolean, default: false },
    /** false: the sidebar never docks — at every width it is an overlay that starts closed (JPortal). */
    docked: { type: Boolean, default: true },
    /** On desktop, "closed" shows an icon strip instead of hiding the sidebar. */
    rail: { type: Boolean, default: false },
    /** Locks page scroll behind the mobile overlay sidebar while it's open. */
    lockScroll: { type: Boolean, default: false },
    /** Props for SidebarNav (isPermitted, badges, roots, storageKey, local, accordion). */
    nav: { type: Object, default: () => ({}) },
    searchSelector: { type: String, default: '[data-portal-search]' },
});

const DESKTOP_QUERY = '(min-width: 1024px)';

const sidebarOpen = ref(false);
const slots = useSlots();
const page = usePage();
const paletteOpen = ref(false);
const isDesktop = ref(false);
const menuButtonRef = ref(null);
const sidebarRef = ref(null);

// Rail: on desktop the sidebar stays put and only shrinks; everywhere else
// (mobile/overlay, or `rail` off) "closed" means fully offscreen, as before.
const sidebarVisible = computed(() => sidebarOpen.value || (props.rail && isDesktop.value));
const sidebarCollapsed = computed(() => props.rail && isDesktop.value && !sidebarOpen.value);

watch([sidebarOpen, isDesktop], ([open, desktop]) => {
    if (!props.lockScroll) return;

    document.body.style.overflow = open && !desktop ? 'hidden' : '';
});
onBeforeUnmount(() => {
    if (props.lockScroll) document.body.style.overflow = '';
});

const readPreference = () => {
    try {
        const saved = window.localStorage.getItem(props.storageKey);

        return saved === null ? props.defaultOpen : saved === '1';
    } catch {
        return props.defaultOpen;
    }
};

const savePreference = (open) => {
    try {
        window.localStorage.setItem(props.storageKey, open ? '1' : '0');
    } catch {
        // Storage unavailable (private mode, blocked) — the toggle still works for this page.
    }
};

const setSidebar = async (open) => {
    sidebarOpen.value = open;

    if (isDesktop.value) {
        savePreference(open);

        return;
    }

    // Overlay mode behaves like a dialog: move focus in, and back out.
    await nextTick();
    if (open) {
        sidebarRef.value?.querySelector('a, button')?.focus();
    } else {
        menuButtonRef.value?.focus();
    }
};

const toggleSidebar = () => setSidebar(!sidebarOpen.value);
const closeOverlay = () => {
    if (!isDesktop.value) setSidebar(false);
};

const onKeydown = (event) => {
    if (event.key === 'Escape' && sidebarOpen.value && !isDesktop.value) {
        setSidebar(false);
    }
};

const isTypingTarget = (element) =>
    element instanceof HTMLElement &&
    (element.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName));

/**
 * "/" (when not already typing somewhere) or Ctrl/Cmd+K focuses the search
 * box. Several boxes may exist (desktop header, mobile header, a search page's
 * own); the last visible one wins.
 */
const onGlobalKeydown = (event) => {
    const isSlash = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey;
    // Chrome's autofill sends keydown events with no `key`.
    const isCommandK = event.key?.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey);

    if (!(isCommandK || (isSlash && !isTypingTarget(event.target)))) return;

    if (isCommandK && slots['command-palette']) {
        event.preventDefault();
        paletteOpen.value = !paletteOpen.value;
        return;
    }

    const visible = [...document.querySelectorAll(props.searchSelector)].filter((input) => input.offsetParent !== null);
    const target = visible.at(-1);

    if (target) {
        event.preventDefault();
        target.focus();
        target.select?.();
    }
};

let mediaQuery;
let removeNavigateListener;

const onMediaChange = () => {
    // `isDesktop` means "docks": with `docked` off, every width behaves as the overlay.
    isDesktop.value = props.docked && mediaQuery.matches;
    // Docked on desktop per the saved choice; overlays always start closed.
    sidebarOpen.value = isDesktop.value ? readPreference() : false;
};

onMounted(() => {
    mediaQuery = window.matchMedia(DESKTOP_QUERY);
    onMediaChange();
    mediaQuery.addEventListener('change', onMediaChange);
    window.addEventListener('keydown', onGlobalKeydown);
    removeNavigateListener = router.on('navigate', () => {
        if (!isDesktop.value) sidebarOpen.value = false;
    });
});

onBeforeUnmount(() => {
    mediaQuery?.removeEventListener('change', onMediaChange);
    window.removeEventListener('keydown', onGlobalKeydown);
    removeNavigateListener?.();
});

defineExpose({ closeOverlay });
</script>

<template>
    <div class="min-h-screen bg-surface-muted" @keydown="onKeydown">
        <!-- Off screen until focused. Not sr-only / not-sr-only: Tailwind 4's
             not-sr-only zeroes the padding, leaving the label over the logo. -->
        <a
            href="#main-content"
            class="fixed left-4 top-4 z-50 -translate-y-[200%] rounded-md bg-surface px-4 py-2 text-sm font-medium text-link shadow-menu transition-transform duration-150 print:hidden focus:translate-y-0 focus:outline-none focus:ring-2 focus:ring-focus-ring motion-reduce:transition-none"
        >
            Skip to main content
        </a>

        <header
            class="fixed inset-x-0 top-0 z-40 flex h-16 items-center gap-2 border-b border-border bg-surface px-3 sm:px-4 print:hidden"
        >
            <button
                ref="menuButtonRef"
                type="button"
                class="rounded-md p-2 text-text hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                :aria-label="sidebarOpen ? 'Hide navigation menu' : 'Show navigation menu'"
                aria-controls="app-sidebar"
                :aria-expanded="sidebarOpen"
                @click="toggleSidebar"
            >
                <Icon name="menu" size="md" />
            </button>

            <Link
                :href="homeHref"
                class="flex items-center gap-2 rounded-md pr-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
                <slot name="brand" />
            </Link>

            <div v-if="$slots.search" class="hidden flex-1 justify-center px-6 md:flex">
                <slot name="search" />
            </div>

            <div class="ml-auto flex items-center gap-1">
                <slot name="actions" />
            </div>
        </header>

        <slot name="overlays" />
        <slot name="command-palette" :open="paletteOpen" :close="() => (paletteOpen = false)" />

        <!-- Overlay backdrop (below desktop width only) -->
        <Transition
            enter-active-class="transition-opacity duration-200 ease-standard motion-reduce:transition-none"
            enter-from-class="opacity-0"
            leave-active-class="transition-opacity duration-150 ease-standard motion-reduce:transition-none"
            leave-to-class="opacity-0"
        >
            <div
                v-if="sidebarOpen && !isDesktop"
                class="fixed inset-0 top-16 z-30 bg-black/50 backdrop-blur-xs print:hidden"
                aria-hidden="true"
                @click="setSidebar(false)"
            />
        </Transition>

        <aside
            id="app-sidebar"
            ref="sidebarRef"
            class="fixed bottom-0 left-0 top-16 z-30 flex flex-col print:hidden transition-[transform,width] duration-200 ease-standard motion-reduce:transition-none"
            :class="[sidebarVisible ? 'translate-x-0' : '-translate-x-full', sidebarCollapsed ? 'w-18' : 'w-64', 'bg-csc-blue text-white']"
            :role="isDesktop ? undefined : 'dialog'"
            :aria-modal="isDesktop ? undefined : sidebarOpen"
            aria-label="Navigation menu"
            :inert="!sidebarVisible"
        >
            <div class="scrollbar-on-dark min-h-0 flex-1 overflow-y-auto py-4">
                <slot name="sidebar-header" />
                <SidebarNav :items="navItems" :variant="variant" :collapsed="sidebarCollapsed" v-bind="nav" @navigate="closeOverlay" />
            </div>
            <div v-if="$slots['sidebar-footer']" class="shrink-0 border-t border-white/10 px-3 py-3">
                <slot name="sidebar-footer" :close="closeOverlay" />
            </div>
        </aside>

        <div
            class="flex min-h-screen flex-col pt-16 print:pt-0! print:pl-0! transition-[padding] duration-200 ease-standard motion-reduce:transition-none"
            :class="{ 'lg:pl-64': sidebarOpen, 'lg:pl-18': rail && !sidebarOpen }"
        >
            <div v-if="$slots['search-mobile']" class="border-b border-border bg-surface px-4 py-2 md:hidden print:hidden">
                <slot name="search-mobile" />
            </div>

            <slot name="notice" />

            <main id="main-content" tabindex="-1" class="flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8">
                <!-- Each new page eases in; keyed by component, so filtering or
                     paging within a page (same component) doesn't replay it. -->
                <div :key="page.component" class="animate-page-in motion-reduce:animate-none print:animate-none">
                    <slot />
                </div>
            </main>

            <slot name="footer" />
        </div>
    </div>
</template>
