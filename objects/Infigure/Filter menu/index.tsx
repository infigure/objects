"use client";

import React from "react";
import { FilterMenu } from "../UI primitives/parts/filter-menu";
import { withChartTheme, type ParameterControlProps } from "../UI primitives/parts/field";

type Props = ParameterControlProps;

function FilterMenuObject(props: Props) {
  return <FilterMenu {...props} />;
}

export default withChartTheme(FilterMenuObject);
