"use client";

import React from "react";
import { MultiSelectControl, type Parameter, writeParameterValue } from "../Chart primitives/parts/control";
import { withChartTheme } from "../Chart primitives/parts/theme";

type MultiSelectProps = { parameter?: Parameter; width?: number; height?: number; label?: string; accentColor?: string };
function MultiSelect(props: MultiSelectProps) { return <MultiSelectControl {...props} />; }
export default withChartTheme(MultiSelect);
