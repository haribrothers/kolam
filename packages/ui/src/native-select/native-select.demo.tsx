import { Button } from "../button";
import { NativeSelect, type NativeSelectProps } from ".";

const countries = [
  ["au", "Australia"],
  ["br", "Brazil"],
  ["ca", "Canada"],
  ["de", "Germany"],
  ["in", "India"],
  ["id", "Indonesia"],
  ["ie", "Ireland"],
  ["jp", "Japan"],
  ["ke", "Kenya"],
  ["lk", "Sri Lanka"],
  ["gb", "United Kingdom"],
  ["us", "United States"],
] as const;

const countryOptions = countries.map(([value, label]) => (
  <option key={value} value={value}>
    {label}
  </option>
));

// The form submits with a plain GET, so it works before (or without) JavaScript.
export function NativeSelectDemo(preview: Partial<NativeSelectProps>) {
  return (
    <div className="flex max-w-sm flex-col gap-8">
      <form method="get" className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <label htmlFor="native-select-demo-country" className="font-medium text-sm">
            Country
          </label>
          <NativeSelect
            id="native-select-demo-country"
            name="country"
            required
            defaultValue=""
            errorMessage="Pick a country"
            {...preview}
          >
            <option value="" disabled>
              Choose a country
            </option>
            {countryOptions}
          </NativeSelect>
        </div>
        <div>
          <Button type="submit">Save</Button>
        </div>
      </form>

      <div className="flex flex-col gap-3">
        <NativeSelect size="sm" aria-label="Small" defaultValue="in">
          {countryOptions}
        </NativeSelect>
        <NativeSelect size="md" aria-label="Medium" defaultValue="in">
          {countryOptions}
        </NativeSelect>
        <NativeSelect size="lg" aria-label="Large" defaultValue="in">
          {countryOptions}
        </NativeSelect>
        <NativeSelect aria-label="Disabled" defaultValue="in" disabled>
          {countryOptions}
        </NativeSelect>
      </div>
    </div>
  );
}
