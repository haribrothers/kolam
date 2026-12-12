"use client";

import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  type DrawerProps,
  DrawerTitle,
  DrawerTrigger,
} from ".";

/** One Drawer with exactly the props the docs preview sets. */
export function DrawerPlayground(props: Partial<DrawerProps>) {
  return (
    <Drawer {...props}>
      <DrawerTrigger>Sort</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Sort by</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>
          <p className="text-muted-foreground text-sm">Newest, oldest or by name.</p>
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose variant="default">Done</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
