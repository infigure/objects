"use client";

import React from "react";
import { Badge } from "../UI primitives/parts/display";
import { withChartTheme } from "../UI primitives/parts/field";

type Props = { label?: string; tone?: string; value?: unknown };

function BadgeObject(props: Props) {
  return <Badge {...props} />;
}

export default withChartTheme(BadgeObject);
