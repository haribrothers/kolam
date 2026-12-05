import { parseColor, type Rgba } from "./color-value";
import type { ModeValues, Tokens } from "./types";

type VariableValue = Rgba | number | { type: "VARIABLE_ALIAS"; id: string };

/** The body of a Figma REST `POST /v1/files/:file_key/variables` request that creates every variable. */
export interface FigmaVariablesPayload {
  variableCollections: { action: "CREATE"; id: string; name: string; initialModeId: string }[];
  variableModes: {
    action: "CREATE" | "UPDATE";
    id: string;
    name: string;
    variableCollectionId: string;
  }[];
  variables: {
    action: "CREATE";
    id: string;
    name: string;
    variableCollectionId: string;
    resolvedType: "COLOR" | "FLOAT";
    description: string;
  }[];
  variableModeValues: { variableId: string; modeId: string; value: VariableValue }[];
}

const slug = (s: string) => s.replace(/[^\w-]/g, "_");

/**
 * The Figma Variables payload: a "Primitives" collection with the colour ramps, a "Color"
 * collection with Light, Dark and High contrast modes whose values alias the primitives, and a
 * "Dimensions" collection with spacing, radius and size in pixels. Ids are temporary ids that
 * Figma replaces on creation.
 */
export function generateFigmaVariables(tokens: Tokens): FigmaVariablesPayload {
  const payload: FigmaVariablesPayload = {
    variableCollections: [],
    variableModes: [],
    variables: [],
    variableModeValues: [],
  };

  const collection = (name: string, modes: string[]) => {
    const id = `collection_${slug(name)}`;
    const modeIds = modes.map((m) => `mode_${slug(name)}_${slug(m)}`);
    payload.variableCollections.push({
      action: "CREATE",
      id,
      name,
      initialModeId: modeIds[0] as string,
    });
    modes.forEach((mode, i) => {
      payload.variableModes.push({
        action: i === 0 ? "UPDATE" : "CREATE",
        id: modeIds[i] as string,
        name: mode,
        variableCollectionId: id,
      });
    });
    return { id, modeIds };
  };

  const primitives = collection("Primitives", ["Value"]);
  const primitiveId = (ref: string) => `var_primitive_${slug(ref)}`;
  for (const [family, steps] of Object.entries(tokens.color.primitives.families)) {
    for (const [step, hex] of Object.entries(steps)) {
      const id = primitiveId(`${family}.${step}`);
      payload.variables.push({
        action: "CREATE",
        id,
        name: `${family}/${step}`,
        variableCollectionId: primitives.id,
        resolvedType: "COLOR",
        description: "",
      });
      const value = parseColor(hex);
      if (value) {
        payload.variableModeValues.push({
          variableId: id,
          modeId: primitives.modeIds[0] as string,
          value,
        });
      }
    }
  }

  const colors = collection("Color", ["Light", "Dark", "High contrast"]);
  const modes: (keyof ModeValues)[] = ["light", "dark", "contrast"];
  for (const token of tokens.color.tokens) {
    const id = `var_color_${slug(token.name)}`;
    payload.variables.push({
      action: "CREATE",
      id,
      name: token.name,
      variableCollectionId: colors.id,
      resolvedType: "COLOR",
      description: token.usage,
    });
    modes.forEach((mode, i) => {
      const ref = token.ref?.[mode] ?? (mode === "contrast" ? token.ref?.light : undefined);
      const literal = token.value[mode] ?? (mode === "contrast" ? token.value.light : undefined);
      const modeId = colors.modeIds[i] as string;
      if (ref && token.value[mode] !== undefined) {
        payload.variableModeValues.push({
          variableId: id,
          modeId,
          value: { type: "VARIABLE_ALIAS", id: primitiveId(ref) },
        });
      } else if (ref && mode === "contrast" && token.value.contrast === undefined) {
        payload.variableModeValues.push({
          variableId: id,
          modeId,
          value: { type: "VARIABLE_ALIAS", id: primitiveId(ref) },
        });
      } else if (literal) {
        const value = parseColor(literal);
        if (value) payload.variableModeValues.push({ variableId: id, modeId, value });
      }
    });
  }

  const dimensions = collection("Dimensions", ["Value"]);
  const pixelTokens = [...tokens.spacing.tokens, ...tokens.radius.tokens, ...tokens.size.tokens];
  for (const token of pixelTokens) {
    const px = /^(-?[\d.]+)px$/.exec(token.value);
    if (!px) continue;
    const id = `var_dimension_${slug(token.name)}`;
    const group = token.name.split("-")[0];
    payload.variables.push({
      action: "CREATE",
      id,
      name: `${group}/${token.name}`,
      variableCollectionId: dimensions.id,
      resolvedType: "FLOAT",
      description: token.usage,
    });
    payload.variableModeValues.push({
      variableId: id,
      modeId: dimensions.modeIds[0] as string,
      value: Number(px[1]),
    });
  }
  return payload;
}
