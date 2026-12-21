import { Check } from "lucide-react";
import type { CandidateRecord } from "../../types/domain";
import {
  applicationEvents,
  applicationEventLabel,
  eventDate,
} from "../../utils/applicationEvents";
import "./application-journey.css";

export function ApplicationJourney({ record, showCurrentStatus = true }: { record: CandidateRecord; showCurrentStatus?: boolean }) {
  const events = applicationEvents(record);
  return (
    <section className="application-journey">
      <header>
        <h3>Application timeline</h3>
        {showCurrentStatus&&<span>Current status: <strong data-stage={record.status}>{record.status}</strong></span>}
      </header>
      {events.length ? (
        <ol>
          {events.map((event, i) => (
            <li key={i} data-latest={i===events.length-1}>
              <span className="journey-marker" aria-hidden="true">
                <Check size={14} />
              </span>
              <div>
                <strong data-stage={event.kind==='status'?event.status:undefined}>{applicationEventLabel(event)}</strong>
                {event.startsAt && (
                  <p>Interview: {eventDate(event.startsAt)}</p>
                )}
              </div>
              {event.at && (
                <time dateTime={event.at}>{eventDate(event.at)}</time>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p>No application events available.</p>
      )}
    </section>
  );
}
