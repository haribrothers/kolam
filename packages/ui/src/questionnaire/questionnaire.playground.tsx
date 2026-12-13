"use client";

import type { QuestionnaireProps } from ".";
import { QuestionnaireDemo } from "./questionnaire.demo";

/**
 * The default example already shows one Questionnaire, so the playground is that instance with exactly
 * the props the docs preview sets.
 */
export function QuestionnairePlayground(props: Partial<QuestionnaireProps>) {
  return <QuestionnaireDemo {...props} />;
}
