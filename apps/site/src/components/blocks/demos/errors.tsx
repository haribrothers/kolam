"use client";

import { Error404 } from "@internal/ui/blocks/error-404";
import { Error500 } from "@internal/ui/blocks/error-500";
import { sampleAnswer } from "./sample-server";

/** A page picked in the sample's search would load inside the preview, so it stays where it is. */
export const NotFoundDemo = () => <Error404 onOpenPage={() => {}} />;

/** The sample's server answers a moment later. */
export const ServerErrorDemo = () => <Error500 onRetry={sampleAnswer} />;
