# 04: Move a category and change its kind

**What to build:** I move a category by changing its parent in the form and saving: a child to another parent of the same kind or to the top level, a childless top-level category under a parent. I change the kind of a top-level category, and its children change with it. What would break the tree is not offered and is refused with the reason.

Spec: `../spec.md` (Screen, Database functions: Save).

**Blocked by:** 03 (Add and edit a category)

**Status:** ready-for-agent

- [x] For an existing category the parent field offers the top level and the active parents of the same kind, never the category itself
- [x] For a category with children, archived ones included, the parent field is disabled and the reason is beside it
- [x] The database code refuses a parent of the other kind, a parent that is a child, an archived parent, the category itself, and any parent for a category with children
- [x] A name already used in the new place is refused
- [x] A category that becomes a child loses its own colour; one that becomes top-level keeps the colour its old parent had, unless another was picked in the same save
- [x] Changing the kind of a top-level category changes its children too, and its tab opens after saving
- [x] An existing child cannot change its kind other than by moving
- [x] Tests on real SQLite cover every move and refusal, the colour in both directions, and the kind change with children
