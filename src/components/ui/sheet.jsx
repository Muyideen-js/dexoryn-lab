import * as React from "react";
import * as SheetPrimitive from "@radix-ui/react-dialog";
import { X } from "@/components/icons";
import { cn } from "@/lib/utils";

const Sheet = SheetPrimitive.Root;
const SheetTrigger = SheetPrimitive.Trigger;
const SheetClose = SheetPrimitive.Close;

const SheetContent = React.forwardRef(({ className, children, ...props }, ref) => (
  <SheetPrimitive.Portal>
    <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-[hsl(var(--shadow)/0.35)] backdrop-blur-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
    <SheetPrimitive.Content
      ref={ref}
      data-lenis-prevent
      className={cn("fixed inset-y-2 right-2 z-50 flex w-[calc(100%-1rem)] max-w-sm flex-col gap-5 overflow-y-auto rounded-4xl border bg-card p-6 shadow-lift data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:duration-500 data-[state=open]:ease-soft data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right", className)}
      {...props}
    >
      {children}
      <SheetPrimitive.Close className="absolute right-5 top-5 grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-all duration-300 hover:rotate-90 hover:bg-accent hover:text-foreground focus:outline-none">
        <X className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </SheetPrimitive.Close>
    </SheetPrimitive.Content>
  </SheetPrimitive.Portal>
));
SheetContent.displayName = SheetPrimitive.Content.displayName;
const SheetTitle = React.forwardRef(({ className, ...props }, ref) => <SheetPrimitive.Title ref={ref} className={cn("text-base font-semibold", className)} {...props} />);
SheetTitle.displayName = SheetPrimitive.Title.displayName;

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetTitle };
