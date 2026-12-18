"use client";

import React from "react";
import { RangeSlider } from "../UI primitives/parts/range-slider";
import { withChartTheme, type ParameterControlProps } from "../UI primitives/parts/field";

type Props = ParameterControlProps & { min?: number; max?: number; step?: number };

function RangeSliderObject(props: Props) {
  return <RangeSlider {...props} />;
}

export default withChartTheme(RangeSliderObject);
