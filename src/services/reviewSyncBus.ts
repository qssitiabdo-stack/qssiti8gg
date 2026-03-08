import { Review } from "@/src/types";

type ReviewListener = (review: Review) => void;

const listeners = new Set<ReviewListener>();

export function emitReviewSync(review: Review) {
  for (const listener of listeners) {
    listener(review);
  }
}

export function subscribeReviewSync(listener: ReviewListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
