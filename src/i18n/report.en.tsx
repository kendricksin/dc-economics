import type { ReportCopy } from "./report";

export const reportEn: ReportCopy = {
  heroEyebrow: "Powered-shell partnership · unit economics",

  heroTitle: (
    <>
      One data center, <span className="accent">two balance sheets</span>.
    </>
  ),

  heroLede: (
    <>
      A hyperscale build splits cleanly in two. The <strong>shell provider</strong> pours
      the concrete, brings the power, and leases the powered shell on a long triple-net
      lease. The <strong>cloud service provider (CSP)</strong> fills it with GPUs and
      sells compute. This report walks through how each side actually earns its return —
      then hands you the model to test it.
    </>
  ),

  // --- 01 -----------------------------------------------------------------
  s01Title: "The deal structure",

  s01Body: (
    <>
      <p>
        A powered-shell deal separates the <strong>real estate</strong> from the{" "}
        <strong>silicon</strong>. One asset, two owners, two very different risk profiles.
        The shell provider spends heavily up front on land, building, substations, and
        cooling backbone, then earns a long, contracted, bond-like income stream. The CSP
        spends even more — on servers and GPUs — but against a fast-moving, high-margin,
        and quickly-depreciating revenue line.
      </p>
      <p>
        They&rsquo;re bound by a <strong>triple-net (NNN) lease</strong>: the CSP pays rent{" "}
        <em>plus</em> taxes, insurance, and maintenance, so the shell provider&rsquo;s
        income is close to net. The two parties share one building and almost nothing else
        on their income statements.
      </p>
    </>
  ),

  s01CalloutLabel: "The core tension",

  s01CalloutBody: (
    <>
      The shell provider wants a long lease and steady escalators. The CSP wants
      flexibility, because the compute inside the shell has to be replaced every few years
      — and each replacement is a fresh capital hit the landlord never sees.
    </>
  ),

  // --- 02 -----------------------------------------------------------------
  s02Title: (
    <>
      How the <span className="term-shell">shell provider</span> earns
    </>
  ),

  s02Body: (
    <>
      <p>
        The shell provider&rsquo;s model is almost boringly simple, and that&rsquo;s the
        point. Build the shell for a fixed cost per megawatt, then collect escalating rent
        for a decade or more:
      </p>
      <p className="formula">
        shell net cash flow(t) = base rent × capacity × (1 + escalator)
        <sup>t−1</sup>
      </p>
      <p>
        But rent only starts once the shell is <em>finished</em>. A powered shell takes a
        couple of years to build, and the provider carries that capital the whole time
        earning nothing — the <strong>construction period</strong> is a real drag on its
        return, and the model shades it explicitly. At the default assumptions —
        50&nbsp;MW, a <span className="tnum">$9M/MW</span> shell, a 24-month build, and{" "}
        <span className="tnum">$1.8M/MW/yr</span> rent — that&rsquo;s a{" "}
        <strong>$450M</strong> outlay that sits idle until the commercial-operation date
        (COD), then earns <strong>$90M</strong> of first-year rent rising 2% annually.
        After COD the return curve is a straight, predictable climb; the open questions
        are how long the build takes, how long the lease runs, and what happens when it
        ends.
      </p>
    </>
  ),

  // --- 03 -----------------------------------------------------------------
  s03Title: (
    <>
      How the <span className="term-csp">CSP</span> earns
    </>
  ),

  s03Body: (
    <>
      <p>
        The CSP&rsquo;s economics are richer and rougher. Its capital lands all at once at
        hand-over — the fit-out is commissioned as the shell goes live — and it
        can&rsquo;t sell a thing until COD. From then on it earns gross compute revenue,
        pays its power-and-operations bill, pays rent to the shell provider, and —
        critically — reinvests in new hardware every few years:
      </p>
      <p className="formula">
        CSP net(t) = infra revenue + platform revenue − opex − rent − refresh capex(t)
      </p>
      <p>
        And crucially, selling raw GPUs is only half the story. A hyperscaler layers a{" "}
        <strong>platform</strong> on top — managed services, orchestration, databases,
        inference APIs — and that software layer is where the real margin lives. The model
        sizes it as a percentage of infrastructure revenue (default <strong>200%</strong>,
        i.e. platform earns twice the raw compute line) and treats it as near-pure margin,
        since the power-and-ops cost scales with the hardware, not the software. Slide it
        down toward 50% and the CSP looks like a thin-margin colocation reseller; slide it
        to 500% and it looks like a true cloud platform.
      </p>
      <p>
        The first three terms are a smooth annual margin. The fourth is a cliff. At a
        5-year refresh cycle and 70% refresh cost, the CSP writes a check for{" "}
        <strong>70% of its original IT capex</strong> in years 5, 10, and 15 — while still
        paying rent the whole time. That&rsquo;s why, at conservative revenue assumptions,
        the CSP&rsquo;s curve can dip <em>below</em> the shell provider&rsquo;s despite
        selling the higher-value product. Compute is a great business only when revenue
        clears the refresh treadmill.
      </p>
    </>
  ),

  s03CalloutLabel: "Why this matters",

  s03CalloutBody: (
    <>
      Drag <strong>Gross infra (compute) revenue</strong> up in the model below and watch
      the CSP curve pull away from the shell provider&rsquo;s. The whole deal lives or
      dies on whether compute pricing outruns the refresh cycle.
    </>
  ),

  // --- 04 -----------------------------------------------------------------
  s04Title: "Test the assumptions",

  s04Body: (
    <p>
      Everything above is baked into the model below. Adjust any input and the ROI curves,
      payback years, and cash-flow bars update instantly.
    </p>
  ),

  // --- 05 -----------------------------------------------------------------
  s05Title: "Reading the curves",

  s05Body: (
    <>
      <p>
        Two things to watch. First, the <strong>zero line</strong> is breakeven — the year
        each party has earned back its own capital. Which side crosses first is purely an
        artifact of the assumptions — at the defaults the CSP gets there sooner, carried
        by platform margin, then hands ground back at every refresh, while the shell
        provider climbs slower but unbroken. Second, the{" "}
        <strong>sawtooth</strong> in the CSP&rsquo;s cash-flow bars is the refresh cycle —
        each downward spike is a hardware replacement that resets its climb.
      </p>
      <p>
        The gap between the two lines is the story of the partnership: the shell provider
        trades a big up-front outlay for certainty, while the CSP takes on volatility in
        exchange for the upside of the compute it sells.
      </p>
    </>
  ),

  // --- 06 -----------------------------------------------------------------
  s06Title: "The completion point",

  s06Body: (
    <>
      <p>
        The completion point is the moment the construction band above ends — and
        everything so far assumed the shell hit its target{" "}
        <strong>commercial-operation date (COD)</strong> exactly. In real build-to-suit
        deals it rarely does, and the contract says who pays for the difference. Deliver{" "}
        <strong>early</strong> and the CSP starts earning compute revenue sooner, often
        paying the provider an early-completion bonus for the privilege. Deliver{" "}
        <strong>late</strong> and the provider owes liquidated damages while its expensive
        shell sits idle, earning nothing.
      </p>
      <p>
        This zoom isolates that single moment and traces it into the{" "}
        <strong>ROI trajectory</strong> for both parties — at 5, 10, 15 years and beyond.
        Slide the completion date off target and watch the scenario curves separate from
        the on-time ones, and the transfer open up.
      </p>
    </>
  ),

  // --- 07 -----------------------------------------------------------------
  s07Title: "Withdraw vs. extend at lease end",

  s07Body: (
    <>
      <p>
        The last big fork is what happens when the lease expires. Under{" "}
        <strong>withdraw</strong>, rent and compute both stop — the model simply goes
        flat, and each party&rsquo;s ROI freezes at its lease-end level. Under{" "}
        <strong>extend</strong>, the lease renews (usually at a reset rent), and the
        dashed continuation on the ROI chart shows the counterfactual: more rent for the
        provider, more compute margin for the CSP, against an aging shell.
      </p>
      <p>
        Toggle <strong>Post-lease behavior</strong> in the model to compare the two. For
        the provider, extension is almost pure upside on a fully-depreciated asset; for
        the CSP it depends entirely on whether year-10 compute still sells.
      </p>
    </>
  ),

  // --- Completion readouts ------------------------------------------------
  transferLate: (months, penalty, forgoneRent) => (
    <>
      Delivered <strong>{months} months late</strong>, the shell provider pays the CSP a{" "}
      <strong>{penalty}</strong> late-completion penalty — and forgoes {forgoneRent} of
      rent while the shell sits idle.
    </>
  ),

  transferEarly: (months, bonus) => (
    <>
      Delivered <strong>{months} months early</strong>, the CSP pays the shell provider a{" "}
      <strong>{bonus}</strong> early-completion bonus — but starts earning compute revenue{" "}
      {months} months sooner, so both curves lift.
    </>
  ),

  transferOnTime: (
    <>
      Delivered <strong>on the planned commercial-operation date</strong> — no bonus, no
      penalty. Slide the timing to see who bears completion risk.
    </>
  ),
};
