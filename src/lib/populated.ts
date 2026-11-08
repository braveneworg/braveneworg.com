/**
 * The documents of a relationship field that the read populated. Payload
 * returns a bare id for anything past the requested depth, or anything the
 * reader may not see (a draft, for a visitor); those are dropped.
 */
export const populated = <TDoc extends object>(values: (string | TDoc)[] | null | undefined): TDoc[] =>
  (values ?? []).filter((value): value is TDoc => typeof value === 'object');
