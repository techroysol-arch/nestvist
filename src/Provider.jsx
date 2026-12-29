import { ExternalLink } from "lucide-react";
import "./Provider.css";

// These are official starting points for the sample catalog, not verified vacancies.
const providers = new Map([
  ["Spotify", ["Browse Spotify jobs", "https://www.lifeatspotify.com/"]],
  [
    "Google",
    [
      "Browse Google jobs",
      "https://www.google.com/about/careers/applications/jobs/results/",
    ],
  ],
  ["UNDP", ["Explore UNDP programmes", "https://www.undp.org/"]],
  [
    "Gates Foundation",
    [
      "Check funding opportunities",
      "https://www.gatesfoundation.org/about/our-funding",
    ],
  ],
  [
    "MIT",
    [
      "Explore MIT graduate funding",
      "https://sfs.mit.edu/graduate-students/funding-and-aid/graduate-funding-and-aid/",
    ],
  ],
  ["Stripe", ["Browse Stripe jobs", "https://stripe.com/jobs/search"]],
  [
    "United Nations",
    ["Explore UN opportunities", "https://www.un.org/get-involved"],
  ],
]);
function directory(o) {
  if (o.title === "Rhodes Scholarship")
    return [
      "View Rhodes application guidance",
      "https://www.rhodeshouse.ox.ac.uk/scholarships/the-rhodes-scholarship/",
    ];
  if (o.title === "Graduate Programme" && o.org === "UNDP")
    return [
      "View UNDP graduate programme",
      "https://www.undp.org/careers/undp-graduate-programme",
    ];
  if (o.title === "Google for Startups Accelerator")
    return [
      "Explore Google accelerators",
      "https://startup.google.com/programs/accelerator/",
    ];
  return providers.get(o.org);
}

export default function Provider({ listing: o, explore }) {
  const link = directory(o);
  const closed = o.days < 0 && o.live;
  const direct = o.providerUrl;
  const clarendon =
    o.title === "Clarendon Scholarship" && o.org === "University of Oxford";
  return (
    <div className="provider">
      <h3>How to apply</h3>
      {!o.live && <small>Sample listing · Availability is unverified.</small>}
      {closed && (
        <p>
          The listed deadline has passed. Check the provider’s site for the next
          round.
        </p>
      )}
      {clarendon ? (
        <>
          <p>
            Apply for a new Oxford master’s or DPhil course by its December or
            January funding deadline. Oxford automatically considers eligible
            applicants for Clarendon. There’s no separate scholarship form.
          </p>
          <a
            className="primary"
            href="https://www.ox.ac.uk/admissions/graduate/courses"
            target="_blank"
            rel="noopener noreferrer"
          >
            Find your Oxford course <ExternalLink />
          </a>
          <a
            className="guidance"
            href="https://www.ox.ac.uk/admissions/graduate/fees-and-funding/funding/clarendon/applicants"
            target="_blank"
            rel="noopener noreferrer"
          >
            Read Clarendon guidance <ExternalLink />
          </a>
        </>
      ) : direct ? (
        <a
          className="primary"
          href={direct}
          target="_blank"
          rel="noopener noreferrer"
        >
          {closed ? "Check provider updates" : "Apply with provider"}
          <ExternalLink />
        </a>
      ) : link ? (
        <>
          <p>
            There’s no confirmed application link for this listing. Check the
            provider’s website for current openings and instructions.
          </p>
          <a
            className="primary"
            href={link[1]}
            target="_blank"
            rel="noopener noreferrer"
          >
            {link[0]} <ExternalLink />
          </a>
        </>
      ) : (
        <>
          <p>
            No application link is available. Check the official website of{" "}
            {o.org} before sharing documents.
          </p>
          <button className="primary" onClick={explore}>
            Explore other opportunities
          </button>
        </>
      )}
      <small>
        “Applied” is a tracking status. Changing it in NESVIST does not submit
        an application.
      </small>
    </div>
  );
}
