"use client";

import React from "react";
import { ButtonParameterControl, type Parameter } from "../Chart primitives/parts/control";
import { withChartTheme } from "../Chart primitives/parts/theme";

type ButtonProps = { parameter?: Parameter; width?: number; height?: number; label?: string; value?: string; accentColor?: string };
function Button(props: ButtonProps) { return <ButtonParameterControl {...props} />; }
export default withChartTheme(Button);
