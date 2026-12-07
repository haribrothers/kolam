import type { Metadata } from "next";
import { DialogSample } from "@/components/home/dialog-sample";

export const metadata: Metadata = {
  title: "Dialog sample",
  robots: { index: false },
};

type Search = Record<string, string | string[] | undefined>;

/** The homepage's alert dialog sample on one primitive: `?primitives=base-ui|radix`. */
export default async function DialogSamplePage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const { primitives } = await searchParams;
  return <DialogSample primitives={primitives === "radix" ? "radix" : "base-ui"} />;
}
