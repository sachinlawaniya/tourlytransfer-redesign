import { getRequestLocale, translateUiLabel } from "@/lib/i18n";

export async function BlogBookingSidebar() {
  const { lang } = await getRequestLocale();
  const t = (s: string) => translateUiLabel(s, lang);

  return (
    <div id="booking" className="blog-sidebar-card">
      <span className="detail-card-kicker">{t("LIVE BOOKING")}</span>
      <h3>{t("Plan your journey")}</h3>
      <p className="blog-sidebar-sub">
        {t("Fixed pricing, 60 min VIE airport waiting, and instant Mercedes-Benz vehicle selection.")}
      </p>

      <div className="mode-tabs" role="tablist" aria-label={t("Booking type")}>
        <button type="button" className="mode active" data-mode="transfer" role="tab" aria-selected="true">
          {t("Transfer")}
        </button>
        <button type="button" className="mode" data-mode="hourly" role="tab" aria-selected="false">
          {t("Hourly")}
        </button>
        <button type="button" className="mode" data-mode="tour" role="tab" aria-selected="false">
          {t("Day trip")}
        </button>
      </div>

      <form id="tripForm">
        <div id="tripType" className="trip-type">
          <label>
            <input type="radio" name="direction" value="one" defaultChecked /> {t("One way")}
          </label>
          <label>
            <input type="radio" name="direction" value="return" /> {t("Return")}
          </label>
        </div>

        <div className="booking-fields">
          <label className="input-area">
            <span>{t("Pick-up location")}</span>
            <input
              id="pickup"
              list="locations"
              placeholder={t("Airport, hotel or address")}
              defaultValue="Vienna Airport (VIE)"
              required
            />
          </label>

          <button className="swap" type="button" id="swap" aria-label={t("Swap locations")}>
            ⇄
          </button>

          <label className="input-area" id="dropField">
            <span>{t("Drop-off location")}</span>
            <input
              id="dropoff"
              list="locations"
              placeholder={t("Where to?")}
              defaultValue="Vienna City Center"
              required
            />
          </label>

          <label className="input-area" id="durationField" hidden>
            <span>{t("Duration")}</span>
            <select id="duration" />
          </label>

          <label className="input-area" id="tourField" hidden>
            <span>{t("Private day trip")}</span>
            <select id="tour" />
          </label>

          <label className="input-area date-input">
            <span>{t("Pick-up date")}</span>
            <input id="date" type="date" required />
          </label>

          <label className="input-area time-input">
            <span>{t("Time")}</span>
            <input id="time" type="time" defaultValue="10:00" required />
          </label>

          <button className="btn dark search-btn" type="submit">
            {t("Find my ride")}
          </button>
        </div>

        <datalist id="locations">
          <option value="Vienna Airport (VIE)" />
          <option value="Vienna City Center" />
          <option value="Vienna" />
          <option value="Salzburg" />
          <option value="Budapest" />
          <option value="Prague" />
          <option value="Bratislava" />
          <option value="Graz" />
          <option value="Linz" />
          <option value="Innsbruck" />
          <option value="Kitzbühel" />
          <option value="Zell am See & Kaprun" />
          <option value="Semmering & Rax" />
        </datalist>

        <div className="return-options" id="returnFields" hidden>
          <label className="input-area">
            <span>{t("Return date")}</span>
            <input type="date" id="returnDate" />
          </label>
          <label className="input-area">
            <span>{t("Return time")}</span>
            <input type="time" id="returnTime" defaultValue="16:00" />
          </label>
        </div>

        <p className="booking-foot">
          <span>✓ {t("Fixed pricing")}</span>
          <span>✓ {t("Professional chauffeurs")}</span>
          <span>✓ {t("Airport meet & greet")}</span>
        </p>
      </form>
    </div>
  );
}