"use client";

import React from "react";
import { ProgressIndicator } from "../UI primitives/parts/display";
import { withChartTheme } from "../UI primitives/parts/field";

type Props = { width?: number; label?: string; value?: unknown; max?: number; accentColor?: string };

function ProgressIndicatorObject(props: Props) {
  return <ProgressIndicator {...props} />;
}

export default withChartTheme(ProgressIndicatorObject);
