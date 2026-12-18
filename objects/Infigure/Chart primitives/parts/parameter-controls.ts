/** Portable adapters for controls that write to a bound parameter. */
export type ParameterScalar = string | number | boolean;
export type ParameterValue = ParameterScalar | ParameterScalar[] | null;
export type Parameter = {
  name?: string;
  value: ParameterValue;
  options?: readonly ParameterScalar[];
  hasDomain?: boolean;
  setValue: (value: ParameterValue) => void;
};

export function readParameterToggle(parameter?: Parameter) {
  const options = parameter?.options ?? [];
  const hasDomain = parameter?.hasDomain ?? options.length > 0;
  const validDomain = !hasDomain || (options.includes(true) && options.includes(false));
  const enabled = Boolean(parameter && validDomain);
  return {
    checked: parameter?.value === true,
    enabled,
    validDomain,
    setChecked: (checked: boolean) => {
      if (enabled) parameter?.setValue(checked);
    },
  };
}

/** An empty action value clears the parameter. Domain values retain their type. */
export function readParameterButton(parameter?: Parameter, value = "", label = "") {
  const options = parameter?.options ?? [];
  const hasDomain = parameter?.hasDomain ?? options.length > 0;
  const option = options.find((candidate) => String(candidate) === value);
  const enabled = Boolean(parameter && (value === "" || !hasDomain || option !== undefined));
  const nextValue: ParameterValue = value === "" ? null : hasDomain ? option ?? null : value;
  return {
    enabled,
    label: label.trim() || (value === "" ? "Clear" : `Set ${value}`),
    activate: () => {
      if (enabled) parameter?.setValue(nextValue);
    },
  };
}
