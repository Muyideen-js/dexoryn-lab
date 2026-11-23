import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

// Controlled tabs get a pill that slides between triggers.
const Ctx = React.createContext({ value: undefined, id: "" });

function Tabs({ value, ...props }) {
  const id = React.useId();
  return (
    <Ctx.Provider value={{ value, id }}>
      <TabsPrimitive.Root value={value} {...props} />
    </Ctx.Provider>
  );
}

const TabsList = React.forwardRef(({ className, ...props }, ref) => (
  <TabsPrimitive.List ref={ref} className={cn("inline-flex h-8 items-center justify-center gap-0.5 rounded-md border bg-muted/60 p-0.5 text-muted-foreground", className)} {...props} />
));
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef(({ className, children, value, ...props }, ref) => {
  const ctx = React.useContext(Ctx);
  const active = ctx.value === value;
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      value={value}
      className={cn("relative inline-flex h-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[5px] px-3 text-[13px] font-medium transition-colors duration-300 hover:text-foreground focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-foreground [&_svg]:size-3.5", className)}
      {...props}
    >
      {active && <motion.span layoutId={`tab-${ctx.id}`} className="absolute inset-0 rounded-[5px] bg-accent shadow-[0_0_0_1px_hsl(var(--border))]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
      <span className="relative z-10 inline-flex items-center gap-1.5">{children}</span>
    </TabsPrimitive.Trigger>
  );
});
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef(({ className, ...props }, ref) => <TabsPrimitive.Content ref={ref} className={cn("mt-2 focus-visible:outline-none", className)} {...props} />);
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
