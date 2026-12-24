import type { Metadata } from "next";
import { Suspense } from "react";
import { CURRENT_SEASON } from "@/lib/constants";
import { loadReviews } from "./data";
import Chooser from "./Chooser";
import Story from "./Story";
import "./rueckblick.css";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Rückblick",
  description: `Deine Saison ${CURRENT_SEASON} in neun Karten.`,
};

export default async function RueckblickPage() {
  const reviews = await loadReviews();
  return (
    <Suspense fallback={<Chooser />}>
      <Story reviews={reviews} />
    </Suspense>
  );
}
