import React from "react";
import { motion, useReducedMotion, type Variants, type HTMLMotionProps } from "framer-motion";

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

/** A single staggered item; use inside <PageTransition>. */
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
