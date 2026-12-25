import { useEffect, useId, useState } from "react";
import { FormattedMessage } from "react-intl";
import { saveConsent, useConsent } from "../lib/consent";

const buttonClass =
  "min-h-[44px] flex-1 rounded-lg border border-[var(--color-primary)] px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2";
const solid = `${buttonClass} bg-[var(--color-primary)] text-[var(--text-on-primary)]`;
const outline = `${buttonClass} bg-transparent text-[var(--text-primary)]`;

interface ConsentChoicesProps {
  /** Show the switches straight away instead of behind "Customize" */
  open?: boolean;
  onSaved?: () => void;
}

/** Accept, Reject and Customize. Used by the banner and the settings page. */
const ConsentChoices = ({ open = false, onSaved }: ConsentChoicesProps) => {
  const consent = useConsent();
  const id = useId();
  const [customize, setCustomize] = useState(open);
  const [media, setMedia] = useState(consent?.media ?? false);

  useEffect(() => setCustomize(open), [open]);
  useEffect(() => setMedia(consent?.media ?? false), [consent]);

  const save = (allowMedia: boolean) => {
    saveConsent({ media: allowMedia });
    onSaved?.();
  };

  return (
    <div className="flex flex-col gap-4 text-sm text-[var(--text-primary)]">
      {customize && (
        <div className="flex flex-col gap-3 rounded-lg bg-[var(--surface-inset)] p-3">
          <label htmlFor={`${id}-necessary`} className="flex items-start gap-3">
            <input id={`${id}-necessary`} type="checkbox" checked disabled className="mt-1 h-5 w-5 flex-shrink-0" />
            <span>
              <strong className="block">
                <FormattedMessage id="consent-necessary-title" description="Privacy choice: things the site can't work without" defaultMessage="Necessary" />
              </strong>
              <FormattedMessage
                id="consent-necessary-body"
                description="What the necessary category covers"
                defaultMessage="Sign-in, cart, payment, theme and this choice. Always on."
              />
            </span>
          </label>
          <label htmlFor={`${id}-media`} className="flex cursor-pointer items-start gap-3">
            <input
              id={`${id}-media`}
              type="checkbox"
              checked={media}
              onChange={(event) => setMedia(event.target.checked)}
              className="mt-1 h-5 w-5 flex-shrink-0 accent-[var(--color-primary)]"
            />
            <span>
              <strong className="block">
                <FormattedMessage id="consent-media-title" description="Privacy choice: content from other companies" defaultMessage="External media" />
              </strong>
              <FormattedMessage
                id="consent-media-body"
                description="What the external media category covers"
                defaultMessage="Show content from Giphy and Spotify straight away. They receive your IP address and may set their own cookies."
              />
            </span>
          </label>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" className={solid} onClick={() => save(false)}>
          <FormattedMessage id="consent-reject" description="Button: refuse everything optional" defaultMessage="Reject all" />
        </button>
        <button type="button" className={solid} onClick={() => save(true)}>
          <FormattedMessage id="consent-accept" description="Button: allow everything optional" defaultMessage="Accept all" />
        </button>
        {customize ? (
          <button type="button" className={outline} onClick={() => save(media)}>
            <FormattedMessage id="consent-save" description="Button: save the switches as they are set" defaultMessage="Save selection" />
          </button>
        ) : (
          <button type="button" className={outline} onClick={() => setCustomize(true)}>
            <FormattedMessage id="consent-customize" description="Button: show the single choices" defaultMessage="Customize" />
          </button>
        )}
      </div>
    </div>
  );
};

export default ConsentChoices;
