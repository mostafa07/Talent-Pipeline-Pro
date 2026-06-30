import React from "react";
import {
  motion,
  animate,
  useReducedMotion,
  type Variants,
  type HTMLMotionProps,
} from "framer-motion";

export const easeOut = [0.22, 1, 0.36, 1] as const;

export const pageVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: easeOut, when: "beforeChildren", staggerChildren: 0.05 },
  },
};

export const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: easeOut } },
};

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { when: "beforeChildren", staggerChildren: 0.05, delayChildren: 0.04 },
  },
};

const reducedPageVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { duration: 0.01, when: "beforeChildren", staggerChildren: 0 },
  },
};

const reducedItemVariants: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.01 } },
};

const reducedContainerVariants: Variants = {
  hidden: {},
  show: { transition: { when: "beforeChildren", staggerChildren: 0 } },
};

/**
 * Page wrapper that fades + slides content in on mount and staggers its
 * direct motion children. When the user has requested reduced motion, the
 * translate/stagger are dropped and only a near-instant opacity change remains.
 */
export function PageTransition({
  children,
  className,
  ...props
}: HTMLMotionProps<"div"> & { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={reduce ? reducedPageVariants : pageVariants}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/** A single staggered item; use inside <PageTransition> or <StaggerContainer>. */
export function MotionItem({
  children,
  className,
  ...props
}: HTMLMotionProps<"div"> & { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div variants={reduce ? reducedItemVariants : itemVariants} className={className} {...props}>
      {children}
    </motion.div>
  );
}

/**
 * A standalone stagger container that animates its <MotionItem> children in
 * sequence on mount. Use this to wrap list/grid markup that is not a direct
 * child of <PageTransition> (e.g. a grid wrapper), so each card rises in turn.
 */
export function StaggerContainer({
  children,
  className,
  ...props
}: HTMLMotionProps<"div"> & { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={reduce ? reducedContainerVariants : containerVariants}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/**
 * Animated number that counts up from 0 to `value` on mount and whenever the
 * value changes. Respects reduced motion by jumping straight to the value.
 */
export function CountUp({
  value,
  className,
  duration = 0.9,
}: {
  value: number;
  className?: string;
  duration?: number;
}) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = React.useState(reduce ? value : 0);

  React.useEffect(() => {
    if (reduce) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration,
      ease: easeOut,
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [value, reduce, duration]);

  return <span className={className}>{display.toLocaleString()}</span>;
}

/**
 * A horizontal bar that grows to `percent` width on mount. Respects reduced
 * motion by appearing at full width immediately.
 */
export function MotionBar({
  percent,
  className,
  delay = 0,
}: {
  percent: number;
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const width = `${Math.max(0, Math.min(100, percent))}%`;
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { width: 0 }}
      animate={{ width }}
      transition={reduce ? { duration: 0 } : { duration: 0.7, ease: easeOut, delay }}
    />
  );
}
