"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Ties a multi-step form to browser history, the way a native screen stack works.
 *
 * Moving past step 1 adds one same-URL history entry, so the app-bar back button,
 * the Android back button and the iOS back swipe return to step 1 instead of
 * leaving the page and losing what was typed. Next.js copies its own router state
 * into the entry, so going back to it neither reloads nor refetches the page.
 *
 * Buttons that return to step 1 should call the returned function rather than
 * setting the step directly: it consumes the history entry, so a later Back
 * doesn't land on the same screen twice.
 *
 * @param step  The form's current step (1 = the start).
 * @param onReturnToStart Puts the form back on step 1. Runs once per return.
 */
export function useStepHistory(step: number, onReturnToStart: () => void): () => void {
  const pushedRef = useRef(false);
  const onReturnRef = useRef(onReturnToStart);

  useEffect(() => {
    onReturnRef.current = onReturnToStart;
  });

  useEffect(() => {
    if (step > 1 && !pushedRef.current) {
      window.history.pushState({ gcFlowStep: true }, "");
      pushedRef.current = true;
    }
  }, [step]);

  useEffect(() => {
    const handlePopState = () => {
      if (!pushedRef.current) {
        return;
      }
      pushedRef.current = false;
      onReturnRef.current();
    };

    window.addEventListener("popstate", handlePopState);

    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  return useCallback(() => {
    if (pushedRef.current) {
      window.history.back();
      return;
    }
    onReturnRef.current();
  }, []);
}
