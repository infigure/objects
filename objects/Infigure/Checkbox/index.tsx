"use client";

import React from "react";
import { BooleanCheckbox } from "../UI primitives/parts/checkbox";
import { withChartTheme, type ParameterControlProps } from "../UI primitives/parts/field";

type Props = ParameterControlProps;

function BooleanCheckboxObject(props: Props) {
  return <BooleanCheckbox {...props} />;
}

export default withChartTheme(BooleanCheckboxObject);
