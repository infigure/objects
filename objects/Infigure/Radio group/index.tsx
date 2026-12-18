"use client";

import React from "react";
import { ParameterRadioGroup } from "../UI primitives/parts/radio-group";
import { withChartTheme, type ParameterControlProps } from "../UI primitives/parts/field";

type Props = ParameterControlProps;

function ParameterRadioGroupObject(props: Props) {
  return <ParameterRadioGroup {...props} />;
}

export default withChartTheme(ParameterRadioGroupObject);
