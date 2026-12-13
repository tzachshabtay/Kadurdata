import type { createElement, ReactElement } from "react";
import type { MatchArticleGraphicSpec } from "../content/types";

export type Drawing = {
  width: number;
  height: number;
  altHe: string;
  expandHe?: string;
  detailsHe?: string[];
  refs: string[];
  sourceHash: string;
  marks: [string, Record<string, string | number>, string?][];
};
export function renderDrawing(spec: MatchArticleGraphicSpec, h: typeof createElement): ReactElement;
