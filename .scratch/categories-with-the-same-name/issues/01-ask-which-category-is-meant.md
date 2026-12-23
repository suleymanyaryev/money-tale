# 01: Ask which category is meant when two have the same name

**What to build:** Two categories may have the same name, such as "Other" for income and for expense, or under two parents. Typing or picking that name in the quick line, in a grid cell or in the details of a transaction silently takes the first one (a built-in one goes before the others), and nothing says so. The transaction can get the wrong category, and the wrong sign when the kinds differ. The user sees which categories have the name and picks one.

Found while building milestone 10 (`.scratch/finding-and-fixing/`, ticket 10, finding S4). The form that changes many transactions already does this: it offers "Other (expense)" and "Other (Food, expense)", and the bare name gives nothing.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] In the quick line, a grid cell and the details, the suggestions show the parent and the kind of categories that share a name, in the words of the change form
- [ ] The category that was picked is the one that is saved, also after the text is edited elsewhere in the line
- [ ] A shared name typed without picking is not saved, and the reason names the choices
- [ ] A name that only one category has works as before, and so do the built-in categories
- [ ] The search line keeps its behaviour: a shared name filters by every category that has it
