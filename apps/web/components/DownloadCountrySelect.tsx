import { useEffect, useId, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { DOWNLOAD_COUNTRIES } from "../lib/downloadCountries";

/** Asked before a download is bought: the tax depends on where the buyer lives */
export default function DownloadCountrySelect({
  value,
  onChange,
  className = "",
  selectClassName,
}: {
  value: string;
  onChange: (country: string) => void;
  className?: string;
  /** Colours of the select: white cards and themed pages differ */
  selectClassName: string;
}) {
  const intl = useIntl();
  const id = useId();
  // Named and sorted in the browser: the server's country names can differ
  // slightly and would not match on load
  const [countries, setCountries] = useState<{ code: string; name: string }[]>([]);
  useEffect(() => {
    const names = new Intl.DisplayNames([intl.locale], { type: "region" });
    setCountries(
      DOWNLOAD_COUNTRIES.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) =>
        a.name.localeCompare(b.name, intl.locale)
      )
    );
  }, [intl.locale]);

  return (
    <div className={`font-poppins ${className}`}>
      <label htmlFor={id} className="block mb-1">
        <FormattedMessage
          id="download-country-label"
          description="Label of the country list shown before buying a download"
          defaultMessage="Country you live in"
        />
      </label>
      <select
        id={id}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={`${id}-help`}
        className={`w-full min-h-[2.75rem] rounded-lg border px-3 py-2 text-base ${selectClassName}`}
      >
        <option value="">
          {intl.formatMessage({
            id: "download-country-choose",
            description: "First, empty entry of the country list",
            defaultMessage: "Choose your country",
          })}
        </option>
        {countries.map(({ code, name }) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </select>
      <p id={`${id}-help`} className="mt-1 text-xs">
        <FormattedMessage
          id="download-country-help"
          description="Under the country list: what to do when the country is missing"
          defaultMessage="If your country isn't listed, we can't sell downloads there yet."
        />
      </p>
    </div>
  );
}
