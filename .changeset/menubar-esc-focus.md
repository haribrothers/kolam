---
"kolamui": patch
"@kolamui/registry": patch
---

Menubar (Base UI): after Left or Right moves to the next menu, Esc returns focus to that menu's trigger. Before, the menu being left could finish closing late and pull focus back to its own trigger.
