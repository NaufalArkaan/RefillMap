"use client";

import { Component, type ReactNode } from "react";

/** Contains map crashes (including a failed Leaflet chunk download) so the page survives. */
export class MapErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}
