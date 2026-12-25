import { Component, type ReactNode } from "react";
import { Link } from "react-router-dom";

// A failed lazy chunk (for example after a new deployment) must not
// leave the entire application blank or retry a stale chunk forever.
export class RouteErrorBoundary extends Component<
  { children: ReactNode; hi: boolean },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const { hi } = this.props;
    return (
      <section className="panel" aria-labelledby="route-error-title">
        <h1 id="route-error-title">
          {hi ? "यह पेज नहीं खुल सका" : "This page could not open"}
        </h1>
        <p role="alert">
          {hi
            ? "कनेक्शन जाँचें और पेज फिर खोलें। दोबारा लोड करने पर बिना सहेजे बदलाव मिट सकते हैं।"
            : "Check your connection and reload. Unsaved edits may be lost."}
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="primary"
            onClick={() => location.reload()}
          >
            {hi ? "पेज फिर खोलें" : "Reload page"}
          </button>
          <Link className="secondary" to="/dashboard">
            {hi ? "डैशबोर्ड पर जाएँ" : "Go to dashboard"}
          </Link>
        </div>
      </section>
    );
  }
}
