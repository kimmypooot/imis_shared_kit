import { computed, reactive, toValue, watch } from 'vue';

/**
 * Which hints and errors describe which field, so screen readers read them
 * when the field is focused (`aria-describedby`). A HelperText or InputError
 * with `for="field-id"` registers its own id here while it is shown; the
 * kit's TextInput, Select and Textarea read the list for their id. Pages
 * don't wire ids by hand, and a hint shown only sometimes (`v-if`) is linked
 * only while it is there.
 *
 *   <Select id="apply-type" … />
 *   <HelperText v-if="type?.description" for="apply-type">{{ type.description }}</HelperText>
 */
const registry = reactive({});

/**
 * Registers `ownId` as describing the field `controlId` while both are set.
 *
 * @param {import('vue').MaybeRefOrGetter<string|null|undefined>} controlId
 * @param {import('vue').MaybeRefOrGetter<string|null|undefined>} ownId
 */
export function useDescribes(controlId, ownId) {
    watch(
        [() => toValue(controlId), () => toValue(ownId)],
        ([control, own], _previous, onCleanup) => {
            if (!control || !own) {
                return;
            }

            (registry[control] ??= []).push(own);

            onCleanup(() => {
                const list = registry[control] ?? [];
                const index = list.indexOf(own);
                if (index !== -1) list.splice(index, 1);
                if (list.length === 0) delete registry[control];
            });
        },
        { immediate: true },
    );
}

/**
 * The `aria-describedby` value for the field `controlId`: the ids it passes
 * itself (e.g. a character count), then every registered hint and error.
 *
 * @param {import('vue').MaybeRefOrGetter<string>} controlId
 * @param {...import('vue').MaybeRefOrGetter<string|null|undefined>} ownIds
 */
export function useDescribedBy(controlId, ...ownIds) {
    return computed(() => [...ownIds.map(toValue), ...(registry[toValue(controlId)] ?? [])].filter(Boolean).join(' ') || undefined);
}
