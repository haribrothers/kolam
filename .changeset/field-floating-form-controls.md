---
"kolamui": minor
"@kolamui/registry": minor
---

Field: a floating label now works on every form control, Textarea and TagsInput included. On a Textarea the label rests where the first line starts and the first line sits below the risen label; on a TagsInput it rests with no tags and rises for focus, a tag or typed text, with the tags below it. A NativeSelect's label rests on an empty placeholder option and rises once a value is picked, and a Select hides its placeholder while the label rests. On an InputGroup, PhoneInput or Autocomplete the label starts after the leading icon, addon or country button. Small and large controls now grow by 1rem too. Checkboxes, switches, radio groups and sliders still put the label above, with a warning in development.

PhoneInput: the country button and the country search keep their own names inside a Field, rather than taking the field's label.

TagsInput: the field carries `data-size`. Combobox: the chips row and each chip carry `data-slot` (`combobox-chips`, `combobox-chip`).
