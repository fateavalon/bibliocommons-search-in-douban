import { FilterAutocomplete } from "./FilterAutocomplete";

interface Option {
  name: string;
  count: number;
}

interface Props {
  options: Option[];
  value: string;
  onChange: (v: string) => void;
}

export function HonorAutocomplete({ options, value, onChange }: Props) {
  return (
    <FilterAutocomplete
      options={options.map((option) => ({
        value: option.name,
        label: option.name,
        count: option.count,
      }))}
      value={value}
      onChange={onChange}
      placeholder="输入搜索榜单..."
    />
  );
}
