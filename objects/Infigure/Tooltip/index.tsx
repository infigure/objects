"use client";

import React from "react";
import { TooltipControl } from "../UI primitives/parts/overlays";
import { withChartTheme } from "../UI primitives/parts/field";

type Props = { label?: string; title?: string; message?: string };
function TooltipControlObject(props: Props) { return <TooltipControl {...props} />; }
export default withChartTheme(TooltipControlObject);
