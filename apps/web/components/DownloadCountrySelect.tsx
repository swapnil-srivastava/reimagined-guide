import { useEffect, useId, useState } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { CANADA, CANADIAN_PROVINCES, DOWNLOAD_COUNTRIES } from "../lib/downloadCountries";

/**
 * Asked before a download is bought: the tax depends on where the buyer lives.
 * Gives a country code, "CA-ON" for Canada, or "" while the choice is incomplete.
 */
export default function DownloadCountrySelect({
  onChange,
  className = "",
  selectClassName,
}: {
  onChange: (country: string) => void;
  className?: string;
  /** Colours of the select: white cards and themed pages differ */
  selectClassName: string;
}) {
  const intl = useIntl();
  const id = useId();
  const [country, setCountry] = useState("");
  const [province, setProvince] = useState("");
  const french = intl.locale.startsWith("fr");
  const provinces = CANADIAN_PROVINCES.map(({ code, name, fr }) => ({ code, name: (french && fr) || name })).sort((a, b) =>
    a.name.localeCompare(b.name, intl.locale)
  );
  const selectClass = `w-full min-h-[2.75rem] rounded-lg border px-3 py-2 text-base ${selectClassName}`;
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
        value={country}
        onChange={(e) => {
          setCountry(e.target.value);
          setProvince("");
          onChange(e.target.value === CANADA ? "" : e.target.value);
        }}
        aria-describedby={`${id}-help`}
        className={selectClass}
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
      {country === CANADA && (
        <div className="mt-3">
          <label htmlFor={`${id}-province`} className="block mb-1">
            <FormattedMessage
              id="download-province-label"
              description="Label of the list of Canadian provinces and territories, shown before buying a download"
              defaultMessage="Province or territory"
            />
          </label>
          <select
            id={`${id}-province`}
            required
            value={province}
            onChange={(e) => {
              setProvince(e.target.value);
              onChange(e.target.value ? `${CANADA}-${e.target.value}` : "");
            }}
            aria-describedby={`${id}-province-help`}
            className={selectClass}
          >
            <option value="">
              {intl.formatMessage({
                id: "download-province-choose",
                description: "First, empty entry of the province list",
                defaultMessage: "Choose your province",
              })}
            </option>
            {provinces.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
          <p id={`${id}-province-help`} className="mt-1 text-xs">
            <FormattedMessage
              id="download-province-help"
              description="Under the province list: Saskatchewan is missing on purpose"
              defaultMessage="We can't sell downloads in Saskatchewan yet."
            />
          </p>
        </div>
      )}
    </div>
  );
}
