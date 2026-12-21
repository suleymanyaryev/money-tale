/**
 * PowerSync tables have no foreign keys or unique constraints, so every write that depends on
 * another row or on a unique value checks it and throws this.
 */
export class IntegrityError extends Error {
  override name = 'IntegrityError'
}

/** A value that must be unique is already taken, so the form can point at the field. */
export class NameTakenError extends IntegrityError {
  override name = 'NameTakenError'
}
