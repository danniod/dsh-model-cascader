/**
 * Host half of the cascading model selector bundle.
 *
 * The selector is entirely a Client UI contribution: it reads the shared
 * model catalog through the existing `remote.models.catalog` service and
 * submits through `remote.session.selectModel`, both owned by shipped DSH
 * packages. This half therefore only needs to exist so the bundle can insert
 * its plugin row; keeping it free of side effects preserves the "one
 * operation, one owner" rule and avoids duplicating model data on the Host.
 */
export function apply() {}
