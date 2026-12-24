export function BlogBookingSidebar() {
  return (
    <div id="booking" className="blog-sidebar-card">
      <span className="detail-card-kicker">LIVE BOOKING</span>
      <h3>Plan your journey</h3>
      <p className="blog-sidebar-sub">
        Fixed pricing, 60 min VIE airport waiting, and instant Mercedes-Benz vehicle selection.
      </p>

      <div className="mode-tabs" role="tablist" aria-label="Booking type">
        <button type="button" className="mode active" data-mode="transfer" role="tab" aria-selected="true">
          Transfer
        </button>
        <button type="button" className="mode" data-mode="hourly" role="tab" aria-selected="false">
          Hourly
        </button>
        <button type="button" className="mode" data-mode="tour" role="tab" aria-selected="false">
          Day trip
        </button>
      </div>

      <form id="tripForm">
        <div id="tripType" className="trip-type">
          <label>
            <input type="radio" name="direction" value="one" defaultChecked /> One way
          </label>
          <label>
            <input type="radio" name="direction" value="return" /> Return
          </label>
        </div>

        <div className="booking-fields">
          <label className="input-area">
            <span>Pick-up location</span>
            <input
              id="pickup"
              list="locations"
              placeholder="Airport, hotel or address"
              defaultValue="Vienna Airport (VIE)"
              required
            />
          </label>

          <button className="swap" type="button" id="swap" aria-label="Swap locations">
            ⇄
          </button>

          <label className="input-area" id="dropField">
            <span>Drop-off location</span>
            <input
              id="dropoff"
              list="locations"
              placeholder="Where to?"
              defaultValue="Vienna City Center"
              required
            />
          </label>

          <label className="input-area" id="durationField" hidden>
            <span>Duration</span>
            <select id="duration" />
          </label>

          <label className="input-area" id="tourField" hidden>
            <span>Private day trip</span>
            <select id="tour" />
          </label>

          <label className="input-area date-input">
            <span>Pick-up date</span>
            <input id="date" type="date" required />
          </label>

          <label className="input-area time-input">
            <span>Time</span>
            <input id="time" type="time" defaultValue="10:00" required />
          </label>

          <button className="btn dark search-btn" type="submit">
            Find my ride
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
            <span>Return date</span>
            <input type="date" id="returnDate" />
          </label>
          <label className="input-area">
            <span>Return time</span>
            <input type="time" id="returnTime" defaultValue="16:00" />
          </label>
        </div>

        <p className="booking-foot">
          <span>✓ Fixed pricing</span>
          <span>✓ Professional chauffeurs</span>
          <span>✓ Airport meet &amp; greet</span>
        </p>
      </form>
    </div>
  );
}
