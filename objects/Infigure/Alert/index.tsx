"use client";

import React from "react";
import { Alert } from "../UI primitives/parts/display";
import { withChartTheme } from "../UI primitives/parts/field";

type Props = { width?: number; label?: string; message?: string; tone?: string };

function AlertObject(props: Props) {
  return <Alert {...props} />;
}

export default withChartTheme(AlertObject);
