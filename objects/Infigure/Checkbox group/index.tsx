"use client";

import React from "react";
import { ParameterCheckboxGroup } from "../UI primitives/parts/checkbox-group";
import { withChartTheme, type ParameterControlProps } from "../UI primitives/parts/field";

function CheckboxGroupObject(props: ParameterControlProps) { return <ParameterCheckboxGroup {...props} />; }
export default withChartTheme(CheckboxGroupObject);
