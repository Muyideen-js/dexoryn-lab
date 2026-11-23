import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useT } from "../i18n";
import { EASE } from "../lib/ui";
import { cn } from "@/lib/utils";

/** Bare 404 in the Vercel style: code, hairline divider, one sentence. `inline` fits it inside the dashboard. */
export default function NotFound({ inline = false }) {
  const t = useT();
  return (
    <main className={cn("grid place-items-center px-6 text-center", inline ? "min-h-[50vh]" : "min-h-[100svh]")}>
      <div className="flex flex-col items-center gap-8">
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="flex items-center">
          <h1 className="mr-5 border-r border-foreground/30 pr-6 font-sans text-2xl font-medium leading-[49px] tracking-normal">404</h1>
          <h2 className="text-sm font-normal leading-[49px] tracking-normal">{t.common.notFound}</h2>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.25 }}>
          <Link to={inline ? "/app" : "/"} className="text-[13px] text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline">← {t.common.home}</Link>
        </motion.div>
      </div>
    </main>
  );
}
