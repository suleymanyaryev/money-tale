/** A name that was typed and that its list does not have yet. */
export interface NewName {
  list: 'item' | 'person' | 'tag' | 'event' | 'shop'
  /** As typed. */
  name: string
  /** Stands where the id goes until the name is made. */
  id: string
}
