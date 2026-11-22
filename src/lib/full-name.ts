interface Names {
  firstName?: string | null;
  lastName?: string | null;
}

/** A person's first and last name as one: "Pat Owner". Whichever there is when one is missing. */
export const fullName = ({ firstName, lastName }: Names): string => [firstName, lastName].filter(Boolean).join(' ');
