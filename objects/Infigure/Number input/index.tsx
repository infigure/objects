"use client";

import React from "react";
import { NumericField } from "../UI primitives/parts/number-field";
import { withChartTheme, type ParameterControlProps } from "../UI primitives/parts/field";

type Props = ParameterControlProps & { min?: number; max?: number; step?: number };

function NumericFieldObject(props: Props) {
  return <NumericField {...props} />;
}

export default withChartTheme(NumericFieldObject);
