"use client";

import React from "react";
import { PopoverControl } from "../UI primitives/parts/overlays";
import { withChartTheme } from "../UI primitives/parts/field";

type Props = { label?: string; title?: string; message?: string };
function PopoverControlObject(props: Props) { return <PopoverControl {...props} />; }
export default withChartTheme(PopoverControlObject);
