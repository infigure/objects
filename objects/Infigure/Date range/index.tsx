"use client";

import React from "react";
import { DateRangeControl, type Parameter, writeParameterValue } from "../Chart primitives/parts/control";
import { withChartTheme } from "../Chart primitives/parts/theme";

type DateRangeProps = { parameter?: Parameter; width?: number; height?: number; label?: string; accentColor?: string };
function DateRange(props: DateRangeProps) { return <DateRangeControl {...props} />; }
export default withChartTheme(DateRange);
