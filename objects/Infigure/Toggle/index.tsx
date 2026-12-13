"use client";

import React from "react";
import { BooleanToggleControl, type Parameter } from "../Chart primitives/parts/control";
import { withChartTheme } from "../Chart primitives/parts/theme";

type ToggleProps = { parameter?: Parameter; width?: number; height?: number; label?: string; accentColor?: string };
function Toggle(props: ToggleProps) { return <BooleanToggleControl {...props} />; }
export default withChartTheme(Toggle);
